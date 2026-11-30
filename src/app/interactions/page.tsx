"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Check,
  MessageSquare,
  Phone,
  PhoneIncoming,
  Sparkles,
} from "lucide-react";
import { useCompanion } from "@/context/CompanionContext";

export default function InteractionsHubPage() {
  const {
    personas,
    interactions,
    triggerIncomingCall,
    triggerProactiveMessage,
    markInteractionRead,
  } = useCompanion();

  const [selectedPersonaId, setSelectedPersonaId] = useState<string>(
    personas[0]?.id ?? "maya"
  );
  const [filterType, setFilterType] = useState<"all" | "call" | "proactive_message">("all");
  const [customReason, setCustomReason] = useState("Checking in on your afternoon focus");

  const filtered = interactions.filter((item) =>
    filterType === "all" ? true : item.type === filterType
  );

  const selectedPersona =
    personas.find((p) => p.id === selectedPersonaId) ?? personas[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">Calls & Messages Hub</h2>
          <p className="text-xs text-slate-400">
            Review simulated incoming calls, proactive check-ins, and trigger live overlays
          </p>
        </div>
      </div>

      {/* Simulator Control Panel */}
      <section className="rounded-3xl bg-[#0c111e] border border-slate-800/90 p-5 space-y-4 shadow-xl">
        <h3 className="text-sm font-semibold text-white flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-indigo-400" />
          Simulate Incoming Call or Proactive Message
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <select
            value={selectedPersonaId}
            onChange={(e) => setSelectedPersonaId(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500"
          >
            {personas.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.relationship})
              </option>
            ))}
          </select>

          <input
            type="text"
            value={customReason}
            onChange={(e) => setCustomReason(e.target.value)}
            placeholder="Reason / message topic..."
            className="px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-indigo-500"
          />

          <div className="flex gap-2">
            <button
              onClick={() => triggerIncomingCall(selectedPersonaId, customReason)}
              className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
            >
              <PhoneIncoming className="w-4 h-4" />
              Simulate Call
            </button>
            <button
              onClick={() =>
                triggerProactiveMessage(
                  selectedPersonaId,
                  selectedPersona?.relationship === "Mother"
                    ? "Shona, ajke sara din kono khobor nai keno? Oshudh kheyecho? Sob thik ache?"
                    : selectedPersona?.relationship === "Brother"
                    ? "Yo Bhai! How is the code sprint going? Keep that momentum!"
                    : `Hey! ${customReason}. Want to chat for a minute?`
                )
              }
              className="flex-1 py-2.5 px-3 rounded-xl bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 border border-indigo-500/30 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
            >
              <Sparkles className="w-4 h-4" />
              Proactive Msg
            </button>
          </div>
        </div>

        {/* Quick Sample Prompts for Simulator */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800/60 text-xs">
          <span className="text-slate-500 text-[11px] font-semibold">Preset scenarios:</span>
          <button
            onClick={() => {
              setCustomReason("Mom meal & medicine check-in");
              triggerIncomingCall("mom", "Did you take lunch and Vitamin D?");
            }}
            className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-amber-300 text-[11px]"
          >
            Mom: Medicine Reminder Call
          </button>
          <button
            onClick={() => {
              setCustomReason("Brother fitness sprint");
              triggerIncomingCall("brother", "Evening 5K workout reminder");
            }}
            className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-cyan-300 text-[11px]"
          >
            Brother: Workout Call
          </button>
          <button
            onClick={() => {
              triggerProactiveMessage("mom", "Ajke sara din kono khobor nai keno? Oshudh kheyecho?");
            }}
            className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-rose-300 text-[11px]"
          >
            Mom: Bengali Care Ping
          </button>
        </div>
      </section>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2">
        {[
          { key: "all", label: "All Activity" },
          { key: "call", label: "Calls" },
          { key: "proactive_message", label: "Proactive Messages" },
        ].map((tab) => (
          <button
            key={tab.key}
            onClick={() =>
              setFilterType(tab.key as "all" | "call" | "proactive_message")
            }
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition ${
              filterType === tab.key
                ? "bg-indigo-600 border-indigo-500 text-white"
                : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* History List */}
      <div className="space-y-3">
        {filtered.map((item) => {
          const persona = personas.find((p) => p.id === item.personaId);
          return (
            <div
              key={item.id}
              className="rounded-2xl bg-[#0c111e] border border-slate-800/90 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md"
            >
              <div className="flex items-start gap-3.5">
                <div
                  className={`p-2.5 rounded-xl border ${
                    item.type === "call"
                      ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                      : "bg-indigo-500/10 border-indigo-500/30 text-indigo-400"
                  }`}
                >
                  {item.type === "call" ? (
                    <Phone className="w-4 h-4" />
                  ) : (
                    <MessageSquare className="w-4 h-4" />
                  )}
                </div>

                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm text-white">
                      {persona?.name ?? "Companion"}
                    </span>
                    <span className="text-xs text-slate-400">
                      ({persona?.relationship})
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase ${
                        item.status === "missed" || item.status === "unread"
                          ? "bg-rose-500/20 text-rose-300"
                          : "bg-slate-800 text-slate-300"
                      }`}
                    >
                      {item.status}
                    </span>
                    {item.durationSeconds && (
                      <span className="text-[11px] text-slate-500">
                        {Math.floor(item.durationSeconds / 60)}m{" "}
                        {item.durationSeconds % 60}s
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-slate-200">{item.summary}</p>
                  {item.transcriptSnippet && (
                    <p className="text-xs text-slate-400 italic">
                      &ldquo;{item.transcriptSnippet}&rdquo;
                    </p>
                  )}
                  <p className="text-[11px] text-slate-500">{item.timestamp}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {item.status === "unread" && (
                  <button
                    onClick={() => markInteractionRead(item.id)}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 flex items-center gap-1"
                  >
                    <Check className="w-3.5 h-3.5" /> Mark Read
                  </button>
                )}
                {persona && (
                  <Link
                    href={`/companion/${persona.id}`}
                    className="px-3 py-1.5 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/30 text-xs text-indigo-200 font-semibold"
                  >
                    Open Stage
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
