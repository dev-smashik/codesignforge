export const PRESENCE_HEARTBEAT_MS = 25_000;
export const PRESENCE_TIMEOUT_MS = 75_000;
export const PRESENCE_IDLE_MS = 5 * 60_000;
export type PresenceStatus = "online" | "idle" | "offline";
export type Presence = { status: PresenceStatus; lastActiveAt: string | null };
export type PresenceMap = Record<string, Presence>;

export function summarizePresence(tabs: { lastSeenAt: Date; lastActiveAt: Date; visible: boolean }[], now = Date.now()): Presence {
  const last = tabs.reduce<number | null>((latest, tab) => latest === null ? tab.lastActiveAt.getTime() : Math.max(latest, tab.lastActiveAt.getTime()), null);
  const live = tabs.filter(tab => now - tab.lastSeenAt.getTime() <= PRESENCE_TIMEOUT_MS);
  const online = live.some(tab => tab.visible && now - tab.lastActiveAt.getTime() < PRESENCE_IDLE_MS);
  return { status: online ? "online" : live.length ? "idle" : "offline", lastActiveAt: last === null ? null : new Date(last).toISOString() };
}
