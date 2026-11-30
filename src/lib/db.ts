import { Pool as PgPool } from "pg";
import mysql, { Pool as MySqlPool } from "mysql2/promise";
import {
  ChatMessage,
  InteractionLog,
  MemoryItem,
  Persona,
  Reminder,
} from "@/types/companion";
import {
  INITIAL_INTERACTIONS,
  INITIAL_MEMORIES,
  INITIAL_MESSAGES,
  INITIAL_PERSONAS,
  INITIAL_REMINDERS,
} from "@/data/mockCompanions";

type DbDialect = "postgresql" | "mysql" | "none";

interface DbStatus {
  connected: boolean;
  dialect: DbDialect;
  message: string;
  tableCounts?: {
    personas: number;
    messages: number;
    memories: number;
    reminders: number;
    interactions: number;
  };
}

let pgPool: PgPool | null = null;
let mySqlPool: MySqlPool | null = null;
let tablesInitialized = false;

// In-Memory Fallback Store (Used if DATABASE_URL is not provided or DB is offline)
class InMemoryStore {
  personas: Persona[] = [...INITIAL_PERSONAS];
  messages: Record<string, ChatMessage[]> = { ...INITIAL_MESSAGES };
  memories: MemoryItem[] = [...INITIAL_MEMORIES];
  reminders: Reminder[] = [...INITIAL_REMINDERS];
  interactions: InteractionLog[] = [...INITIAL_INTERACTIONS];
}

const memoryStore = new InMemoryStore();

export function getDatabaseDialect(): DbDialect {
  const url = process.env.DATABASE_URL?.trim() || "";
  if (url.startsWith("postgres://") || url.startsWith("postgresql://")) {
    return "postgresql";
  }
  if (url.startsWith("mysql://") || url.startsWith("mysql2://")) {
    return "mysql";
  }
  return "none";
}

function getPgPool(): PgPool {
  if (!pgPool) {
    const connectionString = process.env.DATABASE_URL;
    pgPool = new PgPool({
      connectionString,
      ssl: connectionString?.includes("sslmode=disable")
        ? false
        : { rejectUnauthorized: false },
      max: 10,
    });
  }
  return pgPool;
}

function getMySqlPool(): MySqlPool {
  if (!mySqlPool) {
    const url = process.env.DATABASE_URL!;
    mySqlPool = mysql.createPool(url);
  }
  return mySqlPool;
}

/**
 * Ensures required database tables exist in PostgreSQL or MySQL and seeds initial personas if empty.
 */
