"use client";

import { useEffect, useState } from "react";
import { clientUuid } from "@/lib/client-uuid";
import { PRESENCE_HEARTBEAT_MS, type Presence, type PresenceMap } from "@/lib/workspace-presence";

export function useWorkspacePresence(enabled: boolean) {
  const [presence, setPresence] = useState<PresenceMap>({});
  const [available, setAvailable] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    const tabId = clientUuid();
    let lastActivity = Date.now();
    let stopped = false;
    let pending = false;
    const activity = () => { lastActivity = Date.now(); };
    const payload = (leave = false) => JSON.stringify({ tabId, visible: document.visibilityState === "visible", idleFor: Math.min(86_400_000, Math.max(0, Date.now() - lastActivity)), leave });
    const heartbeat = async () => {
      if (pending || stopped) return;
      pending = true;
      try {
        const sent = await fetch("/api/team/presence", { method: "POST", headers: { "Content-Type": "application/json" }, body: payload() });
        if (!sent.ok) throw new Error("Presence unavailable");
        const response = await fetch("/api/team/presence", { cache: "no-store" });
        if (!response.ok) throw new Error("Presence unavailable");
        const result = await response.json() as { presence: PresenceMap };
        if (!stopped) { setPresence(result.presence); setAvailable(true); }
      } catch { if (!stopped) setAvailable(false); }
      finally { pending = false; }
    };
    const visibility = () => { if (document.visibilityState === "visible") activity(); void heartbeat(); };
    const leave = () => { navigator.sendBeacon("/api/team/presence", new Blob([payload(true)], { type: "application/json" })); };
    const events = ["pointerdown", "pointermove", "keydown", "scroll", "touchstart"] as const;
    events.forEach(event => window.addEventListener(event, activity, { passive: true, capture: true }));
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("pagehide", leave);
    const timer = window.setInterval(() => void heartbeat(), PRESENCE_HEARTBEAT_MS);
    void heartbeat();
    return () => {
      stopped = true; window.clearInterval(timer); leave();
      events.forEach(event => window.removeEventListener(event, activity, true));
      document.removeEventListener("visibilitychange", visibility); window.removeEventListener("pagehide", leave);
    };
  }, [enabled]);
  return { presence, available };
}

export function PresenceBadge({ value, available = true }: { value?: Presence; available?: boolean }) {
  const status = value?.status || "offline";
  const label = !available ? "Unavailable" : status === "online" ? "Online" : status === "idle" ? "Idle" : "Offline";
  return <span className={`ws-presence ws-presence--${available ? status : "unknown"}`} title={value?.lastActiveAt ? `Last active ${new Date(value.lastActiveAt).toLocaleString()}` : undefined}>
    <span aria-hidden="true" />{label}</span>;
}
