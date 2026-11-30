"use client";

import React, { useState } from "react";
import {
  Bell,
  BellRing,
  CheckCircle2,
  Circle,
  MessageSquare,
  Phone,
  Plus,
  Radio,
  Sparkles,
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
    triggerSpontaneousCheckIn,
    updatePersona,
    settings,
    updateSettings,
  } = useCompanion();

  const [title, setTitle] = useState("");
  const [personaId, setPersonaId] = useState(personas[0]?.id ?? "maya");
  const [category, setCategory] = useState<Reminder["category"]>("Routine");
  const [time, setTime] = useState("03:00 PM");
  const [repeat, setRepeat] = useState<Reminder["repeat"]>("Daily");
  const [channel, setChannel] = useState<"call" | "message">("call");
  const [note, setNote] = useState("");
  const [requestingNotif, setRequestingNotif] = useState(false);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addReminder({
      personaId,
      title: title.trim(),
      category,
      time,
      repeat,
      channel,
      enabled: true,
      note: note.trim() || undefined,
    });
    setTitle("");
    setNote("");
  };

  const handleToggleBrowserAlerts = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      alert("Web Notifications are not supported in this browser.");
      return;
    }

    setRequestingNotif(true);
    try {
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
    } finally {
      setRequestingNotif(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <BellRing className="w-5 h-5 text-amber-400" />
            Reminders & Proactive Rules
          </h2>
          <p className="text-xs text-slate-400">
            Autonomous reminder calls, scheduled care alerts, and spontaneous check-ins
          </p>
        </div>

        <button
          onClick={handleToggleBrowserAlerts}
          disabled={requestingNotif}
          className={`px-3.5 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-2 transition ${
            settings.browserAlertsEnabled
              ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300"
              : "bg-slate-900 border-slate-700 text-slate-400 hover:text-white"
          }`}
          title="Enable or disable background browser push/desktop alerts"
        >
          <Radio className={`w-3.5 h-3.5 ${settings.browserAlertsEnabled ? "text-emerald-400 animate-pulse" : "text-slate-500"}`} />
          <span>
            {settings.browserAlertsEnabled
              ? "Browser Alerts: Active"
              : "Enable Browser Alerts"}
          </span>
        </button>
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

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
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

          <select
            value={channel}
            onChange={(e) => setChannel(e.target.value as "call" | "message")}
            className="px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500"
          >
            <option value="call">Delivery: Incoming Call</option>
            <option value="message">Delivery: Proactive Message</option>
          </select>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <select
            value={repeat}
            onChange={(e) => setRepeat(e.target.value as Reminder["repeat"])}
            className="px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500"
          >
            <option value="Once">Repeat: Once</option>
            <option value="Daily">Repeat: Daily</option>
            <option value="Weekdays">Repeat: Weekdays (Mon-Fri)</option>
            <option value="Weekly">Repeat: Weekly</option>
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
          const isCall = rem.channel !== "message";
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
                  <div className="flex items-center gap-2">
                    <p
                      className={`font-semibold text-sm ${
                        rem.completedToday
                          ? "line-through text-slate-500"
                          : "text-white"
                      }`}
                    >
                      {rem.title}
                    </p>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                        isCall
                          ? "bg-amber-500/10 border-amber-500/30 text-amber-300"
                          : "bg-indigo-500/10 border-indigo-500/30 text-indigo-300"
                      }`}
                    >
                      {isCall ? (
                        <>
                          <Phone className="w-2.5 h-2.5" /> Call
                        </>
                      ) : (
                        <>
                          <MessageSquare className="w-2.5 h-2.5" /> Message
                        </>
                      )}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {rem.time} · {rem.repeat} · {rem.category} · Assigned to:{" "}
                    <span className="text-indigo-300 font-medium">{owner?.name ?? "Any"}</span>
                    {rem.lastTriggeredAt && (
                      <span className="text-slate-500 ml-2">
                        · Last fired: {new Date(rem.lastTriggeredAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    )}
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
                  title="Simulate Reminder Trigger Now (Launches Call or Message with Ringtone)"
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>Simulate Trigger Now</span>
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
        <h3 className="text-sm font-semibold text-white flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-indigo-400" />
          Proactive Check-In Frequency & Instant Testing
        </h3>
        <p className="text-xs text-slate-400">
          Controls how often each persona initiates spontaneous care calls or hydration/study check-ins when you haven&apos;t talked today.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {personas.map((p) => (
            <div
              key={p.id}
              className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold text-white">{p.name}</p>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 font-semibold border border-indigo-500/30">
                    {p.relationship}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-1 line-clamp-1">{p.speakingStyle}</p>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-800/80">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-400">Frequency:</span>
                  <select
                    value={p.proactiveFrequency}
                    onChange={(e) =>
                      updatePersona(p.id, {
                        proactiveFrequency: e.target.value as ProactiveFrequency,
                      })
                    }
                    className="px-2.5 py-1 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white"
                  >
                    <option value="off">Off (Silent)</option>
                    <option value="low">Low (1-2x / day)</option>
                    <option value="balanced">Balanced (Routine)</option>
                    <option value="frequent">Frequent (High attention)</option>
                  </select>
                </div>

                <button
                  onClick={() => triggerSpontaneousCheckIn(p.id)}
                  className="w-full py-1.5 px-3 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-indigo-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                  title="Simulate spontaneous unprompted check-in right now"
                >
                  <Zap className="w-3.5 h-3.5 text-amber-400" />
                  <span>Simulate {p.name} Check-In</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
