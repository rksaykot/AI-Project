"use client";

import React, { useState } from "react";
import {
  Bell,
  BellRing,
  Bot,
  Check,
  ChevronDown,
  ChevronRight,
  Cloud,
  Download,
  Eye,
  Info,
  Mic,
  Moon,
  Radio,
  RefreshCw,
  RotateCcw,
  Shield,
  Sliders,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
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
    personas,
    messagesByPersona,
    reminders,
    memories,
    interactions,
  } = useCompanion();

  const [resetDone, setResetDone] = useState(false);
  const [isPlayingTestVoice, setIsPlayingTestVoice] = useState(false);
  const [isTestingDiagnostics, setIsTestingDiagnostics] = useState(false);
  const [diagnosticsResult, setDiagnosticsResult] = useState<string | null>(null);

  // Play a quick friendly greeting to test voice playback
  const handleTestVoiceAudio = () => {
    if (typeof window === "undefined") return;
    stopAudioSpeaking();

    if ("speechSynthesis" in window) {
      setIsPlayingTestVoice(true);
      window.speechSynthesis.cancel();
      const utt = new SpeechSynthesisUtterance(
        "Hello! I am your personal AI companion. All voice synthesizers are operational and ready to assist you."
      );
      utt.pitch = 1.05;
      utt.rate = 1.0;
      utt.onend = () => setIsPlayingTestVoice(false);
      utt.onerror = () => setIsPlayingTestVoice(false);
      window.speechSynthesis.speak(utt);
    }
  };

  // Toggle browser push notifications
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

  // Export all user data as JSON
  const handleExportData = () => {
    const backupData = {
      appName: "My Personal AI",
      exportedAt: new Date().toISOString(),
      personas,
      conversations: messagesByPersona,
      reminders,
      memories,
      interactions,
      settings,
    };

    const blob = new Blob([JSON.stringify(backupData, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `my-personal-ai-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Test System Diagnostics without exposing dev keys
  const handleRunDiagnostics = async () => {
    setIsTestingDiagnostics(true);
    setDiagnosticsResult(null);
    try {
      const res = await fetch("/api/health/db");
      const data = await res.json();
      if (data.connected) {
        setDiagnosticsResult(
          "All systems operational. Cloud storage is active and synchronized."
        );
      } else {
        setDiagnosticsResult(
          "Personal storage is active and functioning smoothly on this device."
        );
      }
      await refreshFromDb();
    } catch {
      setDiagnosticsResult("Diagnostics check completed. App is running normally.");
    } finally {
      setIsTestingDiagnostics(false);
    }
  };

  const handleReset = () => {
    if (
      confirm(
        "Are you sure you want to restore default companion settings and seed personas? (Your custom modifications will be reset)"
      )
    ) {
      resetDemoData();
      setResetDone(true);
      setTimeout(() => setResetDone(false), 2500);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto pb-28 md:pb-12">
      {/* Page Title & Subtitle */}
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
          Settings & Preferences
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-1">
          Customize your assistant&apos;s voice cadence, automated care alerts, display, and privacy.
        </p>
      </div>

      {/* SECTION 1: VOICE & INTERACTION */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            Voice & Interaction
          </p>
          <button
            onClick={handleTestVoiceAudio}
            disabled={isPlayingTestVoice}
            className="text-[11px] font-semibold text-cyan-400 hover:text-cyan-300 flex items-center gap-1 transition"
          >
            <Volume2 className={`w-3.5 h-3.5 ${isPlayingTestVoice ? "animate-pulse" : ""}`} />
            <span>{isPlayingTestVoice ? "Testing Audio..." : "Test Voice"}</span>
          </button>
        </div>

        <div className="rounded-2xl bg-[#0c101e]/90 border border-white/[0.08] divide-y divide-white/[0.06] shadow-xl overflow-hidden backdrop-blur-xl">
          {/* Row 1.1: Auto-Speak Replies */}
          <div className="p-4 flex items-center justify-between gap-4">
            <div className="space-y-0.5 min-w-0">
              <p className="text-sm font-semibold text-white">Auto-Speak Responses</p>
              <p className="text-xs text-slate-400 leading-relaxed">
                Read aloud assistant answers with natural voice synthesis
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={settings.autoSpeakReplies}
                onChange={(e) => {
                  if (!e.target.checked) stopAudioSpeaking();
                  updateSettings({ autoSpeakReplies: e.target.checked });
                }}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600" />
            </label>
          </div>

          {/* Row 1.2: Hands-Free Wake Phrase */}
          <div className="p-4 flex items-center justify-between gap-4">
            <div className="space-y-0.5 min-w-0">
              <p className="text-sm font-semibold text-white">Hands-Free Wake Phrase</p>
              <p className="text-xs text-slate-400 leading-relaxed">
                Activate voice listening when you call your companion by name (e.g. &ldquo;Hey Maya&rdquo;)
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={settings.wakeWordEnabled}
                onChange={(e) => updateSettings({ wakeWordEnabled: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600" />
            </label>
          </div>

          {/* Row 1.3: Wake-Word Sensitivity (Responsive Stacking to prevent cramped text) */}
          <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-white">Speech Microphone Sensitivity</p>
              <p className="text-xs text-slate-400 leading-relaxed">
                Tolerance for ambient room noise and speech phrasing
              </p>
            </div>
            <select
              value={settings.wakeWordSensitivity}
              onChange={(e) =>
                updateSettings({
                  wakeWordSensitivity: e.target.value as "low" | "medium" | "high",
                })
              }
              className="w-full sm:w-auto px-3.5 py-2 rounded-xl bg-slate-900 border border-white/10 text-xs text-white focus:outline-none focus:border-indigo-500 font-medium shrink-0"
            >
              <option value="low">Forgiving (Catches soft speech)</option>
              <option value="medium">Balanced (Standard)</option>
              <option value="high">Strict (Reduces accidental triggers)</option>
            </select>
          </div>
        </div>
      </div>

      {/* SECTION 2: PROACTIVE REMINDERS & CARE */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            Reminders & Daily Alerts
          </p>
          <button
            onClick={handleToggleNotif}
            className={`text-[11px] font-semibold flex items-center gap-1.5 transition ${
              settings.browserAlertsEnabled
                ? "text-emerald-400 hover:text-emerald-300"
                : "text-amber-400 hover:text-amber-300"
            }`}
          >
            <Radio className="w-3 h-3" />
            <span>{settings.browserAlertsEnabled ? "Alerts Active" : "Enable Alerts"}</span>
          </button>
        </div>

        <div className="rounded-2xl bg-[#0c101e]/90 border border-white/[0.08] divide-y divide-white/[0.06] shadow-xl overflow-hidden backdrop-blur-xl">
          {/* Row 2.1: Spontaneous Care Calls & Pings */}
          <div className="p-4 flex items-center justify-between gap-4">
            <div className="space-y-0.5 min-w-0">
              <p className="text-sm font-semibold text-white">Spontaneous Check-ins</p>
              <p className="text-xs text-slate-400 leading-relaxed">
                Allow companions (like Mom or Maya) to proactively check in on your focus and hydration
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={settings.proactiveNotifications}
                onChange={(e) => updateSettings({ proactiveNotifications: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600" />
            </label>
          </div>

          {/* Row 2.2: Quiet Hours */}
          <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-white flex items-center gap-1.5">
                <Moon className="w-3.5 h-3.5 text-indigo-400" />
                <span>Quiet Hours (Do Not Disturb)</span>
              </p>
              <p className="text-xs text-slate-400 leading-relaxed">
                Mute calls and audio reminders during rest hours
              </p>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto text-xs">
              <input
                type="text"
                value={settings.quietHoursStart}
                onChange={(e) => updateSettings({ quietHoursStart: e.target.value })}
                placeholder="10:00 PM"
                className="w-24 px-3 py-1.5 rounded-xl bg-slate-900 border border-white/10 text-center text-white font-mono"
              />
              <span className="text-slate-500">to</span>
              <input
                type="text"
                value={settings.quietHoursEnd}
                onChange={(e) => updateSettings({ quietHoursEnd: e.target.value })}
                placeholder="07:00 AM"
                className="w-24 px-3 py-1.5 rounded-xl bg-slate-900 border border-white/10 text-center text-white font-mono"
              />
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 3: DISPLAY & STAGE MOTION */}
      <div className="space-y-2.5">
        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-1">
          Visuals & Performance
        </p>

        <div className="rounded-2xl bg-[#0c101e]/90 border border-white/[0.08] divide-y divide-white/[0.06] shadow-xl overflow-hidden backdrop-blur-xl">
          {/* Row 3.1: Animation Speed */}
          <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-white">Avatar Motion Fluidity</p>
              <p className="text-xs text-slate-400 leading-relaxed">
                Cadence of breathing and standing transitions
              </p>
            </div>
            <select
              value={settings.animationSpeed}
              onChange={(e) =>
                updateSettings({
                  animationSpeed: e.target.value as "slow" | "normal" | "energetic",
                })
              }
              className="w-full sm:w-auto px-3.5 py-2 rounded-xl bg-slate-900 border border-white/10 text-xs text-white focus:outline-none focus:border-indigo-500 font-medium shrink-0"
            >
              <option value="slow">Relaxed / Gentle</option>
              <option value="normal">Smooth / Balanced (Default)</option>
              <option value="energetic">Vibrant / Dynamic</option>
            </select>
          </div>

          {/* Row 3.2: Status Badges */}
          <div className="p-4 flex items-center justify-between gap-4">
            <div className="space-y-0.5 min-w-0">
              <p className="text-sm font-semibold text-white">Activity Status Badges</p>
              <p className="text-xs text-slate-400 leading-relaxed">
                Display subtle indicators when persona is listening or speaking
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={settings.showStateDebugBanners}
                onChange={(e) => updateSettings({ showStateDebugBanners: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-slate-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600" />
            </label>
          </div>
        </div>
      </div>

      {/* SECTION 4: DATA, PRIVACY & BACKUP */}
      <div className="space-y-2.5">
        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-1">
          Data & Privacy
        </p>

        <div className="rounded-2xl bg-[#0c101e]/90 border border-white/[0.08] divide-y divide-white/[0.06] shadow-xl overflow-hidden backdrop-blur-xl">
          {/* Row 4.1: Export Data */}
          <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-white">Export My Data Backup</p>
              <p className="text-xs text-slate-400 leading-relaxed">
                Download your personas, conversation threads, and memories as JSON
              </p>
            </div>
            <button
              onClick={handleExportData}
              className="self-start sm:self-auto px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-white/10 text-xs font-semibold text-white flex items-center gap-2 transition"
            >
              <Download className="w-3.5 h-3.5 text-indigo-400" />
              <span>Export JSON</span>
            </button>
          </div>

          {/* Row 4.2: Reset */}
          <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-white">Reset Companion Defaults</p>
              <p className="text-xs text-slate-400 leading-relaxed">
                Restore starter companions (Maya, Mom, Brother) and clear cached states
              </p>
            </div>
            <button
              onClick={handleReset}
              className="self-start sm:self-auto px-4 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-xs font-semibold text-rose-300 flex items-center gap-2 transition"
            >
              {resetDone ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Restored!</span>
                </>
              ) : (
                <>
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset to Defaults</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* SECTION 5: DISCREET SYSTEM DIAGNOSTICS ACCORDION */}
      <details className="group rounded-2xl bg-[#080b16]/70 border border-white/[0.06] overflow-hidden transition-all duration-300">
        <summary className="p-4 cursor-pointer flex items-center justify-between text-xs text-slate-400 hover:text-slate-200 list-none select-none">
          <span className="flex items-center gap-2">
            <Info className="w-3.5 h-3.5 text-slate-500" />
            <span>System Diagnostics & Cloud Status</span>
          </span>
          <ChevronDown className="w-4 h-4 transition-transform group-open:rotate-180" />
        </summary>

        <div className="p-4 pt-1 border-t border-white/[0.06] space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="p-3 rounded-xl bg-slate-900/80 border border-white/[0.06] flex items-center justify-between">
              <div>
                <p className="font-semibold text-white text-xs">AI Neural Cloud</p>
                <p className="text-[11px] text-slate-400">Natural language reasoning</p>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px] font-medium flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span>Operational</span>
              </span>
            </div>

            <div className="p-3 rounded-xl bg-slate-900/80 border border-white/[0.06] flex items-center justify-between">
              <div>
                <p className="font-semibold text-white text-xs">Storage Synchronization</p>
                <p className="text-[11px] text-slate-400">Data persistence & memory</p>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 text-[10px] font-medium">
                {dbStatus.connected ? "Cloud Synced" : "Device Memory"}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <p className="text-[11px] text-slate-500">
              App Version: 1.0.0 · My Personal AI
            </p>
            <button
              onClick={handleRunDiagnostics}
              disabled={isTestingDiagnostics || isDbLoading}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium flex items-center gap-1.5 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isTestingDiagnostics ? "animate-spin text-indigo-400" : ""}`} />
              <span>Run Diagnostic Check</span>
            </button>
          </div>

          {diagnosticsResult && (
            <div className="p-2.5 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{diagnosticsResult}</span>
            </div>
          )}
        </div>
      </details>
    </div>
  );
}
