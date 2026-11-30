"use client";

import React, { useState } from "react";
import { Brain, Database, Pin, Plus, RefreshCw, Sparkles, Trash2 } from "lucide-react";
import { useCompanion } from "@/context/CompanionContext";
import { MemoryItem } from "@/types/companion";

export default function MemoryPage() {
  const {
    personas,
    memories,
    addMemory,
    togglePinMemory,
    deleteMemory,
    clearPersonaMemories,
    dbStatus,
    isDbLoading,
    refreshFromDb,
  } = useCompanion();

  const [selectedPersonaId, setSelectedPersonaId] = useState<string>(
    personas[0]?.id ?? "maya"
  );
  const [factText, setFactText] = useState("");
  const [category, setCategory] =
    useState<MemoryItem["category"]>("Health");
  const [impact, setImpact] = useState("Influences daily care check-ins and prompts");

  const personaMemories = memories.filter(
    (m) => m.personaId === selectedPersonaId
  );

  const selectedPersona = personas.find((p) => p.id === selectedPersonaId);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!factText.trim()) return;
    addMemory({
      personaId: selectedPersonaId,
      fact: factText.trim(),
      category,
      pinned: false,
      impact: impact.trim() || "Influences conversational context",
    });
    setFactText("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Brain className="w-5 h-5 text-indigo-400" />
              Long-Term Memory & Context
            </h2>
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-medium border ${
                dbStatus.connected
                  ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
                  : "bg-slate-800 border-slate-700 text-slate-400"
              }`}
              title={dbStatus.message}
            >
              <Database className="w-2.5 h-2.5" />
              {dbStatus.connected ? `DB: ${dbStatus.dialect}` : "DB: Local/Fallback"}
            </span>
            <button
              onClick={() => refreshFromDb()}
              disabled={isDbLoading}
              title="Reload memory items from database"
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isDbLoading ? "animate-spin text-indigo-400" : ""}`} />
            </button>
          </div>
          <p className="text-xs text-slate-400">
            Inspect, pin, and add remembered facts that guide how each persona treats and reminds you
          </p>
        </div>

        {/* Persona Filter Pills */}
        <div className="flex flex-wrap gap-2">
          {personas.map((p) => (
            <button
              key={p.id}
              onClick={() => setSelectedPersonaId(p.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition ${
                selectedPersonaId === p.id
                  ? "bg-indigo-600 border-indigo-500 text-white shadow-md shadow-indigo-600/20"
                  : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
              }`}
            >
              {p.name} ({p.relationship})
            </button>
          ))}
        </div>
      </div>

      {/* Add Memory Form */}
      <form
        onSubmit={handleAdd}
        className="rounded-3xl bg-[#0c111e] border border-slate-800/90 p-5 space-y-3 shadow-xl"
      >
        <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
          Add Memory for {selectedPersona?.name}
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <input
            type="text"
            required
            value={factText}
            onChange={(e) => setFactText(e.target.value)}
            placeholder="Fact or habit (e.g., Needs warm water with medicine, trains 5K Saturdays)"
            className="md:col-span-6 px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500"
          />

          <input
            type="text"
            value={impact}
            onChange={(e) => setImpact(e.target.value)}
            placeholder="Impact (e.g., Prompts medicine reminder)"
            className="md:col-span-3 px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500"
          />

          <select
            value={category}
            onChange={(e) =>
              setCategory(e.target.value as MemoryItem["category"])
            }
            className="md:col-span-2 px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white"
          >
            <option value="Health">Health</option>
            <option value="Preference">Preference</option>
            <option value="Routine">Routine</option>
            <option value="Milestone">Milestone</option>
            <option value="Habit">Habit</option>
          </select>

          <button
            type="submit"
            className="md:col-span-1 py-2.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center justify-center gap-1 transition shadow-lg shadow-indigo-600/20"
          >
            <Plus className="w-4 h-4" />
            Save
          </button>
        </div>
      </form>

      {/* Memory List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs text-slate-400 flex items-center gap-1.5">
            <Brain className="w-4 h-4 text-indigo-400" />
            {personaMemories.length} stored memories for {selectedPersona?.name}
          </span>
          {personaMemories.length > 0 && (
            <button
              onClick={() => clearPersonaMemories(selectedPersonaId)}
              className="text-xs text-rose-400 hover:text-rose-300"
            >
              Clear all for this persona
            </button>
          )}
        </div>

        {personaMemories.length === 0 ? (
          <div className="rounded-2xl bg-[#0c111e] border border-slate-800 p-8 text-center text-sm text-slate-400">
            No memories stored for {selectedPersona?.name} yet. Talk with them in the Live Stage or add one above!
          </div>
        ) : (
          personaMemories.map((mem) => (
            <div
              key={mem.id}
              className="rounded-2xl bg-[#0c111e] border border-slate-800/90 p-4 flex items-start justify-between gap-4 shadow-md"
            >
              <div className="space-y-1.5 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded-md bg-indigo-500/15 border border-indigo-500/30 text-[11px] font-semibold text-indigo-300">
                    {mem.category}
                  </span>
                  {mem.pinned && (
                    <span className="px-2 py-0.5 rounded-md bg-amber-500/15 border border-amber-500/30 text-[11px] font-semibold text-amber-300 flex items-center gap-1">
                      <Pin className="w-3 h-3" />
                      Pinned Memory
                    </span>
                  )}
                  <span className="text-[11px] text-slate-500">
                    {mem.createdAt}
                  </span>
                </div>

                <p className="text-sm font-medium text-slate-100">{mem.fact}</p>

                {mem.impact && (
                  <p className="text-xs text-emerald-400/90 flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-emerald-400 shrink-0" />
                    <span>Behavior impact: {mem.impact}</span>
                  </p>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  onClick={() => togglePinMemory(mem.id)}
                  className={`p-2 rounded-xl border transition ${
                    mem.pinned
                      ? "bg-amber-500/15 border-amber-500/30 text-amber-300"
                      : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
                  }`}
                  title="Pin memory"
                >
                  <Pin className="w-4 h-4" />
                </button>
                <button
                  onClick={() => deleteMemory(mem.id)}
                  className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-rose-300 transition"
                  title="Delete memory"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