export async function ensureDatabaseReady(): Promise<boolean> {
  const dialect = getDatabaseDialect();
  if (dialect === "none") return false;
  if (tablesInitialized) return true;

  try {
    if (dialect === "postgresql") {
      const pool = getPgPool();
      await pool.query(`
        CREATE TABLE IF NOT EXISTS personas (
          id VARCHAR(64) PRIMARY KEY,
          name VARCHAR(128) NOT NULL,
          relationship VARCHAR(64) NOT NULL,
          custom_relationship_label VARCHAR(128),
          gender VARCHAR(32) NOT NULL DEFAULT 'Female',
          wake_phrase VARCHAR(128) NOT NULL,
          personality_traits TEXT NOT NULL,
          speaking_style TEXT NOT NULL,
          voice_style VARCHAR(64) NOT NULL,
          avatar_preset VARCHAR(64) NOT NULL,
          accent_color VARCHAR(32) NOT NULL DEFAULT '#818cf8',
          bio TEXT,
          greeting TEXT NOT NULL,
          proactive_frequency VARCHAR(32) NOT NULL DEFAULT 'balanced',
          status VARCHAR(32) NOT NULL DEFAULT 'resting',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS chat_messages (
          id VARCHAR(64) PRIMARY KEY,
          persona_id VARCHAR(64) NOT NULL,
          sender VARCHAR(16) NOT NULL,
          text TEXT NOT NULL,
          timestamp VARCHAR(64) NOT NULL,
          emotion VARCHAR(32),
          via_voice BOOLEAN DEFAULT FALSE,
          noted_memory TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS memory_items (
          id VARCHAR(64) PRIMARY KEY,
          persona_id VARCHAR(64) NOT NULL,
          fact TEXT NOT NULL,
          category VARCHAR(64) NOT NULL DEFAULT 'Health',
          pinned BOOLEAN DEFAULT FALSE,
          impact TEXT,
          created_at VARCHAR(64) NOT NULL
        );

        CREATE TABLE IF NOT EXISTS reminders (
          id VARCHAR(64) PRIMARY KEY,
          persona_id VARCHAR(64) NOT NULL,
          title VARCHAR(255) NOT NULL,
          category VARCHAR(64) NOT NULL DEFAULT 'Routine',
          time VARCHAR(32) NOT NULL,
          repeat_rule VARCHAR(32) NOT NULL DEFAULT 'Daily',
          channel VARCHAR(32) NOT NULL DEFAULT 'call',
          enabled BOOLEAN DEFAULT TRUE,
          completed_today BOOLEAN DEFAULT FALSE,
          note TEXT,
          last_triggered_at VARCHAR(64),
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        CREATE TABLE IF NOT EXISTS interaction_logs (
          id VARCHAR(64) PRIMARY KEY,
          persona_id VARCHAR(64) NOT NULL,
          type VARCHAR(32) NOT NULL,
          direction VARCHAR(32) NOT NULL DEFAULT 'incoming',
          status VARCHAR(32) NOT NULL,
          summary TEXT NOT NULL,
          transcript_snippet TEXT,
          duration_seconds INT,
          timestamp VARCHAR(64) NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );

        -- Safe column migrations for existing Postgres tables
        ALTER TABLE reminders ADD COLUMN IF NOT EXISTS channel VARCHAR(32) DEFAULT 'call';
        ALTER TABLE reminders ADD COLUMN IF NOT EXISTS last_triggered_at VARCHAR(64);
      `);

      // Seed if personas table is empty
      const checkRes = await pool.query("SELECT COUNT(*) FROM personas");
      const count = parseInt(checkRes.rows[0].count, 10);
      if (count === 0) {
        for (const p of INITIAL_PERSONAS) {
          await pool.query(
            `INSERT INTO personas (id, name, relationship, custom_relationship_label, gender, wake_phrase, personality_traits, speaking_style, voice_style, avatar_preset, accent_color, bio, greeting, proactive_frequency, status)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)`,
            [
              p.id,
              p.name,
              p.relationship,
              p.customRelationshipLabel || null,
              p.gender,
              p.wakePhrase,
              JSON.stringify(p.personalityTraits),
              p.speakingStyle,
              p.voiceStyle,
              p.avatarPreset,
              p.accentColor,
              p.bio,
              p.greeting,
              p.proactiveFrequency,
              p.status,
            ]
          );
        }

        for (const rem of INITIAL_REMINDERS) {
          await pool.query(
            `INSERT INTO reminders (id, persona_id, title, category, time, repeat_rule, enabled, completed_today, note)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
            [rem.id, rem.personaId, rem.title, rem.category, rem.time, rem.repeat, rem.enabled, rem.completedToday, rem.note || null]
          );
        }

        for (const mem of INITIAL_MEMORIES) {
          await pool.query(
            `INSERT INTO memory_items (id, persona_id, fact, category, pinned, impact, created_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7)`,
            [mem.id, mem.personaId, mem.fact, mem.category, mem.pinned, mem.impact, mem.createdAt]
          );
        }
      }
    } else if (dialect === "mysql") {
      const pool = getMySqlPool();
      await pool.query(`
        CREATE TABLE IF NOT EXISTS personas (
          id VARCHAR(64) PRIMARY KEY,
          name VARCHAR(128) NOT NULL,
          relationship VARCHAR(64) NOT NULL,
          custom_relationship_label VARCHAR(128),
          gender VARCHAR(32) NOT NULL DEFAULT 'Female',
          wake_phrase VARCHAR(128) NOT NULL,
          personality_traits TEXT NOT NULL,
          speaking_style TEXT NOT NULL,
          voice_style VARCHAR(64) NOT NULL,
          avatar_preset VARCHAR(64) NOT NULL,
          accent_color VARCHAR(32) NOT NULL DEFAULT '#818cf8',
          bio TEXT,
          greeting TEXT NOT NULL,
          proactive_frequency VARCHAR(32) NOT NULL DEFAULT 'balanced',
          status VARCHAR(32) NOT NULL DEFAULT 'resting',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);

      await pool.query(`
        CREATE TABLE IF NOT EXISTS chat_messages (
          id VARCHAR(64) PRIMARY KEY,
          persona_id VARCHAR(64) NOT NULL,
          sender VARCHAR(16) NOT NULL,
          text TEXT NOT NULL,
          timestamp VARCHAR(64) NOT NULL,
          emotion VARCHAR(32),
          via_voice BOOLEAN DEFAULT FALSE,
          noted_memory TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);

      await pool.query(`
        CREATE TABLE IF NOT EXISTS memory_items (
          id VARCHAR(64) PRIMARY KEY,
          persona_id VARCHAR(64) NOT NULL,
          fact TEXT NOT NULL,
          category VARCHAR(64) NOT NULL DEFAULT 'Health',
          pinned BOOLEAN DEFAULT FALSE,
          impact TEXT,
          created_at VARCHAR(64) NOT NULL
        );
      `);

      await pool.query(`
        CREATE TABLE IF NOT EXISTS reminders (
          id VARCHAR(64) PRIMARY KEY,
          persona_id VARCHAR(64) NOT NULL,
          title VARCHAR(255) NOT NULL,
          category VARCHAR(64) NOT NULL DEFAULT 'Routine',
          time VARCHAR(32) NOT NULL,
          repeat_rule VARCHAR(32) NOT NULL DEFAULT 'Daily',
          channel VARCHAR(32) NOT NULL DEFAULT 'call',
          enabled BOOLEAN DEFAULT TRUE,
          completed_today BOOLEAN DEFAULT FALSE,
          note TEXT,
          last_triggered_at VARCHAR(64),
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);

      await pool.query(`
        CREATE TABLE IF NOT EXISTS interaction_logs (
          id VARCHAR(64) PRIMARY KEY,
          persona_id VARCHAR(64) NOT NULL,
          type VARCHAR(32) NOT NULL,
          direction VARCHAR(32) NOT NULL DEFAULT 'incoming',
          status VARCHAR(32) NOT NULL,
          summary TEXT NOT NULL,
          transcript_snippet TEXT,
          duration_seconds INT,
          timestamp VARCHAR(64) NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);

      // Safe column migration for existing MySQL tables
      try {
        await pool.query("ALTER TABLE reminders ADD COLUMN channel VARCHAR(32) DEFAULT 'call'");
      } catch {}
      try {
        await pool.query("ALTER TABLE reminders ADD COLUMN last_triggered_at VARCHAR(64)");
      } catch {}

      // Seed if personas table is empty
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const [rows]: any = await pool.query("SELECT COUNT(*) as count FROM personas");
      if (rows && rows[0] && rows[0].count === 0) {
        for (const p of INITIAL_PERSONAS) {
          await pool.query(
            `INSERT INTO personas (id, name, relationship, custom_relationship_label, gender, wake_phrase, personality_traits, speaking_style, voice_style, avatar_preset, accent_color, bio, greeting, proactive_frequency, status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              p.id,
              p.name,
              p.relationship,
              p.customRelationshipLabel || null,
              p.gender,
              p.wakePhrase,
              JSON.stringify(p.personalityTraits),
              p.speakingStyle,
              p.voiceStyle,
              p.avatarPreset,
              p.accentColor,
              p.bio,
              p.greeting,
              p.proactiveFrequency,
              p.status,
            ]
          );
        }

        for (const rem of INITIAL_REMINDERS) {
          await pool.query(
            `INSERT INTO reminders (id, persona_id, title, category, time, repeat_rule, enabled, completed_today, note)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [rem.id, rem.personaId, rem.title, rem.category, rem.time, rem.repeat, rem.enabled, rem.completedToday, rem.note || null]
          );
        }

        for (const mem of INITIAL_MEMORIES) {
          await pool.query(
            `INSERT INTO memory_items (id, persona_id, fact, category, pinned, impact, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [mem.id, mem.personaId, mem.fact, mem.category, mem.pinned, mem.impact, mem.createdAt]
          );
        }
      }
    }

    tablesInitialized = true;
    return true;
  } catch (err) {
    console.error("[ensureDatabaseReady Error]:", err);
    return false;
  }
}

/**
 * Health check tester for Database Connectivity.
 */
export async function testDbConnection(): Promise<DbStatus> {
  const dialect = getDatabaseDialect();

  if (dialect === "none") {
    return {
      connected: false,
      dialect: "none",
      message:
        "DATABASE_URL is not configured in .env.local. Running in in-memory & localStorage fallback mode.",
      tableCounts: {
        personas: memoryStore.personas.length,
        messages: Object.values(memoryStore.messages).flat().length,
        memories: memoryStore.memories.length,
        reminders: memoryStore.reminders.length,
        interactions: memoryStore.interactions.length,
      },
    };
  }

  const isReady = await ensureDatabaseReady();
  if (!isReady) {
    return {
      connected: false,
      dialect,
      message: `Failed to connect to ${dialect} database using DATABASE_URL. Check credentials.`,
    };
  }

  try {
    if (dialect === "postgresql") {
      const pool = getPgPool();
      const pCount = await pool.query("SELECT COUNT(*) FROM personas");
      const msgCount = await pool.query("SELECT COUNT(*) FROM chat_messages");
      const memCount = await pool.query("SELECT COUNT(*) FROM memory_items");
      const remCount = await pool.query("SELECT COUNT(*) FROM reminders");
      const intCount = await pool.query("SELECT COUNT(*) FROM interaction_logs");

      return {
        connected: true,
        dialect: "postgresql",
        message: "Successfully connected to PostgreSQL database.",
        tableCounts: {
          personas: parseInt(pCount.rows[0].count, 10),
          messages: parseInt(msgCount.rows[0].count, 10),
          memories: parseInt(memCount.rows[0].count, 10),
          reminders: parseInt(remCount.rows[0].count, 10),
          interactions: parseInt(intCount.rows[0].count, 10),
        },
      };
    } else if (dialect === "mysql") {
      const pool = getMySqlPool();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const [p]: any = await pool.query("SELECT COUNT(*) as c FROM personas");
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const [msg]: any = await pool.query("SELECT COUNT(*) as c FROM chat_messages");
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const [mem]: any = await pool.query("SELECT COUNT(*) as c FROM memory_items");
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const [rem]: any = await pool.query("SELECT COUNT(*) as c FROM reminders");
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const [intLog]: any = await pool.query("SELECT COUNT(*) as c FROM interaction_logs");

      return {
        connected: true,
        dialect: "mysql",
        message: "Successfully connected to MySQL database.",
        tableCounts: {
          personas: p[0]?.c || 0,
          messages: msg[0]?.c || 0,
          memories: mem[0]?.c || 0,
          reminders: rem[0]?.c || 0,
          interactions: intLog[0]?.c || 0,
        },
      };
    }
  } catch (err) {
    return {
      connected: false,
      dialect,
      message: `Database query error: ${err instanceof Error ? err.message : String(err)}`,
    };
  }

  return {
    connected: false,
    dialect: "none",
    message: "Unknown database status.",
  };
}

// =========================================================================
// PERSONAS CRUD
// =========================================================================

export async function dbGetPersonas(): Promise<Persona[]> {
  const isReady = await ensureDatabaseReady();
  const dialect = getDatabaseDialect();

  if (!isReady || dialect === "none") {
    return memoryStore.personas;
  }

  try {
    if (dialect === "postgresql") {
      const res = await getPgPool().query("SELECT * FROM personas ORDER BY created_at ASC");
      return res.rows.map((r) => ({
        id: r.id,
        name: r.name,
        relationship: r.relationship,
        customRelationshipLabel: r.custom_relationship_label || undefined,
        gender: r.gender,
        wakePhrase: r.wake_phrase,
        personalityTraits: JSON.parse(r.personality_traits || "[]"),
        speakingStyle: r.speaking_style,
        voiceStyle: r.voice_style,
        avatarPreset: r.avatar_preset,
        accentColor: r.accent_color,
        bio: r.bio || "",
        greeting: r.greeting,
        proactiveFrequency: r.proactive_frequency,
        status: r.status,
        lastActiveAt: "Active",
      }));
    } else if (dialect === "mysql") {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const [rows]: any = await getMySqlPool().query("SELECT * FROM personas ORDER BY created_at ASC");
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return rows.map((r: any) => ({
        id: r.id,
        name: r.name,
        relationship: r.relationship,
        customRelationshipLabel: r.custom_relationship_label || undefined,
        gender: r.gender,
        wakePhrase: r.wake_phrase,
        personalityTraits: JSON.parse(r.personality_traits || "[]"),
        speakingStyle: r.speaking_style,
        voiceStyle: r.voice_style,
        avatarPreset: r.avatar_preset,
        accentColor: r.accent_color,
        bio: r.bio || "",
        greeting: r.greeting,
        proactiveFrequency: r.proactive_frequency,
        status: r.status,
        lastActiveAt: "Active",
      }));
    }
  } catch (err) {
    console.warn("dbGetPersonas error, fallback to memory:", err);
  }

  return memoryStore.personas;
}

export async function dbCreatePersona(persona: Persona): Promise<Persona> {
  const isReady = await ensureDatabaseReady();
  const dialect = getDatabaseDialect();

  if (!isReady || dialect === "none") {
    memoryStore.personas.unshift(persona);
    return persona;
  }

  try {
    if (dialect === "postgresql") {
      await getPgPool().query(
        `INSERT INTO personas (id, name, relationship, custom_relationship_label, gender, wake_phrase, personality_traits, speaking_style, voice_style, avatar_preset, accent_color, bio, greeting, proactive_frequency, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)`,
        [
          persona.id,
          persona.name,
          persona.relationship,
          persona.customRelationshipLabel || null,
          persona.gender,
          persona.wakePhrase,
          JSON.stringify(persona.personalityTraits),
          persona.speakingStyle,
          persona.voiceStyle,
          persona.avatarPreset,
          persona.accentColor,
          persona.bio,
          persona.greeting,
          persona.proactiveFrequency,
          persona.status,
        ]
      );
    } else if (dialect === "mysql") {
      await getMySqlPool().query(
        `INSERT INTO personas (id, name, relationship, custom_relationship_label, gender, wake_phrase, personality_traits, speaking_style, voice_style, avatar_preset, accent_color, bio, greeting, proactive_frequency, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          persona.id,
          persona.name,
          persona.relationship,
          persona.customRelationshipLabel || null,
          persona.gender,
          persona.wakePhrase,
          JSON.stringify(persona.personalityTraits),
          persona.speakingStyle,
          persona.voiceStyle,
          persona.avatarPreset,
          persona.accentColor,
          persona.bio,
          persona.greeting,
          persona.proactiveFrequency,
          persona.status,
        ]
      );
    }
  } catch (err) {
    console.error("dbCreatePersona error:", err);
  }

  return persona;
}

export async function dbUpdatePersona(id: string, updates: Partial<Persona>): Promise<void> {
  const isReady = await ensureDatabaseReady();
  const dialect = getDatabaseDialect();

  if (!isReady || dialect === "none") {
    memoryStore.personas = memoryStore.personas.map((p) =>
      p.id === id ? { ...p, ...updates } : p
    );
    return;
  }

  try {
    if (dialect === "postgresql") {
      const existing = await getPgPool().query("SELECT * FROM personas WHERE id = $1", [id]);
      if (existing.rows.length === 0) return;
      const cur = existing.rows[0];

      await getPgPool().query(
        `UPDATE personas SET
          name = $1, relationship = $2, custom_relationship_label = $3, gender = $4,
          wake_phrase = $5, personality_traits = $6, speaking_style = $7, voice_style = $8,
          avatar_preset = $9, bio = $10, greeting = $11, proactive_frequency = $12
         WHERE id = $13`,
        [
          updates.name ?? cur.name,
          updates.relationship ?? cur.relationship,
          updates.customRelationshipLabel ?? cur.custom_relationship_label,
          updates.gender ?? cur.gender,
          updates.wakePhrase ?? cur.wake_phrase,
          updates.personalityTraits ? JSON.stringify(updates.personalityTraits) : cur.personality_traits,
          updates.speakingStyle ?? cur.speaking_style,
          updates.voiceStyle ?? cur.voice_style,
          updates.avatarPreset ?? cur.avatar_preset,
          updates.bio ?? cur.bio,
          updates.greeting ?? cur.greeting,
          updates.proactiveFrequency ?? cur.proactive_frequency,
          id,
        ]
      );
    } else if (dialect === "mysql") {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const [rows]: any = await getMySqlPool().query("SELECT * FROM personas WHERE id = ?", [id]);
      if (!rows || rows.length === 0) return;
      const cur = rows[0];

      await getMySqlPool().query(
        `UPDATE personas SET
          name = ?, relationship = ?, custom_relationship_label = ?, gender = ?,
          wake_phrase = ?, personality_traits = ?, speaking_style = ?, voice_style = ?,
          avatar_preset = ?, bio = ?, greeting = ?, proactive_frequency = ?
         WHERE id = ?`,
        [
          updates.name ?? cur.name,
          updates.relationship ?? cur.relationship,
          updates.customRelationshipLabel ?? cur.custom_relationship_label,
          updates.gender ?? cur.gender,
          updates.wakePhrase ?? cur.wake_phrase,
          updates.personalityTraits ? JSON.stringify(updates.personalityTraits) : cur.personality_traits,
          updates.speakingStyle ?? cur.speaking_style,
          updates.voiceStyle ?? cur.voice_style,
          updates.avatarPreset ?? cur.avatar_preset,
          updates.bio ?? cur.bio,
          updates.greeting ?? cur.greeting,
          updates.proactiveFrequency ?? cur.proactive_frequency,
          id,
        ]
      );
    }
  } catch (err) {
    console.error("dbUpdatePersona error:", err);
  }
}

export async function dbDeletePersona(id: string): Promise<void> {
  const isReady = await ensureDatabaseReady();
  const dialect = getDatabaseDialect();

  if (!isReady || dialect === "none") {
    memoryStore.personas = memoryStore.personas.filter((p) => p.id !== id);
    return;
  }

  try {
    if (dialect === "postgresql") {
      await getPgPool().query("DELETE FROM personas WHERE id = $1", [id]);
      await getPgPool().query("DELETE FROM chat_messages WHERE persona_id = $1", [id]);
      await getPgPool().query("DELETE FROM memory_items WHERE persona_id = $1", [id]);
      await getPgPool().query("DELETE FROM reminders WHERE persona_id = $1", [id]);
      await getPgPool().query("DELETE FROM interaction_logs WHERE persona_id = $1", [id]);
    } else if (dialect === "mysql") {
      await getMySqlPool().query("DELETE FROM personas WHERE id = ?", [id]);
      await getMySqlPool().query("DELETE FROM chat_messages WHERE persona_id = ?", [id]);
      await getMySqlPool().query("DELETE FROM memory_items WHERE persona_id = ?", [id]);
      await getMySqlPool().query("DELETE FROM reminders WHERE persona_id = ?", [id]);
      await getMySqlPool().query("DELETE FROM interaction_logs WHERE persona_id = ?", [id]);
    }
  } catch (err) {
    console.error("dbDeletePersona error:", err);
  }
}

// =========================================================================
// CHAT MESSAGES CRUD
// =========================================================================

export async function dbGetMessages(personaId: string, limit = 50): Promise<ChatMessage[]> {
  const isReady = await ensureDatabaseReady();
  const dialect = getDatabaseDialect();

  if (!isReady || dialect === "none") {
    return memoryStore.messages[personaId] || [];
  }

  try {
    if (dialect === "postgresql") {
      const res = await getPgPool().query(
        "SELECT * FROM chat_messages WHERE persona_id = $1 ORDER BY created_at ASC LIMIT $2",
        [personaId, limit]
      );
      return res.rows.map((r) => ({
        id: r.id,
        personaId: r.persona_id,
        sender: r.sender,
        text: r.text,
        timestamp: r.timestamp,
        emotion: r.emotion || undefined,
        viaVoice: Boolean(r.via_voice),
        notedMemory: r.noted_memory || undefined,
      }));
    } else if (dialect === "mysql") {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const [rows]: any = await getMySqlPool().query(
        "SELECT * FROM chat_messages WHERE persona_id = ? ORDER BY created_at ASC LIMIT ?",
        [personaId, limit]
      );
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return rows.map((r: any) => ({
        id: r.id,
        personaId: r.persona_id,
        sender: r.sender,
        text: r.text,
        timestamp: r.timestamp,
        emotion: r.emotion || undefined,
        viaVoice: Boolean(r.via_voice),
        notedMemory: r.noted_memory || undefined,
      }));
    }
  } catch (err) {
    console.warn("dbGetMessages error, fallback:", err);
  }

  return memoryStore.messages[personaId] || [];
}

export async function dbSaveMessage(msg: ChatMessage): Promise<ChatMessage> {
  const isReady = await ensureDatabaseReady();
  const dialect = getDatabaseDialect();

  if (!isReady || dialect === "none") {
    if (!memoryStore.messages[msg.personaId]) {
      memoryStore.messages[msg.personaId] = [];
    }
    memoryStore.messages[msg.personaId].push(msg);
    return msg;
  }

  try {
    if (dialect === "postgresql") {
      await getPgPool().query(
        `INSERT INTO chat_messages (id, persona_id, sender, text, timestamp, emotion, via_voice, noted_memory)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          msg.id,
          msg.personaId,
          msg.sender,
          msg.text,
          msg.timestamp,
          msg.emotion || null,
          Boolean(msg.viaVoice),
          msg.notedMemory || null,
        ]
      );
    } else if (dialect === "mysql") {
      await getMySqlPool().query(
        `INSERT INTO chat_messages (id, persona_id, sender, text, timestamp, emotion, via_voice, noted_memory)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          msg.id,
          msg.personaId,
          msg.sender,
          msg.text,
          msg.timestamp,
          msg.emotion || null,
          Boolean(msg.viaVoice),
          msg.notedMemory || null,
        ]
      );
    }
  } catch (err) {
    console.error("dbSaveMessage error:", err);
  }

  return msg;
}

export async function dbClearMessages(personaId: string): Promise<void> {
  const isReady = await ensureDatabaseReady();
  const dialect = getDatabaseDialect();

  if (!isReady || dialect === "none") {
    memoryStore.messages[personaId] = [];
    return;
  }

  try {
    if (dialect === "postgresql") {
      await getPgPool().query("DELETE FROM chat_messages WHERE persona_id = $1", [personaId]);
    } else if (dialect === "mysql") {
      await getMySqlPool().query("DELETE FROM chat_messages WHERE persona_id = ?", [personaId]);
    }
  } catch (err) {
    console.error("dbClearMessages error:", err);
  }
}

// =========================================================================
// MEMORY ITEMS (LONG-TERM PERSISTENCE)
// =========================================================================

export async function dbGetMemories(personaId?: string): Promise<MemoryItem[]> {
  const isReady = await ensureDatabaseReady();
  const dialect = getDatabaseDialect();

  if (!isReady || dialect === "none") {
    return personaId
      ? memoryStore.memories.filter((m) => m.personaId === personaId)
      : memoryStore.memories;
  }

  try {
    if (dialect === "postgresql") {
      const sql = personaId
        ? "SELECT * FROM memory_items WHERE persona_id = $1 ORDER BY pinned DESC, created_at DESC"
        : "SELECT * FROM memory_items ORDER BY pinned DESC, created_at DESC";
      const params = personaId ? [personaId] : [];
      const res = await getPgPool().query(sql, params);
      return res.rows.map((r) => ({
        id: r.id,
        personaId: r.persona_id,
        fact: r.fact,
        category: r.category,
        pinned: Boolean(r.pinned),
        impact: r.impact || "",
        createdAt: r.created_at,
      }));
    } else if (dialect === "mysql") {
      const sql = personaId
        ? "SELECT * FROM memory_items WHERE persona_id = ? ORDER BY pinned DESC, created_at DESC"
        : "SELECT * FROM memory_items ORDER BY pinned DESC, created_at DESC";
      const params = personaId ? [personaId] : [];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const [rows]: any = await getMySqlPool().query(sql, params);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return rows.map((r: any) => ({
        id: r.id,
        personaId: r.persona_id,
        fact: r.fact,
        category: r.category,
        pinned: Boolean(r.pinned),
        impact: r.impact || "",
        createdAt: r.created_at,
      }));
    }
  } catch (err) {
    console.warn("dbGetMemories error, fallback:", err);
  }

  return personaId
    ? memoryStore.memories.filter((m) => m.personaId === personaId)
    : memoryStore.memories;
}

export async function dbSaveMemory(mem: MemoryItem): Promise<MemoryItem> {
  const isReady = await ensureDatabaseReady();
  const dialect = getDatabaseDialect();

  if (!isReady || dialect === "none") {
    memoryStore.memories.unshift(mem);
    return mem;
  }

  try {
    if (dialect === "postgresql") {
      await getPgPool().query(
        `INSERT INTO memory_items (id, persona_id, fact, category, pinned, impact, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [mem.id, mem.personaId, mem.fact, mem.category, mem.pinned, mem.impact || null, mem.createdAt]
      );
    } else if (dialect === "mysql") {
      await getMySqlPool().query(
        `INSERT INTO memory_items (id, persona_id, fact, category, pinned, impact, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [mem.id, mem.personaId, mem.fact, mem.category, mem.pinned, mem.impact || null, mem.createdAt]
      );
    }
  } catch (err) {
    console.error("dbSaveMemory error:", err);
  }

  return mem;
}

export async function dbTogglePinMemory(id: string): Promise<void> {
  const isReady = await ensureDatabaseReady();
  const dialect = getDatabaseDialect();

  if (!isReady || dialect === "none") {
    memoryStore.memories = memoryStore.memories.map((m) =>
      m.id === id ? { ...m, pinned: !m.pinned } : m
    );
    return;
  }

  try {
    if (dialect === "postgresql") {
      await getPgPool().query("UPDATE memory_items SET pinned = NOT pinned WHERE id = $1", [id]);
    } else if (dialect === "mysql") {
      await getMySqlPool().query("UPDATE memory_items SET pinned = NOT pinned WHERE id = ?", [id]);
    }
  } catch (err) {
    console.error("dbTogglePinMemory error:", err);
  }
}

export async function dbDeleteMemory(id: string): Promise<void> {
  const isReady = await ensureDatabaseReady();
  const dialect = getDatabaseDialect();

  if (!isReady || dialect === "none") {
    memoryStore.memories = memoryStore.memories.filter((m) => m.id !== id);
    return;
  }

  try {
    if (dialect === "postgresql") {
      await getPgPool().query("DELETE FROM memory_items WHERE id = $1", [id]);
    } else if (dialect === "mysql") {
      await getMySqlPool().query("DELETE FROM memory_items WHERE id = ?", [id]);
    }
  } catch (err) {
    console.error("dbDeleteMemory error:", err);
  }
}

export async function dbClearMemories(personaId: string): Promise<void> {
  const isReady = await ensureDatabaseReady();
  const dialect = getDatabaseDialect();

  if (!isReady || dialect === "none") {
    memoryStore.memories = memoryStore.memories.filter((m) => m.personaId !== personaId);
    return;
  }

  try {
    if (dialect === "postgresql") {
      await getPgPool().query("DELETE FROM memory_items WHERE persona_id = $1", [personaId]);
    } else if (dialect === "mysql") {
      await getMySqlPool().query("DELETE FROM memory_items WHERE persona_id = ?", [personaId]);
    }
  } catch (err) {
    console.error("dbClearMemories error:", err);
  }
}

// =========================================================================
// REMINDERS CRUD
// =========================================================================

export async function dbGetReminders(): Promise<Reminder[]> {
  const isReady = await ensureDatabaseReady();
  const dialect = getDatabaseDialect();

  if (!isReady || dialect === "none") {
    return memoryStore.reminders;
  }

  try {
    if (dialect === "postgresql") {
      const res = await getPgPool().query("SELECT * FROM reminders ORDER BY created_at DESC");
      return res.rows.map((r) => ({
        id: r.id,
        personaId: r.persona_id,
        title: r.title,
        category: r.category,
        time: r.time,
        repeat: r.repeat_rule,
        channel: (r.channel as "call" | "message") || "call",
        enabled: Boolean(r.enabled),
        completedToday: Boolean(r.completed_today),
        note: r.note || undefined,
        lastTriggeredAt: r.last_triggered_at || undefined,
      }));
    } else if (dialect === "mysql") {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const [rows]: any = await getMySqlPool().query("SELECT * FROM reminders ORDER BY created_at DESC");
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return rows.map((r: any) => ({
        id: r.id,
        personaId: r.persona_id,
        title: r.title,
        category: r.category,
        time: r.time,
        repeat: r.repeat_rule,
        channel: (r.channel as "call" | "message") || "call",
        enabled: Boolean(r.enabled),
        completedToday: Boolean(r.completed_today),
        note: r.note || undefined,
        lastTriggeredAt: r.last_triggered_at || undefined,
      }));
    }
  } catch (err) {
    console.warn("dbGetReminders error, fallback:", err);
  }

  return memoryStore.reminders;
}

export async function dbSaveReminder(rem: Reminder): Promise<Reminder> {
  const isReady = await ensureDatabaseReady();
  const dialect = getDatabaseDialect();

  if (!isReady || dialect === "none") {
    memoryStore.reminders.unshift(rem);
    return rem;
  }

  try {
    if (dialect === "postgresql") {
      await getPgPool().query(
        `INSERT INTO reminders (id, persona_id, title, category, time, repeat_rule, channel, enabled, completed_today, note, last_triggered_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [
          rem.id,
          rem.personaId,
          rem.title,
          rem.category,
          rem.time,
          rem.repeat,
          rem.channel || "call",
          rem.enabled,
          rem.completedToday,
          rem.note || null,
          rem.lastTriggeredAt || null,
        ]
      );
    } else if (dialect === "mysql") {
      await getMySqlPool().query(
        `INSERT INTO reminders (id, persona_id, title, category, time, repeat_rule, channel, enabled, completed_today, note, last_triggered_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          rem.id,
          rem.personaId,
          rem.title,
          rem.category,
          rem.time,
          rem.repeat,
          rem.channel || "call",
          rem.enabled,
          rem.completedToday,
          rem.note || null,
          rem.lastTriggeredAt || null,
        ]
      );
    }
  } catch (err) {
    console.error("dbSaveReminder error:", err);
  }

  return rem;
}

export async function dbUpdateReminder(id: string, updates: Partial<Reminder>): Promise<void> {
  const isReady = await ensureDatabaseReady();
  const dialect = getDatabaseDialect();

  if (!isReady || dialect === "none") {
    memoryStore.reminders = memoryStore.reminders.map((r) =>
      r.id === id ? { ...r, ...updates } : r
    );
    return;
  }

  try {
    if (dialect === "postgresql") {
      const cur = (await getPgPool().query("SELECT * FROM reminders WHERE id = $1", [id])).rows[0];
      if (!cur) return;
      await getPgPool().query(
        `UPDATE reminders SET
          title = $1, category = $2, time = $3, repeat_rule = $4,
          channel = $5, enabled = $6, completed_today = $7, note = $8,
          last_triggered_at = $9
         WHERE id = $10`,
        [
          updates.title ?? cur.title,
          updates.category ?? cur.category,
          updates.time ?? cur.time,
          updates.repeat ?? cur.repeat_rule,
          updates.channel ?? cur.channel ?? "call",
          updates.enabled !== undefined ? updates.enabled : cur.enabled,
          updates.completedToday !== undefined ? updates.completedToday : cur.completed_today,
          updates.note ?? cur.note,
          updates.lastTriggeredAt !== undefined ? updates.lastTriggeredAt : cur.last_triggered_at,
          id,
        ]
      );
    } else if (dialect === "mysql") {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const [rows]: any = await getMySqlPool().query("SELECT * FROM reminders WHERE id = ?", [id]);
      if (!rows || rows.length === 0) return;
      const cur = rows[0];
      await getMySqlPool().query(
        `UPDATE reminders SET
          title = ?, category = ?, time = ?, repeat_rule = ?,
          channel = ?, enabled = ?, completed_today = ?, note = ?,
          last_triggered_at = ?
         WHERE id = ?`,
        [
          updates.title ?? cur.title,
          updates.category ?? cur.category,
          updates.time ?? cur.time,
          updates.repeat ?? cur.repeat_rule,
          updates.channel ?? cur.channel ?? "call",
          updates.enabled !== undefined ? updates.enabled : cur.enabled,
          updates.completedToday !== undefined ? updates.completedToday : cur.completed_today,
          updates.note ?? cur.note,
          updates.lastTriggeredAt !== undefined ? updates.lastTriggeredAt : cur.last_triggered_at,
          id,
        ]
      );
    }
  } catch (err) {
    console.error("dbUpdateReminder error:", err);
  }
}

export async function dbDeleteReminder(id: string): Promise<void> {
  const isReady = await ensureDatabaseReady();
  const dialect = getDatabaseDialect();

  if (!isReady || dialect === "none") {
    memoryStore.reminders = memoryStore.reminders.filter((r) => r.id !== id);
    return;
  }

  try {
    if (dialect === "postgresql") {
      await getPgPool().query("DELETE FROM reminders WHERE id = $1", [id]);
    } else if (dialect === "mysql") {
      await getMySqlPool().query("DELETE FROM reminders WHERE id = ?", [id]);
    }
  } catch (err) {
    console.error("dbDeleteReminder error:", err);
  }
}

// =========================================================================
// INTERACTION LOGS CRUD
// =========================================================================

export async function dbGetInteractions(limit = 50): Promise<InteractionLog[]> {
  const isReady = await ensureDatabaseReady();
  const dialect = getDatabaseDialect();

  if (!isReady || dialect === "none") {
    return memoryStore.interactions;
  }

  try {
    if (dialect === "postgresql") {
      const res = await getPgPool().query(
        "SELECT * FROM interaction_logs ORDER BY created_at DESC LIMIT $1",
        [limit]
      );
      return res.rows.map((r) => ({
        id: r.id,
        personaId: r.persona_id,
        type: r.type,
        direction: r.direction,
        status: r.status,
        summary: r.summary,
        transcriptSnippet: r.transcript_snippet || undefined,
        durationSeconds: r.duration_seconds || undefined,
        timestamp: r.timestamp,
      }));
    } else if (dialect === "mysql") {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const [rows]: any = await getMySqlPool().query(
        "SELECT * FROM interaction_logs ORDER BY created_at DESC LIMIT ?",
        [limit]
      );
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      return rows.map((r: any) => ({
        id: r.id,
        personaId: r.persona_id,
        type: r.type,
        direction: r.direction,
        status: r.status,
        summary: r.summary,
        transcriptSnippet: r.transcript_snippet || undefined,
        durationSeconds: r.duration_seconds || undefined,
        timestamp: r.timestamp,
      }));
    }
  } catch (err) {
    console.warn("dbGetInteractions error, fallback:", err);
  }

  return memoryStore.interactions;
}

export async function dbSaveInteraction(log: InteractionLog): Promise<InteractionLog> {
  const isReady = await ensureDatabaseReady();
  const dialect = getDatabaseDialect();

  if (!isReady || dialect === "none") {
    memoryStore.interactions.unshift(log);
    return log;
  }

  try {
    if (dialect === "postgresql") {
      await getPgPool().query(
        `INSERT INTO interaction_logs (id, persona_id, type, direction, status, summary, transcript_snippet, duration_seconds, timestamp)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          log.id,
          log.personaId,
          log.type,
          log.direction,
          log.status,
          log.summary,
          log.transcriptSnippet || null,
          log.durationSeconds || null,
          log.timestamp,
        ]
      );
    } else if (dialect === "mysql") {
      await getMySqlPool().query(
        `INSERT INTO interaction_logs (id, persona_id, type, direction, status, summary, transcript_snippet, duration_seconds, timestamp)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          log.id,
          log.personaId,
          log.type,
          log.direction,
          log.status,
          log.summary,
          log.transcriptSnippet || null,
          log.durationSeconds || null,
          log.timestamp,
        ]
      );
    }
  } catch (err) {
    console.error("dbSaveInteraction error:", err);
  }

  return log;
}
