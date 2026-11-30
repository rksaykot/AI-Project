"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  Bot,
  Check,
  CheckCircle2,
  Circle,
  Edit2,
  MessageSquare,
  MessageSquareHeart,
  Phone,
  PhoneIncoming,
  PlusCircle,
  Sparkles,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import { useCompanion } from "@/context/CompanionContext";
import { AVATAR_STYLES } from "@/data/mockCompanions";

export default function DashboardHome() {
  const router = useRouter();
  const {
    personas,
    reminders,
    interactions,
    wakeUpPersona,
    triggerIncomingCall,
    triggerProactiveMessage,
    toggleReminderCompleted,
    triggerReminderImmediately,
    markInteractionRead,
    deletePersona,
  } = useCompanion();

  const [interactionFilter, setInteractionFilter] = useState<"all" | "call" | "proactive_message">("all");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filteredInteractions = interactions.filter((item) =>
    interactionFilter === "all" ? true : item.type === interactionFilter
  );

  const handleWakeAndTalk = (personaId: string) => {
    wakeUpPersona(personaId);
    router.push(`/companion/${personaId}`);
  };

  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-28 md:pb-12">
      {/* Hero Welcome Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-950/80 via-[#0d1428] to-[#1a102a] border border-indigo-500/30 p-6 md:p-8 shadow-2xl">
        <div className="relative z-10 max-w-2xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-semibold border border-indigo-500/30">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            <span>My Personal AI · Live Companion & Secretary</span>
          </div>
          <h2 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
            Your human-like personal companion & secretary.
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Wake them up by name (e.g., &ldquo;Hey Maya&rdquo;, &ldquo;Hey Mom&rdquo;, &ldquo;Hey Brother&rdquo;),
            watch them transition from resting to standing active, talk via voice or text, and receive proactive reminders.
          </p>

          <div className="flex flex-row items-center gap-2 sm:gap-3 pt-2 w-full">
            <button
              onClick={() => handleWakeAndTalk(personas[0]?.id ?? "maya")}
              className="flex-1 py-2.5 px-3 sm:px-5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs flex items-center justify-center gap-1.5 sm:gap-2 shadow-lg shadow-indigo-600/30 transition transform active:scale-95 whitespace-nowrap"
            >
              <Zap className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="truncate">Wake Companion</span>
            </button>
            <Link
              href="/personas/new"
              className="flex-1 py-2.5 px-3 sm:px-4 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-slate-200 border border-slate-700 font-medium text-xs flex items-center justify-center gap-1.5 sm:gap-2 transition whitespace-nowrap"
            >
              <PlusCircle className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
              <span className="truncate">New Persona</span>
            </Link>
          </div>
        </div>

        {/* Ambient Decorative Gradient Sphere */}
        <div className="pointer-events-none absolute -right-16 -top-16 w-80 h-80 rounded-full bg-gradient-to-br from-indigo-500/20 via-fuchsia-500/20 to-transparent blur-3xl" />
      </section>

      {/* SECTION 1: PERSONA CARDS GRID */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Bot className="w-5 h-5 text-indigo-400" />
              Your Active Companions
            </h3>
            <p className="text-xs text-slate-400">
              Each persona has an isolated voice style, wake phrase, and behavior model.
            </p>
          </div>

          <Link
            href="/personas/new"
            className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 flex items-center gap-1 transition"
          >
            <span>+ Add Persona</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {personas.map((persona) => {
            const avatarStyle =
              AVATAR_STYLES.find((a) => a.id === persona.avatarPreset) ??
              AVATAR_STYLES[0];

            return (
              <div
                key={persona.id}
                className="group relative rounded-3xl bg-[#0a0d18]/90 border border-white/10 hover:border-indigo-500/50 p-5 shadow-xl backdrop-blur-xl transition-all duration-300 flex flex-col justify-between space-y-4"
              >
                {/* Delete confirm overlay */}
                {confirmDeleteId === persona.id && (
                  <div className="absolute inset-0 z-20 rounded-3xl bg-[#0a0d18]/96 backdrop-blur-sm flex flex-col items-center justify-center gap-4 p-5 border border-rose-500/40">
                    <Trash2 className="w-8 h-8 text-rose-400" />
                    <div className="text-center space-y-1">
                      <p className="text-sm font-bold text-white">Delete {persona.name}?</p>
                      <p className="text-xs text-slate-400">This cannot be undone. All their chat history will be removed.</p>
                    </div>
                    <div className="flex gap-3 w-full">
                      <button
                        onClick={() => setConfirmDeleteId(null)}
                        className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 text-xs font-semibold transition flex items-center justify-center gap-1"
                      >
                        <X className="w-3.5 h-3.5" /> Cancel
                      </button>
                      <button
                        onClick={() => {
                          deletePersona(persona.id);
                          setConfirmDeleteId(null);
                        }}
                        className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition flex items-center justify-center gap-1 shadow-md shadow-rose-600/30"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete
                      </button>
                    </div>
                  </div>
                )}

                {/* Top right action buttons (delete + edit) */}
                <div className="absolute top-3 right-3 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                  <Link
                    href={`/personas/${persona.id}/edit`}
                    className="p-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 border border-slate-700/80 text-slate-400 hover:text-indigo-300 transition"
                    title="Edit persona"
                  >
                    <Edit2 className="w-3 h-3" />
                  </Link>
                  <button
                    onClick={() => setConfirmDeleteId(persona.id)}
                    className="p-1.5 rounded-lg bg-slate-800/90 hover:bg-rose-500/20 border border-slate-700/80 hover:border-rose-500/40 text-slate-400 hover:text-rose-400 transition"
                    title="Delete persona"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
                {/* Header row: Avatar + Name + Relationship */}
                <div className="flex items-start gap-3.5">
                  <div
                    className={`relative w-14 h-14 rounded-2xl bg-gradient-to-tr ${avatarStyle.gradient} p-0.5 ring-2 ${avatarStyle.ringColor} shadow-lg shrink-0`}
                  >
                    <div className="w-full h-full rounded-2xl bg-[#0a0d18] flex items-center justify-center text-lg font-bold text-white">
                      {persona.name.slice(0, 1)}
                    </div>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h4 className="font-bold text-base text-white truncate">
                        {persona.name}
                      </h4>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                        {persona.relationship}
                      </span>
                    </div>

                    {/* Wake phrase badge */}
                    <p className="text-xs font-mono text-amber-300 mt-1">
                      &ldquo;{persona.wakePhrase}&rdquo;
                    </p>
                  </div>
                </div>

                {/* Persona Bio / Description */}
                <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                  {persona.bio}
                </p>

                {/* Traits chips */}
                <div className="flex flex-wrap gap-1.5">
                  {persona.personalityTraits.slice(0, 3).map((trait) => (
                    <span
                      key={trait}
                      className="px-2 py-0.5 rounded-md bg-slate-900/90 text-[10px] text-slate-300 border border-slate-800"
                    >
                      {trait}
                    </span>
                  ))}
                  {persona.personalityTraits.length > 3 && (
                    <span className="px-1.5 py-0.5 rounded-md bg-slate-900 text-[10px] text-slate-500">
                      +{persona.personalityTraits.length - 3}
                    </span>
                  )}
                </div>

                {/* Quick Action Buttons */}
                <div className="pt-2 border-t border-white/10 space-y-2">
                  <button
                    onClick={() => handleWakeAndTalk(persona.id)}
                    className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white font-semibold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-indigo-600/20 transition transform active:scale-95"
                  >
                    <Zap className="w-3.5 h-3.5 text-amber-300" />
                    <span>Wake & Talk</span>
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() =>
                        triggerIncomingCall(
                          persona.id,
                          `Quick check-in from ${persona.name}`
                        )
                      }
                      className="py-1.5 px-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-[11px] font-medium flex items-center justify-center gap-1 transition"
                    >
                      <PhoneIncoming className="w-3 h-3" />
                      <span>Test Call</span>
                    </button>

                    <button
                      onClick={() =>
                        triggerProactiveMessage(
                          persona.id,
                          persona.relationship === "Mother"
                            ? "Shona, oshudh kheyecho? Take some rest."
                            : persona.relationship === "Brother"
                            ? "Yo Bhai! Did you finish today's sprint?"
                            : "Hey! Just wanted to make sure you're hydrated and taking breaks."
                        )
                      }
                      className="py-1.5 px-2.5 rounded-xl bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/30 text-indigo-300 text-[11px] font-medium flex items-center justify-center gap-1 transition"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>Proactive Msg</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 2: TODAY'S REMINDERS & RECENT ACTIVITY (2 COLS) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Upcoming Reminders (7 cols) */}
        <div className="lg:col-span-7 rounded-3xl bg-[#0a0d18]/90 border border-white/10 p-6 space-y-4 shadow-xl backdrop-blur-xl">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Bell className="w-4 h-4 text-amber-400" />
              Today&apos;s Proactive Reminders
            </h3>
            <Link
              href="/reminders"
              className="text-xs text-indigo-400 hover:text-indigo-300"
            >
              View All ({reminders.length})
            </Link>
          </div>

          <div className="space-y-3">
            {reminders.slice(0, 3).map((rem) => {
              const persona = personas.find((p) => p.id === rem.personaId);
              return (
                <div
                  key={rem.id}
                  className="rounded-2xl bg-slate-900/80 border border-slate-800 p-3.5 flex items-center justify-between gap-3 hover:border-slate-700 transition"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      onClick={() => toggleReminderCompleted(rem.id)}
                      className="mt-0.5 text-slate-500 hover:text-emerald-400 transition"
                    >
                      {rem.completedToday ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                      ) : (
                        <Circle className="w-5 h-5" />
                      )}
                    </button>

                    <div className="min-w-0">
                      <p
                        className={`text-sm font-semibold truncate ${
                          rem.completedToday
                            ? "line-through text-slate-500"
                            : "text-white"
                        }`}
                      >
                        {rem.title}
                      </p>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {rem.time} · {rem.repeat} · {rem.category} · Assigned to:{" "}
                        <span className="text-indigo-300 font-medium">
                          {persona?.name ?? "Companion"}
                        </span>
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => triggerReminderImmediately(rem.id)}
                    className="shrink-0 px-2.5 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-xs font-medium flex items-center gap-1 transition"
                    title="Simulate Reminder Trigger Now"
                  >
                    <Zap className="w-3 h-3" />
                    <span className="hidden sm:inline">Trigger Now</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent Interaction Logs (5 cols) */}
        <div className="lg:col-span-5 rounded-3xl bg-[#0a0d18]/90 border border-white/10 p-5 sm:p-6 space-y-4 shadow-xl backdrop-blur-xl flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Phone className="w-4 h-4 text-emerald-400" />
                <span>Call & Message Activity</span>
              </h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                {interactions.length} Total
              </span>
            </div>

            {/* Filter Pills */}
            <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-900/90 border border-white/5 text-[11px]">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "call", label: "Calls" },
                  { id: "proactive_message", label: "Messages" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setInteractionFilter(tab.id)}
                  className={`flex-1 py-1 rounded-lg font-medium transition ${
                    interactionFilter === tab.id
                      ? "bg-indigo-600 text-white shadow-sm"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Activity Items List */}
            <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
              {filteredInteractions.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-500">
                  No interaction history recorded yet.
                </div>
              ) : (
                filteredInteractions.slice(0, 6).map((item) => {
                  const persona = personas.find((p) => p.id === item.personaId);
                  const isCall = item.type === "call";
                  const isUnread = item.status === "unread" || item.status === "missed";

                  return (
                    <div
                      key={item.id}
                      className="rounded-2xl bg-slate-900/80 border border-slate-800 p-3 space-y-2 hover:border-slate-700 transition"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <div
                            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                              isCall
                                ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/25"
                                : "bg-indigo-500/15 text-indigo-300 border border-indigo-500/25"
                            }`}
                          >
                            {isCall ? (
                              <PhoneIncoming className="w-3.5 h-3.5" />
                            ) : (
                              <MessageSquare className="w-3.5 h-3.5" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <span className="text-xs font-semibold text-white truncate block">
                              {persona?.name ?? "Companion"}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {persona?.relationship ?? "AI"}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <span
                            className={`text-[9px] px-2 py-0.5 rounded-full font-mono font-bold uppercase tracking-wider ${
                              isUnread
                                ? "bg-rose-500/20 text-rose-300 border border-rose-500/30"
                                : item.status === "answered"
                                ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/25"
                                : "bg-slate-800 text-slate-400"
                            }`}
                          >
                            {item.status}
                          </span>
                        </div>
                      </div>

                      <p className="text-xs text-slate-300 leading-snug line-clamp-2">
                        {item.summary}
                      </p>

                      <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-800/80">
                        <span>{item.timestamp}</span>

                        <div className="flex items-center gap-2">
                          {isUnread && (
                            <button
                              onClick={() => markInteractionRead(item.id)}
                              className="text-slate-400 hover:text-white flex items-center gap-1 transition"
                            >
                              <Check className="w-3 h-3" />
                              <span>Read</span>
                            </button>
                          )}
                          <Link
                            href={`/companion/${item.personaId}`}
                            className="text-indigo-400 hover:text-indigo-300 font-medium transition"
                          >
                            Live Chat →
                          </Link>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
