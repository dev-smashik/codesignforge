export type Resource = "projects" | "blogs" | "services";
export type RecordData = Record<string, unknown>;
export type Revision = { id: string; version: number; resource: Resource; recordId: string; operation: "create" | "update" | "delete"; before: RecordData; proposed: RecordData; status: string; authorId: string; reviewerId: string | null; reviewNote: string; createdAt: string; reviewedAt: string | null };
export type Member = { id: string; email: string; name: string; bio: string; jobTitle: string; avatar: string; status: string; roleId: string | null; totpEnabled: boolean };
export type Role = { id: string; name: string; permissions: string[] };
export type WorkspaceData = { actor: { id: string; owner: boolean; name: string; permissions: string[]; needsAuthenticator?: boolean }; member: (Omit<Member, "id" | "status" | "roleId"> & { totpEnabled: boolean }) | null; content: Partial<Record<Resource, RecordData[]>>; revisions: Revision[]; audit: { id: string; actorId: string; action: string; subject: string; createdAt: string }[]; names: Record<string, string>; reviewCount: number; nextCursor?: string | null };
export const resources: Resource[] = ["projects", "blogs", "services"];
export async function api<T = { ok: boolean }>(path: string, body?: unknown): Promise<T> {
  const response = await fetch("/api/team/" + path, body === undefined ? { cache: "no-store" } : { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Request failed.");
  return result as T;
}
export async function upload(path: string, file: File, resource?: Resource, purpose?: "project-artwork") {
  const form = new FormData();
  form.set("image", file);
  if (resource) form.set("resource", resource);
  if (purpose) form.set("purpose", purpose);
  const response = await fetch("/api/team/" + path, { method: "POST", body: form });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Upload failed.");
  return result as { url?: string; avatar?: string };
}
export const titleCase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).replaceAll("_", " ");
export const display = (v: unknown) => typeof v === "string" ? v : Array.isArray(v) ? v.join(", ") : "";
export const dateLabel = (s: string) => new Date(s).toLocaleString();
