"use client";
import { WorkspaceButton, WorkspaceInput, WorkspaceTextarea, WorkspaceLabel, WorkspaceConfirmDialog } from "./workspace-ui";
import { Card as WorkspaceCard } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BookOpen, BriefcaseBusiness, ClipboardCheck, FolderKanban, History } from "lucide-react";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { WorkspaceAuth } from "./auth";
import { TeamManager } from "./team-manager";
import { ContentEditor } from "./content-editor";
import { WorkspaceShell } from "./workspace-shell";
import { ReviewChanges } from "./review-changes";
import { useWorkspacePresence } from "./workspace-presence";



import { api, dateLabel, display, resources, titleCase, upload, type RecordData, type Resource, type Revision, type WorkspaceData } from "./shared";

type Editor = { resource: Resource; record?: RecordData; revision?: Revision; key: string };
export function Workspace({ mode, token }: { mode?: "activate" | "reset"; token?: string }) {
  const [linkMode, setLinkMode] = useState(mode);
  const [data, setData] = useState<WorkspaceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [tab, setTab] = useState("overview");
  const [editor, setEditor] = useState<Editor | null>(null);
  const [editorDirty, setEditorDirty] = useState(false);
  const router = useRouter();
  const [confirmation, setConfirmation] = useState<{ title: string; description: string; label: string; run: () => void } | null>(null);
  const page = useRef({ view: "history", cursor: "", search: "" });
  const [currentCursor, setCurrentCursor] = useState("");
  const requestId = useRef(0);
  const [search, setSearch] = useState("");
  const [contentSearch, setContentSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [activityFilter, setActivityFilter] = useState("all");
  const { presence, available } = useWorkspacePresence(Boolean(data && !linkMode));
  const notify = useCallback((s: string) => setNotice(s), []);
  const load = useCallback(async () => {
    const id = ++requestId.current;
    const response = await fetch("/api/team/workspace?" + new URLSearchParams(page.current), { cache: "no-store" });
    if (id !== requestId.current) return;
    if (response.status === 401) { setData(null); setError(""); return; }
    if (!response.ok) throw new Error("Workspace could not be loaded. Check database configuration.");
    const result = await response.json();
    if (id === requestId.current) { setData(result); setError(""); }
  }, []);
  useEffect(() => { load().catch(e => setError(e.message)).finally(() => setLoading(false)); }, [load]);
  const refresh = useCallback(async () => { await load(); }, [load]);
  const allowed = (p: string) => Boolean(data && (data.actor.owner || data.actor.permissions.includes(p)));
  async function action(body: unknown, message: string) {
    try { await api("revisions", body); await refresh(); notify(message); }
    catch (e) { notify("Error: " + (e instanceof Error ? e.message : "Request failed.")); }
  }
  async function deleteRecord(resource: Resource, record: RecordData) {
    try {
      const result = await api<{ revision: Revision }>("revisions", { action: "save", resource, operation: "delete", recordId: record.id });
      if (allowed(resource + ".submit")) await api("revisions", { action: "submit", id: result.revision.id });
      await refresh(); notify(allowed(resource + ".submit") ? "Deletion submitted for review." : "Deletion saved as draft.");
    } catch (e) { notify("Error: " + (e instanceof Error ? e.message : "Request failed.")); }
  }
  async function logout() {
    try {
      if (data?.actor.owner) { router.push("/admin"); return; }
      await api("auth", { action: "logout" }); setData(null); setEditor(null); setTab("overview"); notify("");
    } catch (e) { notify(e instanceof Error ? e.message : "Sign out failed."); }
  }
  if (loading) return <main className="tw workspace-theme"><p>Loading workspace…</p></main>;
  if (error) return <main className="tw workspace-theme"><div className="tw-card"><h1>Workspace unavailable</h1><p role="alert">{error}</p><WorkspaceButton onClick={() => { setLoading(true); load().catch(e => setError(e.message)).finally(() => setLoading(false)); }}>Retry</WorkspaceButton></div></main>;
  if (!data || linkMode) return <main className="tw workspace-theme"><WorkspaceAuth mode={linkMode} token={token} onLogin={() => { setLinkMode(undefined); setLoading(true); load().catch(e => setError(e.message)).finally(() => setLoading(false)); }} /></main>;
  const reviewCount = data.reviewCount;
  const statIcons = { projects: FolderKanban, blogs: BookOpen, services: BriefcaseBusiness };
  const tabs = ["overview", ...resources.filter(r => allowed(r + ".read") || allowed(r + ".create")), "reviews", "history", ...(data.actor.owner ? ["team"] : []), "profile", ...(data.actor.owner ? ["activity"] : [])];
  const open = (resource: Resource, record?: RecordData, revision?: Revision) => setEditor({
    resource, record, revision, key: resource + ":" + (revision?.id || String(record?.id || "new"))
  });
  const go = (t: string) => {
    if (editorDirty) { setConfirmation({ title: "Leave without saving?", description: "Your unsaved edits will be discarded.", label: "Discard changes", run: () => { setEditorDirty(false); navigateTo(t); } }); return; }
    navigateTo(t);
  };
  const navigateTo = (t: string) => {
    setCurrentCursor("");
    setTab(t); setEditor(null); setNotice(""); setSearch(""); setContentSearch(""); setStatusFilter("all"); setActivityFilter("all");
    const resetPage = page.current.view !== "history" || Boolean(page.current.cursor || page.current.search);
    page.current = { view: t === "reviews" || t === "activity" ? t : "history", cursor: "", search: "" };
    if (resetPage || ["reviews", "history", "activity"].includes(t)) void load().catch(e => notify("Error: " + e.message));
  };
  const changePage = (cursor: string, query = page.current.search) => {
    setCurrentCursor(cursor);
    page.current = { ...page.current, cursor, search: query };
    void load().catch(e => notify("Error: " + e.message));
  };
  const switchAccount = async () => {
      try { await api("auth", { action: "switch" }); setData(null); setTab("overview"); setEditor(null); }
      catch (e) { notify(e instanceof Error ? e.message : "Could not switch accounts."); }
  };
  return <WorkspaceShell tab={tab} tabs={tabs} navigate={go} reviewCount={reviewCount} name={data.member?.name || data.actor.name}
    avatar={data.member?.avatar} presence={presence[data.actor.id]} presenceAvailable={available} owner={data.actor.owner} logout={() => void logout()} switchAccount={() => setConfirmation({
      title: "Switch account?", description: "You will be signed out of the main admin account.", label: "Switch account", run: () => void switchAccount()
    })} editing={Boolean(editor)}>
    <div className="tw-main">
      {data.actor.needsAuthenticator && tab !== "profile" && <div className="tw-notice"><span>Enable an authenticator to use your approval permissions.</span><WorkspaceButton className="tw-secondary" onClick={() => go("profile")}>Set up</WorkspaceButton></div>}
      {notice && <div className={"tw-notice " + (notice.startsWith("Error:") ? "ws-notice-error" : "ws-notice-success")} role={notice.startsWith("Error:") ? "alert" : "status"}><span>{notice}</span><WorkspaceButton className="tw-link" onClick={() => setNotice("")}>Dismiss</WorkspaceButton></div>}
      {editor ? <ContentEditor key={editor.key} resource={editor.resource} record={editor.record} revision={editor.revision} canSubmit={allowed(editor.resource + ".submit")} onClose={(saved) => {
        if (!saved && editorDirty) setConfirmation({ title: "Leave without saving?", description: "Your unsaved edits will be discarded.", label: "Discard changes", run: () => { setEditorDirty(false); setEditor(null); } });
        else setEditor(null);
      }} onDirtyChange={setEditorDirty} onSaved={refresh} notify={notify} /> :
      <>
      {tab === "overview" && <div className="tw-stack">
        <div className="tw-stats">{resources.filter(r => allowed(r + ".read")).map(r => { const Icon = statIcons[r]; return <WorkspaceButton className="tw-card tw-stat" key={r} onClick={() => go(r)}><Icon size={19} /><strong>{data.content[r]?.length || 0}</strong><span>{titleCase(r)}</span></WorkspaceButton>; })}
        <WorkspaceButton className="tw-card tw-stat" onClick={() => go("reviews")}><ClipboardCheck size={19} /><strong>{reviewCount}</strong><span>Awaiting your review</span></WorkspaceButton></div>
        <WorkspaceCard className="tw-card"><div className="tw-between"><div><h2>Recent revisions</h2><p>Latest activity in your workspace.</p></div><WorkspaceButton className="tw-secondary" onClick={() => go("history")}>View history</WorkspaceButton></div><RevisionList list={data.revisions.slice(0, 8)} data={data} /></WorkspaceCard></div>}
      {resources.includes(tab as Resource) && (() => { const r = tab as Resource; return <WorkspaceCard className="tw-card"><div className="tw-between"><div><div className="tw-eyebrow">Content</div><h2>{titleCase(r)}</h2></div>{allowed(r + ".create") && <WorkspaceButton onClick={() => open(r)}>Add {r === "blogs" ? "post" : r.slice(0, -1)}</WorkspaceButton>}</div>
        <div className="ws-list-filters"><WorkspaceInput aria-label={"Search " + r} placeholder={"Search " + r + "…"} value={contentSearch} onChange={e => setContentSearch(e.target.value)} /></div>
        {!data.content[r]?.length && <p>No readable records yet.</p>}
        {!!data.content[r]?.length && !data.content[r]?.some(item => (display(item.title) + " " + display(item.category) + " " + display(item.slug)).toLowerCase().includes(contentSearch.toLowerCase().trim())) && <p>No matching records.</p>}
        {!!data.content[r]?.length && <Table className="ws-content-table"><TableHeader><TableRow><TableHead>Title</TableHead><TableHead>Category / URL</TableHead><TableHead className="ws-table-actions">Actions</TableHead></TableRow></TableHeader>
          <TableBody>{(data.content[r] || []).filter(item => (display(item.title) + " " + display(item.category) + " " + display(item.slug)).toLowerCase().includes(contentSearch.toLowerCase().trim())).map(item => <TableRow key={String(item.id)}><TableCell className="ws-table-title"><strong>{display(item.title)}</strong></TableCell><TableCell className="ws-table-category"><span className="ws-mobile-label">Category / URL</span>{display(item.category) || display(item.slug) || String(item.id)}</TableCell><TableCell className="ws-table-actions"><div className="tw-actions">
          {allowed(r + ".update") && <WorkspaceButton className="tw-secondary" onClick={() => open(r, item)}>Edit</WorkspaceButton>}
          {allowed(r + ".delete") && <WorkspaceButton className="tw-danger" onClick={() => setConfirmation({
            title: "Request deletion?", description: "Submit a deletion request for " + display(item.title) + ".", label: "Request deletion", run: () => void deleteRecord(r, item)
          })}>Request delete</WorkspaceButton>}</div></TableCell></TableRow>)}</TableBody></Table>}
      </WorkspaceCard>; })()}
      {tab === "reviews" && <WorkspaceCard className="tw-card"><h2>Review queue</h2><p>Compare the published content with each proposal before approving.</p>
        {data.revisions.filter(r => r.status === "pending" && allowed(r.resource + ".approve") && (data.actor.owner || r.authorId !== data.actor.id)).map(r => <ReviewCard key={r.id} revision={r} data={data} action={action} />)}
        {!reviewCount && <p>No changes await your approval.</p>}</WorkspaceCard>}
      {tab === "history" && <WorkspaceCard className="tw-card"><h2>Revision history</h2><p>Published changes, drafts and review feedback.</p>
        <div className="ws-list-filters"><label>Show status <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>{["all", "draft", "pending", "published", "changes_requested", "rejected"].map(v => <option key={v} value={v}>{titleCase(v)}</option>)}</select></label></div>
        <form className="tw-inline" onSubmit={e => { e.preventDefault(); changePage("", search); }}><WorkspaceLabel>Search titles<WorkspaceInput value={search} maxLength={100} onChange={e => setSearch(e.target.value)} /></WorkspaceLabel><WorkspaceButton>Search</WorkspaceButton></form>
        {data.revisions.filter(r => statusFilter === "all" || r.status === statusFilter).map(r => <div key={r.id} className="tw-history-item"><RevisionList list={[r]} data={data} />
          <div className="tw-actions">
          {r.authorId === data.actor.id && ["draft", "changes_requested"].includes(r.status) && allowed(r.resource + "." + r.operation) && <>
            {r.operation !== "delete" && <WorkspaceButton className="tw-secondary" onClick={() => open(r.resource, r.operation === "update" ? r.before : undefined, r)}>Edit draft</WorkspaceButton>}
            {r.operation === "delete" && r.status === "changes_requested" && <WorkspaceButton className="tw-secondary" onClick={() => void action({ action: "save", resource: r.resource, operation: "delete", revisionId: r.id }, "Draft reopened.")}>Reopen</WorkspaceButton>}
            {r.status === "draft" && allowed(r.resource + ".submit") && <WorkspaceButton onClick={() => void action({ action: "submit", id: r.id }, "Submitted for review.")}>Submit</WorkspaceButton>}</>}
          {r.status === "published" && allowed(r.resource + ".update") && allowed(r.resource + ".submit") && <WorkspaceButton className="tw-secondary" onClick={() => setConfirmation({
            title: "Restore previous version?", description: "This submits the previous version for review.", label: "Request restoration",
            run: () => void action({ action: "restore", id: r.id }, "Restoration submitted for review.")
          })}>Restore previous version</WorkspaceButton>}
          </div></div>)}
      </WorkspaceCard>}
      {tab === "team" && data.actor.owner && <TeamManager notify={notify} presence={presence} presenceAvailable={available} />}
      {tab === "profile" && <Profile data={data} refresh={refresh} notify={notify} />}
      {tab === "activity" && <WorkspaceCard className="tw-card"><h2>Activity log</h2><div className="ws-list-filters"><label>Action <select value={activityFilter} onChange={e => setActivityFilter(e.target.value)}><option value="all">All actions</option>{[...new Set(data.audit.map(a => a.action))].map(a => <option key={a} value={a}>{titleCase(a.replace(/[._]/g, " "))}</option>)}</select></label></div>{data.audit.filter(a => activityFilter === "all" || a.action === activityFilter).map(a => <ActivityEntry key={a.id} event={a} name={data.names[a.actorId] || a.actorId} />)}</WorkspaceCard>}
      </>}
      {["history", "reviews", "activity"].includes(tab) && <div className="tw-actions tw-pagination">
        {currentCursor && <WorkspaceButton className="tw-secondary" onClick={() => changePage("")}>First page</WorkspaceButton>}
        {data.nextCursor && <WorkspaceButton className="tw-secondary" onClick={() => changePage(data.nextCursor!)}>Next page</WorkspaceButton>}
      </div>}
    </div>
    {confirmation && <WorkspaceConfirmDialog open onOpenChange={open => { if (!open) setConfirmation(null); }} title={confirmation.title}
      description={confirmation.description} confirmLabel={confirmation.label} onConfirm={confirmation.run} />}
  </WorkspaceShell>;
}
function RevisionList({ list, data }: { list: Revision[]; data: WorkspaceData }) {
  if (!list.length) return <div className="ws-empty"><span><History size={20} /></span><strong>No revisions yet</strong>
    <p>Saved drafts and submitted changes will appear here.</p></div>;
  return <>{list.map(r => <div className="tw-row" key={r.id}><div><strong>{display(r.proposed.title) || display(r.before.title) || r.recordId}</strong><small>{titleCase(r.resource)} · {titleCase(r.operation)} · {data.names[r.authorId] || "Team member"}</small>
    {r.reviewNote && <small>Review note: {r.reviewNote}</small>}</div><div className="ws-row-meta"><Badge variant="outline" className={"ws-status ws-status-" + r.status}>{titleCase(r.status)}</Badge><small>{dateLabel(r.createdAt)}</small></div></div>)}</>;
}
function ReviewCard({ revision: r, data, action }: { revision: Revision; data: WorkspaceData; action: (body: unknown, message: string) => Promise<void> }) {
  const [note, setNote] = useState("");
  const [rejectOpen, setRejectOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  async function review(decision: "approve" | "changes" | "reject") {
    if (busy) return;
    setBusy(true);
    try {
      await action({ action: "review", id: r.id, version: r.version, decision, note },
        decision === "approve" ? "Changes published." : decision === "reject" ? "Proposal rejected." : "Changes requested.");
    } finally { setBusy(false); }
  }
  return <article className="tw-review"><RevisionList list={[r]} data={data} />
    <ReviewChanges before={r.before} proposed={r.proposed} />
    <WorkspaceLabel>Review note<WorkspaceTextarea value={note} maxLength={2000} onChange={e => setNote(e.target.value)} placeholder="Required when requesting changes or rejecting" /></WorkspaceLabel>
    <div className="tw-actions"><WorkspaceButton disabled={busy} onClick={() => void review("approve")}>Approve & publish</WorkspaceButton>
    <WorkspaceButton className="tw-secondary" disabled={busy || !note.trim()} onClick={() => void review("changes")}>Request changes</WorkspaceButton>
    <WorkspaceButton className="tw-danger" disabled={busy || !note.trim()} onClick={() => setRejectOpen(true)}>Reject proposal</WorkspaceButton></div>
    <WorkspaceConfirmDialog open={rejectOpen} onOpenChange={setRejectOpen} title="Reject this proposal?"
      description="The proposal will leave the review queue and remain in revision history. Published content will stay unchanged."
      confirmLabel="Reject proposal" onConfirm={() => void review("reject")} />
  </article>;
}
function ActivityEntry({ event, name }: { event: WorkspaceData["audit"][number]; name: string }) {
  const [detail, setDetail] = useState<unknown>(undefined);
  const [error, setError] = useState("");
  const labels: Record<string, string> = { login: "Signed in", "profile.updated": "Profile updated", "profile.avatar.updated": "Profile picture updated", "invitation.sent": "Invitation sent", "invitation.accepted": "Invitation accepted", "revision.saved": "Draft saved", "revision.submitted": "Changes submitted", "revision.published": "Changes published", "revision.rejected": "Proposal rejected", "revision.changes_requested": "Changes requested", "revision.restore_requested": "Restoration requested", "member.updated": "Member updated", "role.saved": "Role saved", "role.deleted": "Role deleted", "sessions.revoked": "Sessions revoked", "password.reset.sent": "Password reset sent", "password.changed": "Password changed", "password.reset": "Password reset", "totp.enabled": "Authenticator enabled", "totp.reset": "Authenticator reset", "media.uploaded": "Image uploaded" };
  const readable = (s: string) => s.replace(/[._-]+/g, " ").replace(/\b\w/g, c => c.toUpperCase());
  async function inspect() {
    try { const result = await api<{ detail: unknown }>("activity/" + encodeURIComponent(event.id)); setDetail(result.detail); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not load details."); }
  }
  const hasSubject = Boolean(event.subject);
  return <article className="ws-activity-entry"><div className="ws-activity-heading"><div><strong>{labels[event.action] || readable(event.action)}</strong><small>{name}</small></div><time dateTime={event.createdAt}>{dateLabel(event.createdAt)}</time></div>
    {hasSubject && <><button type="button" className="ws-activity-toggle" onClick={() => detail === undefined ? void inspect() : setDetail(undefined)}>{detail === undefined ? "View details" : "Hide details"}</button>
      {detail !== undefined && <div className="ws-activity-details"><p>Reference <span>{event.subject}</span></p><ActivityDetails value={detail} /></div>}</>}
    {error && <small role="alert">{error}</small>}</article>;
}

function ActivityDetails({ value }: { value: unknown }) {
  if (!value || typeof value !== "object" || !Object.keys(value).length) return <p>No additional details recorded.</p>;
  return <dl className="ws-activity-fields">{Object.entries(value).map(([key, item]) => <div key={key}><dt>{key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/_/g, " ")}</dt><dd>{item && typeof item === "object" ? <ActivityDetails value={item} /> : String(item ?? "—").replace(/<[^>]*>/g, " ")}</dd></div>)}</dl>;
}

function Profile({ data, refresh, notify }: { data: WorkspaceData; refresh: () => Promise<void>; notify: (s: string) => void }) {
  const [name, setName] = useState(data.member?.name || "");
  const [bio, setBio] = useState(data.member?.bio || "");
  const [jobTitle, setTitle] = useState(data.member?.jobTitle || "");
  const [currentPassword, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  async function run(fn: () => Promise<unknown>, message: string) {
    try { await fn(); await refresh(); notify(message); } catch (e) { notify("Error: " + (e instanceof Error ? e.message : "Request failed.")); }
  }
  return <div className="tw-stack"><WorkspaceCard className="tw-card"><h2>Your profile</h2>
    {data.member?.avatar && <img className="tw-avatar" src={data.member.avatar} alt="Profile" />}
    <WorkspaceLabel>Profile image<WorkspaceInput type="file" accept="image/jpeg,image/png,image/webp" onChange={e => { const f = e.target.files?.[0]; if (f) void run(() => upload("avatar", f), "Profile image updated."); }} /></WorkspaceLabel>
    <form className="tw-form" onSubmit={e => { e.preventDefault(); void run(() => api("auth", { action: "profile", name, bio, jobTitle }), "Profile saved."); }}>
      <WorkspaceLabel>Name<WorkspaceInput required maxLength={100} value={name} onChange={e => setName(e.target.value)} /></WorkspaceLabel>
      <WorkspaceLabel>Job title<WorkspaceInput maxLength={100} value={jobTitle} onChange={e => setTitle(e.target.value)} /></WorkspaceLabel>
      <WorkspaceLabel>Bio<WorkspaceTextarea maxLength={1000} value={bio} onChange={e => setBio(e.target.value)} /></WorkspaceLabel><WorkspaceButton>Save profile</WorkspaceButton></form></WorkspaceCard>
    {!data.actor.owner && <Authenticator enabled={Boolean(data.member?.totpEnabled)} refresh={refresh} notify={notify} />}
    {!data.actor.owner && <WorkspaceCard className="tw-card"><h2>Change password</h2><form className="tw-form" onSubmit={e => { e.preventDefault(); void run(async () => { await api("auth", { action: "password", currentPassword, password }); setCurrent(""); setPassword(""); }, "Password changed."); }}>
      <WorkspaceLabel>Current password<WorkspaceInput type="password" autoComplete="current-password" required value={currentPassword} onChange={e => setCurrent(e.target.value)} /></WorkspaceLabel>
      <WorkspaceLabel>New password<WorkspaceInput type="password" autoComplete="new-password" minLength={12} maxLength={128} required value={password} onChange={e => setPassword(e.target.value)} /></WorkspaceLabel><WorkspaceButton>Update password</WorkspaceButton></form></WorkspaceCard>}
  </div>;
}

function Authenticator({ enabled, refresh, notify }: { enabled: boolean; refresh: () => Promise<void>; notify: (s: string) => void }) {
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [setup, setSetup] = useState<{ secret: string; uri: string } | null>(null);
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true);
    try {
      if (!setup) setSetup(await api("totp", { action: "setup", password }));
      else {
        await api("totp", { action: "confirm", password, code });
        setSetup(null); setPassword(""); setCode(""); await refresh(); notify("Authenticator enabled.");
      }
    } catch (err) { notify(err instanceof Error ? err.message : "Authenticator setup failed."); }
    finally { setBusy(false); }
  }
  return <WorkspaceCard className="tw-card"><h2>Authenticator</h2>
    <p>{enabled ? "Two-factor authentication is enabled." : "Enable an authenticator to approve changes securely."}</p>
    {!enabled && <form className="tw-form" onSubmit={submit}>
      <WorkspaceLabel>Current password<WorkspaceInput type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} /></WorkspaceLabel>
      {setup && <><p>Enter this secret in your authenticator or <a href={setup.uri}>open authenticator</a>.</p><code>{setup.secret}</code>
        <WorkspaceLabel>Six-digit code<WorkspaceInput inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={e => setCode(e.target.value)} /></WorkspaceLabel></>}
      <WorkspaceButton disabled={busy}>{setup ? "Confirm authenticator" : "Set up authenticator"}</WorkspaceButton>
      {setup && <WorkspaceButton type="button" className="tw-secondary" onClick={() => { setSetup(null); setCode(""); }}>Cancel</WorkspaceButton>}
    </form>}
  </WorkspaceCard>;
}
