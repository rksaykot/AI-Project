"use client";

import React, { useState } from "react";
import {
  Bell,
  CheckCircle2,
  Circle,
  Plus,
  Trash2,
  Zap,
} from "lucide-react";
import { useCompanion } from "@/context/CompanionContext";
import { ProactiveFrequency, Reminder } from "@/types/companion";

export default function RemindersPage() {
  const {
    personas,
    reminders,
    addReminder,
    toggleReminderEnabled,
    toggleReminderCompleted,
    deleteReminder,
    triggerReminderImmediately,
    updatePersona,
  } = useCompanion();

  const [title, setTitle] = useState("");
  const [personaId, setPersonaId] = useState(personas[0]?.id ?? "maya");
  const [category, setCategory] = useState<Reminder["category"]>("Routine");
  const [time, setTime] = useState("03:00 PM");
  const [repeat, setRepeat] = useState<Reminder["repeat"]>("Daily");
  const [note, setNote] = useState("");

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addReminder({
      personaId,
      title: title.trim(),
      category,
      time,
      repeat,
      enabled: true,
      note: note.trim() || undefined,
    });
    setTitle("");
    setNote("");
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-white">
          Reminders & Proactive Rules
        </h2>
        <p className="text-xs text-slate-400">
          Assign reminders to specific personas and click &ldquo;Trigger Now&rdquo; to simulate live persona calls/messages
        </p>
      </div>

      {/* Create Reminder Form */}
      <form
        onSubmit={handleAdd}
        className="rounded-3xl bg-[#0c111e] border border-slate-800/90 p-5 space-y-4 shadow-xl"
      >
        <h3 className="text-sm font-semibold text-white flex items-center gap-2">
          <Bell className="w-4 h-4 text-amber-400" />
          Create New Persona Reminder
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Reminder title (e.g., Afternoon Medicine)"
            className="lg:col-span-2 px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500"
          />

          <select
            value={personaId}
            onChange={(e) => setPersonaId(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500"
          >
            {personas.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.relationship})
              </option>
            ))}
          </select>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as Reminder["category"])}
            className="px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500"
          >
            <option value="Medicine">Medicine</option>
            <option value="Study/Work">Study/Work</option>
            <option value="Routine">Routine</option>
            <option value="Personal">Personal</option>
            <option value="Check-in">Check-in</option>
          </select>

          <input
            type="text"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            placeholder="03:00 PM"
            className="px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500"
          />
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <select
            value={repeat}
            onChange={(e) => setRepeat(e.target.value as Reminder["repeat"])}
            className="px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500"
          >
            <option value="Once">Once</option>
            <option value="Daily">Daily</option>
            <option value="Weekdays">Weekdays</option>
            <option value="Weekly">Weekly</option>
          </select>

          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Optional instruction / spoken reminder note..."
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500"
          />

          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold flex items-center justify-center gap-1.5 transition shadow-lg shadow-indigo-600/20"
          >
            <Plus className="w-4 h-4" />
            Add Reminder
          </button>
        </div>
      </form>

      {/* Reminders List */}
      <div className="space-y-3">
        {reminders.map((rem) => {
          const owner = personas.find((p) => p.id === rem.personaId);
          return (
            <div
              key={rem.id}
              className="rounded-2xl bg-[#0c111e] border border-slate-800/90 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md"
            >
              <div className="flex items-start gap-3">
                <button
                  onClick={() => toggleReminderCompleted(rem.id)}
                  className="mt-0.5 text-slate-500 hover:text-emerald-400 transition"
                  title="Mark completed today"
                >
                  {rem.completedToday ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  ) : (
                    <Circle className="w-5 h-5" />
                  )}
                </button>
                <div>
                  <p
                    className={`font-semibold text-sm ${
                      rem.completedToday
                        ? "line-through text-slate-500"
                        : "text-white"
                    }`}
                  >
                    {rem.title}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {rem.time} · {rem.repeat} · {rem.category} · Assigned to:{" "}
                    <span className="text-indigo-300 font-medium">{owner?.name ?? "Any"}</span>
                  </p>
                  {rem.note && (
                    <p className="text-xs text-slate-400 mt-1 italic">&ldquo;{rem.note}&rdquo;</p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-center">
                {/* Trigger Immediately Button */}
                <button
                  onClick={() => triggerReminderImmediately(rem.id)}
                  className="px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-xs font-semibold flex items-center gap-1 transition"
                  title="Simulate Reminder Trigger Now (Launches Call Overlay)"
                >
                  <Zap className="w-3.5 h-3.5" />
                  Trigger Call
                </button>

                <button
                  onClick={() => toggleReminderEnabled(rem.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition ${
                    rem.enabled
                      ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-300"
                      : "bg-slate-900 border-slate-700 text-slate-400"
                  }`}
                >
                  {rem.enabled ? "Active" : "Paused"}
                </button>

                <button
                  onClick={() => deleteReminder(rem.id)}
                  className="p-2 rounded-xl bg-slate-900 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 border border-slate-800 transition"
                  aria-label="Delete reminder"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Proactive Check-in Frequency per Persona */}
      <section className="rounded-3xl bg-[#0c111e] border border-slate-800/90 p-5 space-y-4 shadow-xl">
        <h3 className="text-sm font-semibold text-white">
          Proactive Check-In Frequency by Persona
        </h3>
        <p className="text-xs text-slate-400">
          Controls how often this persona sends proactive care messages or initiates reminder calls during the day.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {personas.map((p) => (
            <div
              key={p.id}
              className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col justify-between gap-3"
            >
              <div>
                <p className="text-sm font-bold text-white">{p.name}</p>
                <p className="text-xs text-slate-400">{p.relationship}</p>
              </div>
              <select
                value={p.proactiveFrequency}
                onChange={(e) =>
                  updatePersona(p.id, {
                    proactiveFrequency: e.target.value as ProactiveFrequency,
                  })
                }
                className="px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
              >
                <option value="off">Off (Silent)</option>
                <option value="low">Low (1-2x / day)</option>
                <option value="balanced">Balanced (Routine check-ins)</option>
                <option value="frequent">Frequent (High attention)</option>
              </select>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
