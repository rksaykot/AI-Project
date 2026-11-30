"use client";

import { useEffect, useRef, useCallback } from "react";
import { useCompanion } from "@/context/CompanionContext";
import { startRingtone, stopRingtone } from "@/lib/ringtone";
import { ProactiveTriggerItem } from "@/types/companion";

function formatTimeNow(): string {
  const d = new Date();
  return d.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function ProactiveWatcher() {
  const {
    settings,
    personas,
    setActiveOverlay,
    activeOverlay,
  } = useCompanion();

  const isPollingRef = useRef(false);

  const handleIncomingTrigger = useCallback(
    async (trigger: ProactiveTriggerItem) => {
      const persona = personas.find((p) => p.id === trigger.personaId) || personas[0];
      const personaName = persona?.name || "AI Companion";

      // 1. Play Web Audio Ringtone if Call
      if (trigger.type === "incoming_call") {
        try {
          await startRingtone();
        } catch (e) {
          console.warn("[ProactiveWatcher] Audio play error:", e);
        }
      }

      // 2. Browser Desktop Notification (if enabled and granted)
      if (
        typeof window !== "undefined" &&
        "Notification" in window &&
        Notification.permission === "granted" &&
        settings.browserAlertsEnabled
      ) {
        try {
          const title =
            trigger.type === "incoming_call"
              ? `Incoming Call from ${personaName}`
              : `New Message from ${personaName}`;
          new Notification(title, {
            body: trigger.reason || trigger.openingLine,
            tag: trigger.id,
          });
        } catch (notifErr) {
          console.warn("[ProactiveWatcher] Notification error:", notifErr);
        }
      }

      // 3. Set Active Overlay in CompanionContext
      setActiveOverlay({
        id: trigger.id,
        personaId: trigger.personaId,
        type: trigger.type,
        reason: trigger.reason,
        messageText: trigger.openingLine,
        startedAt: formatTimeNow(),
        reminderId: trigger.reminderId,
      });
    },
    [personas, settings.browserAlertsEnabled, setActiveOverlay]
  );

  const checkTriggers = useCallback(
    async (options?: { forceReminderId?: string; forcePersonaId?: string }) => {
      // Don't interrupt an existing active overlay unless forced
      if (activeOverlay && !options?.forceReminderId && !options?.forcePersonaId) {
        return;
      }
      if (isPollingRef.current) return;
      isPollingRef.current = true;

      try {
        let url = `/api/proactive/check?t=${Date.now()}`;
        if (options?.forceReminderId) {
          url += `&forceReminderId=${encodeURIComponent(options.forceReminderId)}`;
        }
        if (options?.forcePersonaId) {
          url += `&forcePersonaId=${encodeURIComponent(options.forcePersonaId)}`;
        }

        const res = await fetch(url, {
          headers: {
            "x-app-request": "true",
          },
        });

        if (res.ok) {
          const data = await res.json();
          if (data.triggers && data.triggers.length > 0) {
            // Trigger the first due reminder/check-in
            const trigger = data.triggers[0] as ProactiveTriggerItem;
            await handleIncomingTrigger(trigger);
          }
        }
      } catch (err) {
        console.warn("[ProactiveWatcher] Poll error:", err);
      } finally {
        isPollingRef.current = false;
      }
    },
    [activeOverlay, handleIncomingTrigger]
  );

  // Background polling interval
  useEffect(() => {
    if (!settings.proactiveNotifications) return;

    const intervalSeconds = settings.proactivePollingIntervalSeconds || 30;
    const intervalMs = Math.max(10, intervalSeconds) * 1000;

    // Check once after initial mount (5 seconds delay to allow DB load)
    const initialTimer = setTimeout(() => {
      checkTriggers();
    }, 5000);

    const interval = setInterval(() => {
      checkTriggers();
    }, intervalMs);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
    };
  }, [settings.proactiveNotifications, settings.proactivePollingIntervalSeconds, checkTriggers]);

  // Listen for immediate manual trigger custom events (e.g., from "Simulate Trigger Now" buttons)
  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const handleCustomTrigger = (event: any) => {
      if (event.detail) {
        checkTriggers({
          forceReminderId: event.detail.forceReminderId,
          forcePersonaId: event.detail.forcePersonaId,
        });
      }
    };

    window.addEventListener("mypersonalai:simulate-trigger", handleCustomTrigger);
    window.addEventListener("auracompanion:simulate-trigger", handleCustomTrigger);
    return () => {
      window.removeEventListener("mypersonalai:simulate-trigger", handleCustomTrigger);
      window.removeEventListener("auracompanion:simulate-trigger", handleCustomTrigger);
    };
  }, [checkTriggers]);

  // Stop ringtone when overlay is dismissed
  useEffect(() => {
    if (!activeOverlay) {
      stopRingtone();
    }
  }, [activeOverlay]);

  return null;
}
