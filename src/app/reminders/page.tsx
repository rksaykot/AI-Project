"use client";

import React, { useState } from "react";
import {
  Bell,
  BellRing,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  MessageSquare,
  Phone,
  Pill,
  Plus,
  Radio,
  Sparkles,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import { useCompanion } from "@/context/CompanionContext";
import { Reminder } from "@/types/companion";

export default function RemindersPage() {
  const {
    personas,
    reminders,
    addReminder,
    toggleReminderEnabled,
    toggleReminderCompleted,
    deleteReminder,
    triggerReminderImmediately,
    settings,
    updateSettings,
  } = useCompanion();

  // Modal State for adding new reminder
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [filterTab, setFilterTab] = useState<"all" | "active" | "completed">("all");

  // Form Fields
  const [title, setTitle] = useState("");
  const [personaId, setPersonaId] = useState(personas[0]?.id ?? "maya");
  const [category, setCategory] = useState<Reminder["category"]>("Medicine");
  const [time, setTime] = useState("02:30 PM");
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
    setIsAddModalOpen(false);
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

  // Filtered List
  const filteredReminders = reminders.filter((rem) => {
    if (filterTab === "active") return rem.enabled && !rem.completedToday;
    if (filterTab === "completed") return rem.completedToday;
    return true;
  });

  return (
    <div className="space-y-6 max-w-3xl mx-auto pb-28 md:pb-12">
      {/* 1. Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <BellRing className="w-6 h-6 text-amber-400" />
            <span>Reminders & Daily Alerts</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Personal automated reminder calls, health check-ins, and scheduled care.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {/* Browser Alerts Toggle */}
          <button
            onClick={handleToggleBrowserAlerts}
            disabled={requestingNotif}
            className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition ${
              settings.browserAlertsEnabled
                ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-300"
                : "bg-slate-900 border-white/10 text-slate-400 hover:text-white"
            }`}
            title="Enable or disable background browser push/desktop alerts"
          >
            <Radio className={`w-3.5 h-3.5 ${settings.browserAlertsEnabled ? "text-emerald-400 animate-pulse" : "text-slate-500"}`} />
            <span>{settings.browserAlertsEnabled ? "Alerts On" : "Enable Alerts"}</span>
          </button>

          {/* '+ New Reminder' Modal Opener */}
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow-lg shadow-indigo-600/30 transition transform active:scale-95 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>New Reminder</span>
          </button>
        </div>
      </div>

      {/* 2. Filter Segmented Control */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-[#0c101e] border border-white/[0.08] w-fit text-xs font-semibold">
        {[
          { key: "all", label: `All (${reminders.length})` },
          { key: "active", label: "Active" },
          { key: "completed", label: "Completed" },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilterTab(tab.key as "all" | "active" | "completed")}
            className={`px-3.5 py-1.5 rounded-lg transition ${
              filterTab === tab.key
                ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/20"
                : "text-slate-400 hover:text-white"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 3. Clean Reminders List */}
      <div className="space-y-3">
        {filteredReminders.length === 0 ? (
          <div className="p-8 text-center rounded-2xl bg-[#0c101e]/80 border border-white/[0.08] space-y-3">
            <Bell className="w-10 h-10 text-slate-600 mx-auto" />
            <p className="text-sm font-semibold text-slate-300">No reminders found</p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Schedule medicine alerts, study sessions, or check-in calls with your companion.
            </p>
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/30 text-indigo-300 text-xs font-semibold inline-flex items-center gap-1.5 transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create First Reminder</span>
            </button>
          </div>
        ) : (
          filteredReminders.map((rem) => {
            const owner = personas.find((p) => p.id === rem.personaId);
            const isCall = rem.channel !== "message";

            return (
              <div
                key={rem.id}
                className="group rounded-2xl bg-[#0c101e]/90 border border-white/[0.08] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xl backdrop-blur-xl transition hover:border-indigo-500/30"
              >
                {/* Left: Checkbox & Info */}
                <div className="flex items-start gap-3.5 min-w-0">
                  <button
                    onClick={() => toggleReminderCompleted(rem.id)}
                    className="mt-0.5 text-slate-500 hover:text-emerald-400 transition shrink-0"
                    title={rem.completedToday ? "Mark as pending" : "Mark as completed today"}
                  >
                    {rem.completedToday ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    ) : (
                      <Circle className="w-5 h-5" />
                    )}
                  </button>

                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p
                        className={`font-semibold text-sm truncate ${
                          rem.completedToday ? "line-through text-slate-500" : "text-white"
                        }`}
                      >
                        {rem.title}
                      </p>

                      {/* Delivery Channel Badge */}
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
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

                    <p className="text-xs text-slate-400 flex flex-wrap items-center gap-2">
                      <span className="font-mono text-cyan-300 font-semibold">{rem.time}</span>
                      <span>·</span>
                      <span>{rem.repeat}</span>
                      <span>·</span>
                      <span>{rem.category}</span>
                      {owner && (
                        <>
                          <span>·</span>
                          <span className="text-indigo-300 font-medium">{owner.name} ({owner.relationship})</span>
                        </>
                      )}
                    </p>

                    {rem.note && (
                      <p className="text-xs text-slate-400 italic pt-0.5">
                        &ldquo;{rem.note}&rdquo;
                      </p>
                    )}
                  </div>
                </div>

                {/* Right: Actions */}
                <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                  {/* Simulate Trigger Button */}
                  <button
                    onClick={() => triggerReminderImmediately(rem.id)}
                    className="px-3 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 text-xs font-semibold flex items-center gap-1.5 transition"
                    title="Simulate immediate incoming call or message trigger"
                  >
                    <Zap className="w-3.5 h-3.5 text-amber-400" />
                    <span>Trigger Now</span>
                  </button>

                  {/* Active Toggle */}
                  <button
                    onClick={() => toggleReminderEnabled(rem.id)}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition ${
                      rem.enabled
                        ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                        : "bg-slate-900 border-white/10 text-slate-500"
                    }`}
                  >
                    {rem.enabled ? "Active" : "Paused"}
                  </button>

                  {/* Delete Button */}
                  <button
                    onClick={() => deleteReminder(rem.id)}
                    className="p-1.5 rounded-xl text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition"
                    title="Delete Reminder"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* 4. MODAL DIALOG: CREATE NEW REMINDER */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl animate-in fade-in duration-200">
          <div className="relative w-full max-w-lg rounded-3xl bg-[#080c18] border border-white/15 p-6 shadow-2xl space-y-5">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <Bell className="w-5 h-5 text-amber-400" />
                <h3 className="font-bold text-base text-white">Create New Reminder</h3>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/5 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleAdd} className="space-y-4 text-xs">
              {/* Title */}
              <div className="space-y-1">
                <label className="font-semibold text-slate-300">Reminder Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Afternoon Medicine & Vitamin D"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>

              {/* Persona & Category Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-300">Assign to Companion</label>
                  <select
                    value={personaId}
                    onChange={(e) => setPersonaId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-white focus:outline-none focus:border-indigo-500"
                  >
                    {personas.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.relationship})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-300">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as Reminder["category"])}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="Medicine">Medicine & Health</option>
                    <option value="Study/Work">Study & Work</option>
                    <option value="Routine">Daily Routine</option>
                    <option value="Personal">Personal Care</option>
                    <option value="Check-in">Spontaneous Check-in</option>
                  </select>
                </div>
              </div>

              {/* Time, Repeat & Channel Row */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-300">Time</label>
                  <input
                    type="text"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    placeholder="02:30 PM"
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-white font-mono focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-300">Repeat</label>
                  <select
                    value={repeat}
                    onChange={(e) => setRepeat(e.target.value as Reminder["repeat"])}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="Daily">Daily</option>
                    <option value="Once">Once</option>
                    <option value="Weekdays">Weekdays (Mon-Fri)</option>
                    <option value="Weekly">Weekly</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-300">Delivery Channel</label>
                  <select
                    value={channel}
                    onChange={(e) => setChannel(e.target.value as "call" | "message")}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="call">Incoming Voice Call</option>
                    <option value="message">Proactive Message</option>
                  </select>
                </div>
              </div>

              {/* Spoken Note */}
              <div className="space-y-1">
                <label className="font-semibold text-slate-300">
                  Spoken Reminder Note (What companion will say)
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g. Take with warm water after lunch!"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>

              {/* Submit Buttons */}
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
                  Schedule Reminder
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
