"use client";
import { WorkspaceButton, WorkspaceInput, WorkspaceLabel, WorkspaceConfirmDialog, WorkspaceSelect } from "./workspace-ui";
import { Card as WorkspaceCard } from "@/components/ui/card";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api, titleCase, type Member, type Role } from "./shared";

type TeamData = { members: Member[]; roles: Role[]; permissions: string[] };
export function TeamManager({ notify }: { notify: (s: string) => void }) {
  const [data, setData] = useState<TeamData | null>(null);
  const [email, setEmail] = useState("");
  const [roleId, setRoleId] = useState("");
  const [editing, setEditing] = useState<Role | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    const next = await api<TeamData>("manage");
    setData(next); setRoleId(old => old || next.roles[0]?.id || "");
  }, []);
  useEffect(() => { load().catch(e => notify("Error: " + e.message)); }, [load, notify]);
  async function act(body: unknown, message: string) {
    setBusy(true);
    try { await api("manage", body); await load(); notify(message); return true; }
    catch (e) { notify("Error: " + (e instanceof Error ? e.message : "Request failed.")); return false; }
    finally { setBusy(false); }
  }
  if (!data) return <p>Loading team…</p>;
  return <div className="tw-stack">
    <WorkspaceCard className="tw-card"><h2>Invite a member</h2><p>Invitations are emailed and expire after 24 hours.</p>
      <form className="tw-form tw-inline" onSubmit={async e => { e.preventDefault(); if (await act({ action: "invite", email, roleId }, "Invitation sent.")) setEmail(""); }}>
        <WorkspaceLabel>Email<WorkspaceInput type="email" required value={email} onChange={e => setEmail(e.target.value)} /></WorkspaceLabel>
        <WorkspaceLabel>Role<WorkspaceSelect label="Invitation role" value={roleId} onChange={setRoleId} options={data.roles.map(r => ({ value: r.id, label: r.name }))} /></WorkspaceLabel>
        <WorkspaceButton disabled={busy}>Send invitation</WorkspaceButton>
      </form>
    </WorkspaceCard>
    <WorkspaceCard className="tw-card"><h2>Members</h2>
      {!data.members.length && <p>No invited members yet.</p>}
      {data.members.map(m => <MemberRow key={m.id + m.status + m.roleId} member={m} roles={data.roles} busy={busy} act={act} />)}
    </WorkspaceCard>
    <WorkspaceCard className="tw-card"><div className="tw-between"><h2>Roles & permissions</h2><WorkspaceButton onClick={() => setEditing({ id: "", name: "", permissions: [] })}>New role</WorkspaceButton></div>
      <div className="tw-stack">{data.roles.map(r => <div className="tw-row" key={r.id}><div><strong>{r.name}</strong><small>{r.permissions.length} permissions</small></div><WorkspaceButton className="tw-secondary" onClick={() => setEditing({ ...r, permissions: [...r.permissions] })}>Edit role</WorkspaceButton></div>)}</div>
      {editing && <form className="tw-form tw-role-form" onSubmit={async e => { e.preventDefault(); if (await act({ action: "role", ...editing, id: editing.id || undefined }, "Role saved.")) setEditing(null); }}>
        <WorkspaceLabel>Role name<WorkspaceInput required minLength={2} maxLength={60} value={editing.name} onChange={e => setEditing({ ...editing, name: e.target.value })} /></WorkspaceLabel>
        <div className="tw-permissions">{["projects", "blogs", "services"].map(r => <fieldset key={r}><legend>{titleCase(r)}</legend>{data.permissions.filter(p => p.startsWith(r + ".")).map(p => <WorkspaceLabel className="tw-check" key={p}><WorkspaceInput type="checkbox" checked={editing.permissions.includes(p)} onChange={e => {
          const next = new Set(editing.permissions);
          if (e.target.checked) { next.add(p); next.add(r + ".read"); }
          else if (p === r + ".read") { for (const permission of next) if (permission.startsWith(r + ".")) next.delete(permission); }
          else next.delete(p);
          setEditing({ ...editing, permissions: [...next] });
        }} />{titleCase(p.split(".")[1])}</WorkspaceLabel>)}</fieldset>)}</div>
        <div className="tw-actions"><WorkspaceButton disabled={busy}>Save role</WorkspaceButton><WorkspaceButton type="button" className="tw-secondary" onClick={() => setEditing(null)}>Cancel</WorkspaceButton>
          {editing.id && !editing.id.startsWith("role-") && <WorkspaceButton type="button" className="tw-danger" disabled={busy} onClick={async () => { if (await act({ action: "deleteRole", id: editing.id }, "Role deleted.")) setEditing(null); }}>Delete role</WorkspaceButton>}
        </div>
      </form>}
    </WorkspaceCard>
  </div>;
}
function MemberRow({ member: m, roles, busy, act }: { member: Member; roles: Role[]; busy: boolean; act: (body: unknown, message: string) => Promise<boolean> }) {
  const [roleId, setRole] = useState(m.roleId || "");
  const [resetOpen, setResetOpen] = useState(false);
  return <div className="tw-member"><div className="tw-row"><div><strong>{m.name || m.email}</strong><small>{m.email} · {m.status}</small></div>
    {m.avatar && <img className="tw-avatar" src={m.avatar} alt="" />}</div>
    <div className="tw-actions"><WorkspaceSelect label={"Role for " + m.email} value={roleId} onChange={setRole} options={roles.map(r => ({ value: r.id, label: r.name }))} />
      <WorkspaceButton disabled={busy} className="tw-secondary" onClick={() => act({ action: "member", id: m.id, roleId, status: m.status }, "Member updated.")}>Save role</WorkspaceButton>
      {m.status === "invited" ? <WorkspaceButton disabled={busy} className="tw-secondary" onClick={() => act({ action: "invite", email: m.email, roleId }, "Invitation resent.")}>Resend invite</WorkspaceButton> : <>
        <WorkspaceButton disabled={busy} className="tw-secondary" onClick={() => act({ action: "member", id: m.id, roleId, status: m.status === "active" ? "suspended" : "active" }, "Account status updated.")}>{m.status === "active" ? "Suspend" : "Reactivate"}</WorkspaceButton>
        {m.status === "active" && <><WorkspaceButton disabled={busy} className="tw-secondary" onClick={() => act({ action: "reset", id: m.id }, "Reset link sent.")}>Send reset link</WorkspaceButton><WorkspaceButton disabled={busy} className="tw-secondary" onClick={() => act({ action: "revoke", id: m.id }, "Sessions revoked.")}>Revoke sessions</WorkspaceButton>
          {m.totpEnabled && <WorkspaceButton disabled={busy} className="tw-secondary" onClick={() => setResetOpen(true)}>Reset authenticator</WorkspaceButton>}</>}
      </>}
    </div>
    <WorkspaceConfirmDialog open={resetOpen} onOpenChange={setResetOpen} title="Reset authenticator?"
      description={"This revokes sessions for " + (m.name || m.email) + " and removes their authenticator."}
      confirmLabel="Reset authenticator" onConfirm={() => void act({ action: "resetTotp", id: m.id }, "Authenticator reset.")} />
  </div>;
}
