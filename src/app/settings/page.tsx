"use client";

import React, { useState } from "react";
import {
  Bell,
  BellRing,
  Check,
  Cpu,
  Database,
  Key,
  Mic,
  Radio,
  RefreshCw,
  RotateCcw,
  Smartphone,
  Sparkles,
  Volume2,
  Zap,
} from "lucide-react";
import { useCompanion } from "@/context/CompanionContext";

export default function SettingsPage() {
  const {
    settings,
    updateSettings,
    resetDemoData,
    lastModelUsed,
    isRealAiActive,
    activeVoiceEngine,
    stopAudioSpeaking,
    dbStatus,
    isDbLoading,
    refreshFromDb,
  } = useCompanion();
  const [resetDone, setResetDone] = useState(false);
  const [isTestingDb, setIsTestingDb] = useState(false);
  const [dbDetails, setDbDetails] = useState<{
    connected: boolean;
    dialect?: string;
    message?: string;
    counts?: {
      personas: number;
      chatMessages: number;
      memoryItems: number;
      reminders: number;
      interactionLogs: number;
    };
  } | null>(null);

  const handleTestDb = async () => {
    setIsTestingDb(true);
    try {
      const res = await fetch("/api/health/db");
      const data = await res.json();
      setDbDetails(data);
      await refreshFromDb();
    } catch (e) {
      setDbDetails({
        connected: false,
        message: e instanceof Error ? e.message : "Failed to query database health",
      });
    } finally {
      setIsTestingDb(false);
    }
  };

  const [isTestingProactive, setIsTestingProactive] = useState(false);
  const [proactiveResult, setProactiveResult] = useState<string | null>(null);

  const handleTestProactive = async () => {
    setIsTestingProactive(true);
    setProactiveResult(null);
    try {
      const res = await fetch(`/api/proactive/check?t=${Date.now()}`, {
        headers: { "x-app-request": "true" },
      });
      const data = await res.json();
      if (data.success) {
        setProactiveResult(
          `Checked at ${new Date(data.serverTime).toLocaleTimeString()}. Pending triggers detected: ${data.triggersCount}`
        );
      } else {
        setProactiveResult(`Response: ${data.error || "No due triggers right now."}`);
      }
    } catch (e) {
      setProactiveResult(`Error: ${e instanceof Error ? e.message : "Failed to check proactive endpoint"}`);
    } finally {
      setIsTestingProactive(false);
    }
  };

  const handleToggleNotif = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      alert("Browser Web Notifications are not supported in this browser.");
      return;
    }
    if (Notification.permission === "granted") {
      updateSettings({ browserAlertsEnabled: !settings.browserAlertsEnabled });
    } else {
      const res = await Notification.requestPermission();
      if (res === "granted") {
        updateSettings({ browserAlertsEnabled: true });
      } else {
        updateSettings({ browserAlertsEnabled: false });
      }
    }
  };

  const handleReset = () => {
    if (confirm("Reset all personas, chat histories, reminders, and memories to default demo data?")) {
      resetDemoData();
      setResetDone(true);
      setTimeout(() => setResetDone(false), 2500);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      <div>
        <h2 className="text-xl font-bold text-white">App Settings & AI Voice Engine</h2>
        <p className="text-xs text-slate-400">
          Configure stage animation preferences, wake-word sensitivity, voice synthesis, and inspect your Gemini & TTS pipelines.
        </p>
      </div>

      {/* STAGE 2: REAL GEMINI AI ENGINE STATUS */}
      <section className="rounded-3xl bg-gradient-to-r from-[#0c1428] via-[#0e1730] to-[#121c38] border border-indigo-500/40 p-6 space-y-4 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600/30 border border-indigo-500/50 flex items-center justify-center">
              <Cpu className="w-5 h-5 text-indigo-400" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">
                Gemini AI Engine (Stage 2 Active)
              </h3>
              <p className="text-xs text-slate-400">
                Official <code className="text-indigo-300">@google/genai</code> SDK via Next.js Route Handlers (<code className="text-indigo-300">/api/chat</code>)
              </p>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-semibold border ${
              isRealAiActive
                ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                : "bg-amber-500/15 border-amber-500/40 text-amber-300"
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            {lastModelUsed}
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 text-xs text-slate-300 space-y-2 leading-relaxed">
          <div className="flex items-center gap-2 text-indigo-300 font-semibold">
            <Key className="w-4 h-4" />
            <span>Environment Variable Configuration</span>
          </div>
          <p>
            The Gemini API key is kept <strong>strictly server-side</strong>. To provide or update your key, create a file named <code className="text-amber-300 font-mono">.env.local</code> in the project root:
          </p>
          <pre className="p-3 rounded-xl bg-slate-950 font-mono text-[11px] text-emerald-300 border border-slate-800 overflow-x-auto">
            GEMINI_API_KEY=AIzaSy...your_actual_key_here
          </pre>
          <p className="text-[11px] text-slate-400">
            Note: If <code className="font-mono text-slate-300">GEMINI_API_KEY</code> is not yet provided, the app runs in intelligent fallback mode with contextually responsive mock personas so your testing is never interrupted.
          </p>
        </div>
      </section>

      {/* STAGE 3: VOICE PIPELINE & TTS ENGINE */}
      <section className="rounded-3xl bg-gradient-to-r from-[#0a1826] via-[#091b2c] to-[#0c1f33] border border-cyan-500/40 p-6 space-y-4 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-cyan-600/30 border border-cyan-500/50 flex items-center justify-center">
              <Volume2 className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">
                Voice Pipeline & Text-to-Speech (Stage 3 Active)
              </h3>
              <p className="text-xs text-slate-400">
                Server-side TTS Route (<code className="text-cyan-300">/api/tts</code>) + Web SpeechSynthesis Fallback
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-semibold bg-cyan-500/15 border border-cyan-500/40 text-cyan-300">
            Engine: {activeVoiceEngine !== "none" ? activeVoiceEngine : "auto-fallback"}
          </span>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 text-xs text-slate-300 space-y-2 leading-relaxed">
          <p className="font-semibold text-cyan-300 flex items-center gap-2">
            <Key className="w-4 h-4" /> Optional Neural TTS Keys (.env.local)
          </p>
          <p>
            If you wish to use ElevenLabs or OpenAI TTS for hyper-realistic voice audio, add either key to <code className="text-amber-300 font-mono">.env.local</code>:
          </p>
          <pre className="p-3 rounded-xl bg-slate-950 font-mono text-[11px] text-cyan-300 border border-slate-800 overflow-x-auto">
            ELEVENLABS_API_KEY=your_elevenlabs_key_here
            OPENAI_API_KEY=your_openai_key_here
          </pre>
          <p className="text-[11px] text-slate-400">
            If neither key is configured, AuraCompanion automatically uses the built-in browser SpeechSynthesis engine with pitch, cadence, and gender mapping per persona!
          </p>
        </div>
      </section>

      {/* STAGE 4: RELATIONAL DATABASE & PERSISTENCE */}
      <section className="rounded-3xl bg-gradient-to-r from-[#0c1820] via-[#0e1d24] to-[#122329] border border-emerald-500/40 p-6 space-y-4 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-600/30 border border-emerald-500/50 flex items-center justify-center">
              <Database className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">
                Relational Database & Long-Term Memory (Stage 4 Active)
              </h3>
              <p className="text-xs text-slate-400">
                PostgreSQL & MySQL Universal Connection Pool via Next.js Server Routes (<code className="text-emerald-300">/api/*</code>)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-semibold border ${
                dbStatus.connected
                  ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                  : "bg-slate-800 border-slate-700 text-slate-400"
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  dbStatus.connected ? "bg-emerald-400 animate-pulse" : "bg-slate-500"
                }`}
              />
              {dbStatus.connected ? `Connected (${dbStatus.dialect})` : "Local Storage Fallback"}
            </span>

            <button
              onClick={handleTestDb}
              disabled={isTestingDb || isDbLoading}
              className="px-3 py-1 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center gap-1.5 transition disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isTestingDb || isDbLoading ? "animate-spin" : ""}`}
              />
              <span>Test & Sync</span>
            </button>
          </div>
        </div>

        {dbDetails && (
          <div className="p-3.5 rounded-2xl bg-emerald-950/30 border border-emerald-600/30 text-xs text-emerald-200 space-y-2 font-mono">
            <p className="font-bold flex items-center gap-1.5 text-emerald-300">
              <Check className="w-4 h-4" /> Live DB Status: {dbDetails.dialect?.toUpperCase() ?? "LOCAL"}
            </p>
            <p className="text-[11px] text-slate-300">{dbDetails.message}</p>
            {dbDetails.counts && (
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1 text-[11px] text-slate-300">
                <div className="bg-slate-900/80 p-2 rounded-xl border border-slate-800 text-center">
                  <span className="block text-slate-400 text-[10px]">Personas</span>
                  <span className="font-bold text-white text-sm">{dbDetails.counts.personas}</span>
                </div>
                <div className="bg-slate-900/80 p-2 rounded-xl border border-slate-800 text-center">
                  <span className="block text-slate-400 text-[10px]">Messages</span>
                  <span className="font-bold text-white text-sm">{dbDetails.counts.chatMessages}</span>
                </div>
                <div className="bg-slate-900/80 p-2 rounded-xl border border-slate-800 text-center">
                  <span className="block text-slate-400 text-[10px]">Memories</span>
                  <span className="font-bold text-white text-sm">{dbDetails.counts.memoryItems}</span>
                </div>
                <div className="bg-slate-900/80 p-2 rounded-xl border border-slate-800 text-center">
                  <span className="block text-slate-400 text-[10px]">Reminders</span>
                  <span className="font-bold text-white text-sm">{dbDetails.counts.reminders}</span>
                </div>
                <div className="bg-slate-900/80 p-2 rounded-xl border border-slate-800 text-center">
                  <span className="block text-slate-400 text-[10px]">Logs</span>
                  <span className="font-bold text-white text-sm">{dbDetails.counts.interactionLogs}</span>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 text-xs text-slate-300 space-y-2 leading-relaxed">
          <div className="flex items-center gap-2 text-emerald-300 font-semibold">
            <Key className="w-4 h-4" />
            <span>Database Connection String (.env.local)</span>
          </div>
          <p>
            To connect a remote or local database, provide <code className="text-amber-300 font-mono">DATABASE_URL</code> in <code className="text-amber-300 font-mono">.env.local</code>. AuraCompanion automatically detects PostgreSQL or MySQL, provisions all 5 tables, and auto-seeds initial personas:
          </p>
          <pre className="p-3 rounded-xl bg-slate-950 font-mono text-[11px] text-emerald-300 border border-slate-800 overflow-x-auto space-y-1">
            <div># PostgreSQL / Supabase / Neon / AWS RDS:</div>
            <div>DATABASE_URL=&quot;postgresql://postgres:password@localhost:5432/auracompanion?sslmode=disable&quot;</div>
            <div className="pt-1 text-slate-500"># or MySQL / PlanetScale:</div>
            <div className="text-cyan-300">DATABASE_URL=&quot;mysql://root:password@localhost:3306/auracompanion&quot;</div>
          </pre>
          <p className="text-[11px] text-slate-400">
            If <code className="font-mono text-slate-300">DATABASE_URL</code> is omitted, AuraCompanion seamlessly persists data in browser <code className="font-mono text-slate-300">localStorage</code>, so development and UI testing never fail.
          </p>
        </div>
      </section>

      {/* STAGE 5: PROACTIVE SCHEDULER & REMINDER CALLS */}
      <section className="rounded-3xl bg-gradient-to-r from-[#17130b] via-[#21190a] to-[#261d0c] border border-amber-500/40 p-6 space-y-4 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-600/30 border border-amber-500/50 flex items-center justify-center">
              <BellRing className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">
                Proactive Scheduler & Reminder Calls (Stage 5 Active)
              </h3>
              <p className="text-xs text-slate-400">
                Autonomous Reminders, Spontaneous Check-ins, Web Audio Ringtone & Desktop Web Notifications
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleToggleNotif}
              className={`px-3 py-1 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition ${
                settings.browserAlertsEnabled
                  ? "bg-emerald-500/20 border-emerald-500/40 text-emerald-300"
                  : "bg-slate-800 border-slate-700 text-slate-400 hover:text-white"
              }`}
            >
              <Radio className={`w-3.5 h-3.5 ${settings.browserAlertsEnabled ? "text-emerald-400 animate-pulse" : "text-slate-500"}`} />
              <span>{settings.browserAlertsEnabled ? "Web Alerts On" : "Enable Alerts"}</span>
            </button>

            <button
              onClick={handleTestProactive}
              disabled={isTestingProactive}
              className="px-3 py-1 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-semibold flex items-center gap-1.5 transition disabled:opacity-50"
            >
              <Zap className={`w-3.5 h-3.5 ${isTestingProactive ? "animate-spin text-amber-400" : ""}`} />
              <span>Test Check Engine</span>
            </button>
          </div>
        </div>

        {proactiveResult && (
          <div className="p-3.5 rounded-2xl bg-amber-950/40 border border-amber-500/40 text-xs font-mono text-amber-200">
            <p className="font-bold flex items-center gap-1.5 text-amber-300">
              <Check className="w-4 h-4" /> Proactive Engine Test Result:
            </p>
            <p className="text-[11px] text-slate-300 mt-1">{proactiveResult}</p>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-200">Watcher Polling Interval</p>
              <p className="text-[11px] text-slate-400">Background interval to check due reminders</p>
            </div>
            <select
              value={settings.proactivePollingIntervalSeconds || 30}
              onChange={(e) =>
                updateSettings({ proactivePollingIntervalSeconds: parseInt(e.target.value, 10) })
              }
              className="px-2.5 py-1 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
            >
              <option value="15">15 seconds</option>
              <option value="30">30 seconds (Default)</option>
              <option value="60">60 seconds</option>
            </select>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-slate-200">Proactive Notifications</p>
              <p className="text-[11px] text-slate-400">Allow spontaneous care calls & messages</p>
            </div>
            <input
              type="checkbox"
              checked={settings.proactiveNotifications}
              onChange={(e) => updateSettings({ proactiveNotifications: e.target.checked })}
              className="w-4 h-4 accent-amber-500 rounded"
            />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 text-xs text-slate-300 space-y-2 leading-relaxed">
          <div className="flex items-center gap-2 text-amber-300 font-semibold">
            <Key className="w-4 h-4" />
            <span>External Cron & Production Scheduler Security (CRON_SECRET)</span>
          </div>
          <p>
            To trigger proactive checks via external cron providers (e.g. Vercel Cron, GitHub Actions, AWS EventBridge, or Linux cron), set <code className="text-amber-300 font-mono">CRON_SECRET</code> in <code className="text-amber-300 font-mono">.env.local</code>:
          </p>
          <pre className="p-3 rounded-xl bg-slate-950 font-mono text-[11px] text-amber-300 border border-slate-800 overflow-x-auto space-y-1">
            <div>CRON_SECRET=your_secret_cron_token_here</div>
            <div className="pt-1 text-slate-500"># External curl or scheduler request:</div>
            <div className="text-emerald-300">curl -X GET https://your-domain.com/api/proactive/check -H &quot;Authorization: Bearer your_secret_cron_token_here&quot;</div>
          </pre>
        </div>
      </section>

      {/* SECTION 1: WAKE-WORD & VOICE BEHAVIOR */}
      <section className="rounded-3xl bg-[#0c111e] border border-slate-800/90 p-6 space-y-4 shadow-xl">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <Mic className="w-4 h-4 text-cyan-400" />
          Wake-Word & Voice Simulation Preferences
        </h3>

        <div className="flex items-center justify-between py-2.5 border-b border-slate-800/80">
          <div>
            <p className="text-sm font-semibold text-slate-200">Enable Continuous Wake-Word Detection</p>
            <p className="text-xs text-slate-400">
              Listen for triggers like &ldquo;Hey Maya&rdquo;, &ldquo;Hey Mom&rdquo;, or &ldquo;Hey Brother&rdquo;.
            </p>
          </div>
          <input
            type="checkbox"
            checked={settings.wakeWordEnabled}
            onChange={(e) => updateSettings({ wakeWordEnabled: e.target.checked })}
            className="w-4 h-4 accent-indigo-500 rounded"
          />
        </div>

        <div className="flex items-center justify-between py-2.5 border-b border-slate-800/80">
          <div>
            <p className="text-sm font-semibold text-slate-200">Wake-Word Matching Sensitivity</p>
            <p className="text-xs text-slate-400">
              Tolerance for matching phonetic speech phrases.
            </p>
          </div>
          <select
            value={settings.wakeWordSensitivity}
            onChange={(e) =>
              updateSettings({
                wakeWordSensitivity: e.target.value as "low" | "medium" | "high",
              })
            }
            className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
          >
            <option value="low">Low (Forgiving match)</option>
            <option value="medium">Medium (Standard)</option>
            <option value="high">High (Exact phrasing)</option>
          </select>
        </div>

        <div className="flex items-center justify-between py-2.5">
          <div>
            <p className="text-sm font-semibold text-slate-200">
              Auto-Speak Persona Replies (Voice Audio Output)
            </p>
            <p className="text-xs text-slate-400">
              Speaks out companion responses via server neural TTS or client Web Speech Synthesis.
            </p>
          </div>
          <input
            type="checkbox"
            checked={settings.autoSpeakReplies}
            onChange={(e) => {
              if (!e.target.checked) stopAudioSpeaking();
              updateSettings({ autoSpeakReplies: e.target.checked });
            }}
            className="w-4 h-4 accent-indigo-500 rounded"
          />
        </div>
      </section>

      {/* SECTION 2: ANIMATION & VISUAL LABELS */}
      <section className="rounded-3xl bg-[#0c111e] border border-slate-800/90 p-6 space-y-4 shadow-xl">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-indigo-400" />
          Animation & Stage Visual Feedback
        </h3>

        <div className="flex items-center justify-between py-2.5 border-b border-slate-800/80">
          <div>
            <p className="text-sm font-semibold text-slate-200">
              Show State & Action Debug Banners
            </p>
            <p className="text-xs text-slate-400">
              Displays badges for sleeping, waking, standing, listening, and speaking states.
            </p>
          </div>
          <input
            type="checkbox"
            checked={settings.showStateDebugBanners}
            onChange={(e) => updateSettings({ showStateDebugBanners: e.target.checked })}
            className="w-4 h-4 accent-indigo-500 rounded"
          />
        </div>

        <div className="flex items-center justify-between py-2.5">
          <div>
            <p className="text-sm font-semibold text-slate-200">Animation Speed</p>
            <p className="text-xs text-slate-400">
              Speed of standing, breathing, and float transitions.
            </p>
          </div>
          <select
            value={settings.animationSpeed}
            onChange={(e) =>
              updateSettings({
                animationSpeed: e.target.value as "slow" | "normal" | "energetic",
              })
            }
            className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
          >
            <option value="slow">Relaxed / Slow</option>
            <option value="normal">Standard / Fluid</option>
            <option value="energetic">Brisk / Energetic</option>
          </select>
        </div>
      </section>

      {/* SECTION 3: DEMO DATA MANAGEMENT */}
      <section className="rounded-3xl bg-[#0c111e] border border-slate-800/90 p-6 space-y-4 shadow-xl">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <RotateCcw className="w-4 h-4 text-amber-400" />
          Local Storage & Demo State
        </h3>
        <p className="text-xs text-slate-400">
          Your changes (new personas, messages, reminders, memories) are persisted in your browser&apos;s localStorage so page reloads never lose your test data.
        </p>

        <div className="pt-2">
          <button
            onClick={handleReset}
            className="px-4 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-center gap-2 transition"
          >
            {resetDone ? (
              <>
                <Check className="w-4 h-4 text-emerald-400" />
                <span>Demo Data Restored!</span>
              </>
            ) : (
              <>
                <RotateCcw className="w-4 h-4" />
                <span>Reset Demo Data to Initial Seeds (Maya, Mom, Brother)</span>
              </>
            )}
          </button>
        </div>
      </section>

      {/* SECTION 4: ARCHITECTURAL ROADMAP FOR UPCOMING STAGES */}
      <section className="rounded-3xl bg-[#0c111e] border border-dashed border-slate-700 p-6 space-y-4">
        <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
          <Cpu className="w-4 h-4 text-emerald-400" />
          Project Architecture & Next Stages Roadmap
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          {/* Stage 4 */}
          <div className="p-4 rounded-2xl bg-slate-900/90 border border-emerald-500/30 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-white flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5 text-emerald-400" />
                Stage 4: PostgreSQL & MySQL
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] bg-emerald-500/20 text-emerald-300 font-semibold border border-emerald-500/40">
                Completed
              </span>
            </div>
            <p className="text-slate-400">
              Universal connection pool, auto-schema migration, auto-seeding, and live synchronization across personas, messages, memories, and reminders.
            </p>
          </div>

          {/* Stage 5 */}
          <div className="p-4 rounded-2xl bg-slate-900/90 border border-amber-500/30 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-white flex items-center gap-1.5">
                <Bell className="w-3.5 h-3.5 text-amber-400" />
                Stage 5: Proactive Scheduler
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] bg-amber-500/20 text-amber-300 font-semibold border border-amber-500/40">
                Completed
              </span>
            </div>
            <p className="text-slate-400">
              Autonomous reminder calls, Web Audio ringtones, duplicate prevention, spontaneous care check-ins, and Web Notification alerts.
            </p>
          </div>

          {/* Stage 6 */}
          <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-white flex items-center gap-1.5">
                <Smartphone className="w-3.5 h-3.5 text-indigo-400" />
                Stage 6: Android Studio App
              </span>
              <span className="px-2 py-0.5 rounded text-[10px] bg-slate-800 text-slate-400 font-semibold">
                Planned
              </span>
            </div>
            <p className="text-slate-400">
              Packaging the mobile-optimized Next.js web app into native Android APK/AAB via Capacitor with background foreground service for wake-words.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
