export const TEAM_RESOURCES = ["projects", "blogs", "services"] as const;
export type TeamResource = typeof TEAM_RESOURCES[number];
export const TEAM_ACTIONS = ["read", "create", "update", "delete", "submit", "approve"] as const;
export const TEAM_PERMISSIONS = TEAM_RESOURCES.flatMap((resource) => TEAM_ACTIONS.map((action) => `${resource}.${action}`));

export function validPermissions(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const selected = value.filter((p): p is string => typeof p === "string" && TEAM_PERMISSIONS.includes(p));
  return [...new Set([...selected, ...selected.map(p => p.split(".")[0] + ".read")])];
}

export function effectiveTeamPermissions(value: unknown, totpEnabled: boolean) {
  return validPermissions(value).filter(p => totpEnabled || !p.endsWith(".approve"));
}

export function mayReviewRevision(actorId: string, owner: boolean, authorId: string) {
  return owner || actorId !== authorId;
}

export const DEFAULT_TEAM_ROLES = [
  { id: "role-viewer", name: "Viewer", permissions: TEAM_RESOURCES.map((r) => `${r}.read`) },
  { id: "role-editor", name: "Editor", permissions: TEAM_RESOURCES.flatMap((r) => ["read", "create", "update", "delete", "submit"].map((a) => `${r}.${a}`)) },
  { id: "role-admin", name: "Admin", permissions: [...TEAM_PERMISSIONS] },
];
