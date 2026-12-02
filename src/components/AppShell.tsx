"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  Bell,
  Bot,
  Brain,
  Compass,
  Cpu,
  Database,
  Home,
  MessageSquare,
  Phone,
  PhoneIncoming,
  PlusCircle,
  Radio,
  Settings,
  Sparkles,
  Zap,
} from "lucide-react";
import { useCompanion } from "@/context/CompanionContext";

const NAV_ITEMS = [
  { href: "/companion/maya", label: "Live Chat", icon: MessageSquare },
  { href: "/discover", label: "Discover", icon: Compass },
  { href: "/personas/new", label: "Persona Studio", icon: PlusCircle },
  { href: "/reminders", label: "Reminders & Alerts", icon: Bell },
  { href: "/memory", label: "Long-Term Memory", icon: Brain },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isCompanionChat = pathname.startsWith("/companion");
  const {
    personas,
    interactions,
    triggerIncomingCall,
    triggerProactiveMessage,
    lastModelUsed,
    dbStatus,
  } = useCompanion();

  const unreadCount = interactions.filter(
    (i) => i.status === "unread" || i.status === "missed"
  ).length;
  const primaryPersona = personas[0];

  return (
    <div
      className={`bg-[#05070e] text-slate-100 flex flex-col md:flex-row antialiased selection:bg-indigo-500/30 selection:text-white ${
        isCompanionChat ? "h-[100dvh] overflow-hidden" : "min-h-screen"
      }`}
    >
      {/* DESKTOP SIDEBAR */}
      <aside className="hidden md:flex md:w-64 lg:w-72 md:flex-col md:fixed md:inset-y-0 border-r border-white/10 bg-[#080b16]/95 backdrop-blur-2xl z-30 shadow-2xl shadow-black/80">
        {/* Brand Header */}
        <div className="p-5 border-b border-white/10 flex items-center gap-3 bg-gradient-to-r from-indigo-950/20 to-transparent">
          <div className="w-9 h-9 rounded-xl overflow-hidden shrink-0 shadow-md">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/app-icon.png"
              alt="My Personal AI"
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h1 className="font-bold text-sm tracking-wide text-white">My Personal AI</h1>
            </div>
            <p className="text-[11px] text-slate-400 font-medium">Personal Assistant & Secretary</p>
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 p-3.5 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href.startsWith("/companion")
                ? pathname.startsWith("/companion")
                : pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-semibold tracking-wide transition-all ${
                  isActive
                    ? "bg-gradient-to-r from-indigo-600/25 to-purple-600/15 text-white border border-indigo-500/40 shadow-lg shadow-indigo-600/10"
                    : "text-slate-400 hover:text-white hover:bg-white/5 border border-transparent"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`w-4 h-4 ${
                      isActive ? "text-indigo-400" : "text-slate-400"
                    }`}
                  />
                  <span>{item.label}</span>
                </span>
                {item.href === "/discover" && unreadCount > 0 && (
                  <span className="px-2 py-0.5 text-[10px] font-mono font-bold rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30">
                    {unreadCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Quick Simulator Controls in Sidebar */}
        {primaryPersona && (
          <div className="p-4 m-3 rounded-2xl bg-slate-900/80 border border-white/10 space-y-2.5 backdrop-blur-xl">
            <div className="flex items-center justify-between">
              <span className="text-[10px] uppercase font-mono tracking-wider text-slate-400 font-bold flex items-center gap-1">
                <Zap className="w-3 h-3 text-amber-400" /> Demo Simulator
              </span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            </div>

            <button
              onClick={() =>
                triggerIncomingCall(
                  primaryPersona.id,
                  "Scheduled Daily Care Call"
                )
              }
              className="w-full py-2 px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-xs font-semibold flex items-center justify-center gap-2 transition"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Simulate Voice Call</span>
            </button>

            <button
              onClick={() =>
                triggerProactiveMessage(
                  personas[1]?.id ?? primaryPersona.id,
                  "Hey! Taking a short break? Remember to hydrate and stretch!"
                )
              }
              className="w-full py-2 px-3 rounded-xl bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 border border-indigo-500/30 text-xs font-semibold flex items-center justify-center gap-2 transition"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Simulate Proactive Ping</span>
            </button>
          </div>
        )}
      </aside>

      {/* MAIN CONTENT AREA */}
      <div
        className={`w-full md:pl-64 lg:pl-72 flex flex-col ${
          isCompanionChat
            ? "h-[calc(100dvh-4rem)] md:h-[100dvh] overflow-hidden"
            : "flex-1 min-h-screen pb-20 md:pb-0"
        }`}
      >
        {/* TOP SYSTEM STATUS BAR (Only shown on non-companion pages) */}
        {!isCompanionChat && (
          <header className="sticky top-0 z-20 h-14 px-4 md:px-8 border-b border-white/[0.08] bg-[#070913]/90 backdrop-blur-xl flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl overflow-hidden shrink-0 shadow-sm">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/app-icon.png"
                  alt="My Personal AI"
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <span className="font-bold text-sm text-white tracking-tight">My Personal AI</span>
                <span className="hidden sm:inline-block ml-2 text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/25 font-mono">
                  ● Online
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {primaryPersona && (
                <button
                  onClick={() => triggerIncomingCall(primaryPersona.id)}
                  className="w-8 h-8 sm:w-auto sm:px-3 sm:py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                  title="Simulate Voice Call"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Call AI</span>
                </button>
              )}

              <Link
                href="/personas/new"
                className="w-8 h-8 sm:w-auto sm:px-3 sm:py-1.5 rounded-xl bg-indigo-600/25 hover:bg-indigo-600/40 border border-indigo-500/40 text-indigo-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                title="Create New Persona"
              >
                <PlusCircle className="w-4 h-4 text-indigo-400" />
                <span className="hidden sm:inline">New Persona</span>
              </Link>
            </div>
          </header>
        )}

        <main
          className={`flex-1 w-full ${
            isCompanionChat
              ? "p-0 min-h-0 overflow-hidden flex flex-col"
              : "p-4 sm:p-6 md:p-8 max-w-5xl mx-auto pb-28 md:pb-12"
          }`}
        >
          {children}
        </main>
      </div>

      {/* MOBILE BOTTOM NAVIGATION BAR (Refined Floating Cyber Glass Dock) */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 h-16 border-t border-white/[0.08] bg-[#070914]/95 backdrop-blur-2xl px-2 flex items-center justify-around shadow-2xl">
        {[
          { href: "/companion/maya", label: "Live Chat", icon: MessageSquare },
          { href: "/discover", label: "Discover", icon: Compass },
          { href: "/personas/new", label: "Studio", icon: PlusCircle },
          { href: "/reminders", label: "Remind", icon: Bell },
          { href: "/settings", label: "Settings", icon: Settings },
        ].map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href.startsWith("/companion")
              ? pathname.startsWith("/companion")
              : pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`relative flex flex-col items-center gap-1 px-3 py-1 rounded-xl text-[10px] font-medium transition-all ${
                isActive
                  ? "text-indigo-300 font-semibold"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <div
                className={`p-1.5 rounded-xl transition-all ${
                  isActive
                    ? "bg-indigo-600/20 text-indigo-300 shadow-md shadow-indigo-600/20"
                    : ""
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <span>{item.label}</span>
              {isActive && (
                <span className="absolute -bottom-0.5 w-1 h-1 rounded-full bg-indigo-400" />
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
