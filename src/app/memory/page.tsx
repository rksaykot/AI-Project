"use client";

import React, { useState } from "react";
import {
  Brain,
  Check,
  Database,
  Pin,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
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
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [factText, setFactText] = useState("");
  const [category, setCategory] = useState<MemoryItem["category"]>("Health");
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
    setIsAddModalOpen(false);
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto pb-28 md:pb-12">
      {/* 1. Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center gap-2">
              <Brain className="w-6 h-6 text-indigo-400" />
              <span>Long-Term Memory</span>
            </h1>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-medium border ${
                dbStatus.connected
                  ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-300"
                  : "bg-indigo-500/15 border-indigo-500/30 text-indigo-300"
              }`}
            >
              <Database className="w-2.5 h-2.5" />
              <span>{dbStatus.connected ? "Cloud Synced" : "Device Memory"}</span>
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
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Learned preferences and health habits that shape how each persona cares for you.
          </p>
        </div>

        {/* '+ Add Fact' Button */}
        <button
          onClick={() => setIsAddModalOpen(true)}
          className="self-start sm:self-auto px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white font-semibold text-xs flex items-center gap-1.5 shadow-lg shadow-indigo-600/30 transition transform active:scale-95 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Fact</span>
        </button>
      </div>

      {/* 2. Persona Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-1">
        {personas.map((p) => {
          const isActive = selectedPersonaId === p.id;
          return (
            <button
              key={p.id}
              onClick={() => setSelectedPersonaId(p.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition shrink-0 ${
                isActive
                  ? "bg-indigo-600 border-indigo-500 text-white shadow-md shadow-indigo-600/25"
                  : "bg-[#0c101e] border-white/[0.08] text-slate-400 hover:text-white"
              }`}
            >
              <span>{p.name}</span>
              <span className="opacity-75 text-[10px] ml-1">({p.relationship})</span>
            </button>
          );
        })}
      </div>

      {/* 3. Memory Items Feed */}
      <div className="space-y-3">
        {personaMemories.length === 0 ? (
          <div className="p-8 text-center rounded-2xl bg-[#0c101e]/80 border border-white/[0.08] space-y-3">
            <Brain className="w-10 h-10 text-slate-600 mx-auto" />
            <p className="text-sm font-semibold text-slate-300">
              No memories stored for {selectedPersona?.name} yet
            </p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Talk with them in Live Chat (they auto-learn from conversations) or add important health routines manually.
            </p>
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/30 text-indigo-300 text-xs font-semibold inline-flex items-center gap-1.5 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add First Memory Fact</span>
            </button>
          </div>
        ) : (
          personaMemories.map((mem) => (
            <div
              key={mem.id}
              className={`rounded-2xl p-4 border transition backdrop-blur-xl shadow-xl flex flex-col sm:flex-row sm:items-start justify-between gap-3 ${
                mem.pinned
                  ? "bg-indigo-950/20 border-indigo-500/40"
                  : "bg-[#0c101e]/90 border-white/[0.08]"
              }`}
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-500/10 border border-indigo-500/25 text-indigo-300">
                    {mem.category}
                  </span>
                  <span className="text-[11px] text-slate-500">{mem.createdAt}</span>
                  {mem.pinned && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 font-semibold flex items-center gap-1">
                      <Pin className="w-2.5 h-2.5" /> Pinned
                    </span>
                  )}
                </div>

                <p className="text-sm font-semibold text-white leading-relaxed">
                  {mem.fact}
                </p>

                <p className="text-xs text-slate-400">
                  <span className="text-slate-500">How it influences care: </span>
                  {mem.impact}
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 self-end sm:self-start shrink-0 pt-1">
                <button
                  onClick={() => togglePinMemory(mem.id)}
                  className={`p-1.5 rounded-lg border text-xs transition ${
                    mem.pinned
                      ? "bg-amber-500/20 border-amber-500/40 text-amber-300"
                      : "bg-slate-900 border-white/10 text-slate-400 hover:text-white"
                  }`}
                  title={mem.pinned ? "Unpin memory" : "Pin memory to prioritize in prompts"}
                >
                  <Pin className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => deleteMemory(mem.id)}
                  className="p-1.5 rounded-lg border border-transparent text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition"
                  title="Delete memory"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* 4. MODAL DIALOG: ADD MEMORY */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg rounded-3xl bg-[#080c18] border border-white/15 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <Brain className="w-5 h-5 text-indigo-400" />
                <h3 className="font-bold text-base text-white">
                  Add Memory for {selectedPersona?.name}
                </h3>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/5 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAdd} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-slate-300">Fact or Habit *</label>
                <textarea
                  rows={2}
                  required
                  value={factText}
                  onChange={(e) => setFactText(e.target.value)}
                  placeholder="e.g. Needs to take Vitamin D after lunch with warm water"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-300">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as MemoryItem["category"])}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="Health">Health & Medicine</option>
                    <option value="Preference">Preference</option>
                    <option value="Routine">Daily Routine</option>
                    <option value="Milestone">Milestone</option>
                    <option value="Habit">Personal Habit</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-300">Care Impact</label>
                  <input
                    type="text"
                    value={impact}
                    onChange={(e) => setImpact(e.target.value)}
                    placeholder="e.g. Prompts hydration check-in"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white font-semibold shadow-lg shadow-indigo-600/30 transition transform active:scale-95"
                >
                  Save Fact
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
