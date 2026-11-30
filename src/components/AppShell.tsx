"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell,
  Brain,
  Home,
  MessageSquareHeart,
  PhoneIncoming,
  PlusCircle,
  Settings,
  Sparkles,
} from "lucide-react";
import { useCompanion } from "@/context/CompanionContext";

const NAV_ITEMS = [
  { href: "/", label: "Dashboard", icon: Home },
  { href: "/companion/maya", label: "Live Stage", icon: Sparkles },
  { href: "/personas/new", label: "Persona Studio", icon: PlusCircle },
  { href: "/interactions", label: "Calls & Hub", icon: PhoneIncoming },
  { href: "/reminders", label: "Reminders", icon: Bell },
  { href: "/memory", label: "Memory", icon: Brain },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { personas, interactions, triggerIncomingCall, triggerProactiveMessage } =
    useCompanion();

  const unreadCount = interactions.filter(
    (i) => i.status === "unread" || i.status === "missed"
  ).length;
  const primaryPersona = personas[0];

  return (
    <div className="min-h-screen bg-[#070910] text-slate-100 flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 lg:w-72 md:flex-col md:fixed md:inset-y-0 border-r border-slate-800/80 bg-[#0b0f1a]/95 backdrop-blur-xl z-30">
        <div className="p-5 border-b border-slate-800/80 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <MessageSquareHeart className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-semibold text-base tracking-tight text-white">
              AuraCompanion
            </h1>
            <p className="text-xs text-slate-400">Personal AI Secretary</p>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href.split("/").slice(0, 2).join("/"));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? "bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 shadow-sm"
                    : "text-slate-400 hover:text-slate-100 hover:bg-slate-800/60 border border-transparent"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4" />
                  {item.label}
                </span>
                {item.href === "/interactions" && unreadCount > 0 && (
                  <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30">
                    {unreadCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Quick Simulator Controls in Sidebar */}
        {primaryPersona && (
          <div className="p-4 m-3 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2.5">
            <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
              Quick Demo Triggers
            </p>
            <button
              onClick={() =>
                triggerIncomingCall(
                  primaryPersona.id,
                  "Quick afternoon check-in"
                )
              }
              className="w-full py-2 px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-xs font-medium flex items-center justify-center gap-2 transition"
            >
              <PhoneIncoming className="w-3.5 h-3.5" />
              Simulate Incoming Call
            </button>
            <button
              onClick={() =>
                triggerProactiveMessage(
                  personas[1]?.id ?? primaryPersona.id,
                  "Hey! Just checking in—have you taken a short break and had water?"
                )
              }
              className="w-full py-2 px-3 rounded-xl bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 border border-indigo-500/30 text-xs font-medium flex items-center justify-center gap-2 transition"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Simulate Proactive Ping
            </button>
          </div>
        )}
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 md:pl-64 lg:pl-72 flex flex-col min-h-screen pb-20 md:pb-0">
        {/* Top Mobile/Context Header */}
        <header className="sticky top-0 z-20 h-14 px-4 md:px-8 border-b border-slate-800/80 bg-[#070910]/85 backdrop-blur-md flex items-center justify-between">
          <div className="flex items-center gap-2.5 md:hidden">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-fuchsia-500 flex items-center justify-center">
              <MessageSquareHeart className="w-4 h-4 text-white" />
            </div>
            <span className="font-semibold text-sm text-white">AuraCompanion</span>
          </div>
          <div className="hidden md:flex items-center gap-2 text-xs text-slate-400">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Stage 1 Frontend Prototype · Mock State Active</span>
          </div>
          <div className="flex items-center gap-2">
            {primaryPersona && (
              <button
                onClick={() => triggerIncomingCall(primaryPersona.id)}
                className="px-3 py-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-xs font-medium text-slate-200 border border-slate-700 flex items-center gap-1.5 transition"
              >
                <PhoneIncoming className="w-3.5 h-3.5 text-emerald-400" />
                <span className="hidden sm:inline">Test Call</span>
              </button>
            )}
            <Link
              href="/personas/new"
              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-medium text-white flex items-center gap-1.5 transition"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>New Persona</span>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t border-slate-800 bg-[#0b0f1a]/95 backdrop-blur-xl px-2 py-1.5 flex items-center justify-around">
        {[
          { href: "/", label: "Home", icon: Home },
          { href: "/companion/maya", label: "Stage", icon: Sparkles },
          { href: "/interactions", label: "Hub", icon: PhoneIncoming },
          { href: "/reminders", label: "Remind", icon: Bell },
          { href: "/settings", label: "Settings", icon: Settings },
        ].map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href.split("/").slice(0, 2).join("/"));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl text-[11px] font-medium transition ${
                isActive ? "text-indigo-400" : "text-slate-400"
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
