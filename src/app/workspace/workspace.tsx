"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { WorkspaceAuth } from "./auth";
import { TeamManager } from "./team-manager";
import { ContentEditor } from "./content-editor";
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
  const page = useRef({ view: "history", cursor: "", search: "" });
  const [currentCursor, setCurrentCursor] = useState("");
  const requestId = useRef(0);
  const [search, setSearch] = useState("");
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
    catch (e) { notify(e instanceof Error ? e.message : "Request failed."); }
  }
  async function deleteRecord(resource: Resource, record: RecordData) {
    if (!window.confirm("Request deletion of " + display(record.title) + "?")) return;
    try {
      const result = await api<{ revision: Revision }>("revisions", { action: "save", resource, operation: "delete", recordId: record.id });
      if (allowed(resource + ".submit")) await api("revisions", { action: "submit", id: result.revision.id });
      await refresh(); notify(allowed(resource + ".submit") ? "Deletion submitted for review." : "Deletion saved as draft.");
    } catch (e) { notify(e instanceof Error ? e.message : "Request failed."); }
  }
  async function logout() {
    try {
      if (data?.actor.owner) { window.location.href = "/admin"; return; }
      await api("auth", { action: "logout" }); setData(null); setEditor(null); setTab("overview"); notify("");
    } catch (e) { notify(e instanceof Error ? e.message : "Sign out failed."); }
  }
  if (loading) return <main className="tw"><p>Loading workspace…</p></main>;
  if (error) return <main className="tw"><div className="tw-card"><h1>Workspace unavailable</h1><p role="alert">{error}</p><button onClick={() => { setLoading(true); load().catch(e => setError(e.message)).finally(() => setLoading(false)); }}>Retry</button></div></main>;
  if (!data || linkMode) return <main className="tw"><WorkspaceAuth mode={linkMode} token={token} onLogin={() => { setLinkMode(undefined); setLoading(true); load().catch(e => setError(e.message)).finally(() => setLoading(false)); }} /></main>;
  const reviewCount = data.reviewCount;
  const tabs = ["overview", ...resources.filter(r => allowed(r + ".read") || allowed(r + ".create")), "reviews", "history", ...(data.actor.owner ? ["team"] : []), "profile", ...(data.actor.owner ? ["activity"] : [])];
  const open = (resource: Resource, record?: RecordData, revision?: Revision) => setEditor({ resource, record, revision, key: crypto.randomUUID() });
  const go = (t: string) => {
    setCurrentCursor("");
    setTab(t); setEditor(null); setNotice(""); setSearch("");
    page.current = { view: t === "reviews" || t === "activity" ? t : "history", cursor: "", search: "" };
    void load().catch(e => notify(e.message));
  };
  const changePage = (cursor: string, query = page.current.search) => {
    setCurrentCursor(cursor);
    page.current = { ...page.current, cursor, search: query };
    void load().catch(e => notify(e.message));
  };
  return <main className="tw"><header className="tw-header"><div><div className="tw-eyebrow">Codesign Forge</div><h1>Team workspace</h1></div>
    <div className="tw-actions"><span>{data.member?.name || data.actor.name}</span>{data.actor.owner && <><a className="tw-secondary" href="/admin">Main admin</a><button className="tw-secondary" onClick={async () => {
      if (!window.confirm("Sign out of the main admin to switch accounts?")) return;
      try { await api("auth", { action: "switch" }); setData(null); setTab("overview"); setEditor(null); }
      catch (e) { notify(e instanceof Error ? e.message : "Could not switch accounts."); }
    }}>Switch account</button></>}<button className="tw-secondary" onClick={logout}>{data.actor.owner ? "Admin home" : "Sign out"}</button></div></header>
    <div className="tw-layout"><nav className="tw-nav" aria-label="Workspace sections">{tabs.map(t => <button key={t} className={tab === t ? "tw-active" : ""} onClick={() => go(t)}>{titleCase(t)}{t === "reviews" && reviewCount > 0 ? " (" + reviewCount + ")" : ""}</button>)}</nav>
    <div className="tw-main">
      {data.actor.needsAuthenticator && tab !== "profile" && <div className="tw-notice"><span>Enable an authenticator to use your approval permissions.</span><button className="tw-secondary" onClick={() => go("profile")}>Set up</button></div>}
      {notice && <div className="tw-notice" role="status"><span>{notice}</span><button className="tw-link" onClick={() => setNotice("")}>Dismiss</button></div>}
      {editor ? <ContentEditor key={editor.key} resource={editor.resource} record={editor.record} revision={editor.revision} canSubmit={allowed(editor.resource + ".submit")} onClose={() => setEditor(null)} onSaved={refresh} notify={notify} /> :
      <>
      {tab === "overview" && <div className="tw-stack"><section className="tw-card"><div className="tw-eyebrow">Workspace</div><h2>Content overview</h2><p>Manage assigned content, submit changes for review and follow their status here.</p></section>
        <div className="tw-stats">{resources.filter(r => allowed(r + ".read")).map(r => <button className="tw-card tw-stat" key={r} onClick={() => go(r)}><strong>{data.content[r]?.length || 0}</strong><span>{titleCase(r)}</span></button>)}
        <button className="tw-card tw-stat" onClick={() => go("reviews")}><strong>{reviewCount}</strong><span>Awaiting your review</span></button></div>
        <section className="tw-card"><h2>Recent revisions</h2><RevisionList list={data.revisions.slice(0, 8)} data={data} /></section></div>}
      {resources.includes(tab as Resource) && (() => { const r = tab as Resource; return <section className="tw-card"><div className="tw-between"><div><div className="tw-eyebrow">Content</div><h2>{titleCase(r)}</h2></div>{allowed(r + ".create") && <button onClick={() => open(r)}>Add {r === "blogs" ? "post" : r.slice(0, -1)}</button>}</div>
        {!data.content[r]?.length && <p>No readable records yet.</p>}
        {(data.content[r] || []).map(item => <div className="tw-row" key={String(item.id)}><div><strong>{display(item.title)}</strong><small>{display(item.category) || display(item.slug) || String(item.id)}</small></div><div className="tw-actions">
          {allowed(r + ".update") && <button className="tw-secondary" onClick={() => open(r, item)}>Edit</button>}
          {allowed(r + ".delete") && <button className="tw-danger" onClick={() => void deleteRecord(r, item)}>Request delete</button>}</div></div>)}
      </section>; })()}
      {tab === "reviews" && <section className="tw-card"><h2>Review queue</h2><p>Compare the published content with each proposal before approving.</p>
        {data.revisions.filter(r => r.status === "pending" && allowed(r.resource + ".approve") && (data.actor.owner || r.authorId !== data.actor.id)).map(r => <ReviewCard key={r.id} revision={r} data={data} action={action} />)}
        {!reviewCount && <p>No changes await your approval.</p>}</section>}
      {tab === "history" && <section className="tw-card"><h2>Revision history</h2><p>Published changes, drafts and review feedback.</p>
        <form className="tw-inline" onSubmit={e => { e.preventDefault(); changePage("", search); }}><label>Search titles<input value={search} maxLength={100} onChange={e => setSearch(e.target.value)} /></label><button>Search</button></form>
        {data.revisions.map(r => <div key={r.id} className="tw-history-item"><RevisionList list={[r]} data={data} />
          <div className="tw-actions">
          {r.authorId === data.actor.id && ["draft", "changes_requested"].includes(r.status) && allowed(r.resource + "." + r.operation) && <>
            {r.operation !== "delete" && <button className="tw-secondary" onClick={() => open(r.resource, r.operation === "update" ? r.before : undefined, r)}>Edit draft</button>}
            {r.operation === "delete" && r.status === "changes_requested" && <button className="tw-secondary" onClick={() => void action({ action: "save", resource: r.resource, operation: "delete", revisionId: r.id }, "Draft reopened.")}>Reopen</button>}
            {r.status === "draft" && allowed(r.resource + ".submit") && <button onClick={() => void action({ action: "submit", id: r.id }, "Submitted for review.")}>Submit</button>}</>}
          {r.status === "published" && allowed(r.resource + ".update") && allowed(r.resource + ".submit") && <button className="tw-secondary" onClick={() => { if (window.confirm("Request restoration of the previous version?")) void action({ action: "restore", id: r.id }, "Restoration submitted for review."); }}>Restore previous version</button>}
          </div></div>)}
      </section>}
      {tab === "team" && data.actor.owner && <TeamManager notify={notify} />}
      {tab === "profile" && <Profile data={data} refresh={refresh} notify={notify} />}
      {tab === "activity" && <section className="tw-card"><h2>Activity log</h2>{data.audit.map(a => <ActivityEntry key={a.id} event={a} name={data.names[a.actorId] || a.actorId} />)}</section>}
      </>}
      {["history", "reviews", "activity"].includes(tab) && <div className="tw-actions tw-pagination">
        {currentCursor && <button className="tw-secondary" onClick={() => changePage("")}>First page</button>}
        {data.nextCursor && <button className="tw-secondary" onClick={() => changePage(data.nextCursor!)}>Next page</button>}
      </div>}
    </div></div>
  </main>;
}
function RevisionList({ list, data }: { list: Revision[]; data: WorkspaceData }) {
  if (!list.length) return <p>No revisions yet.</p>;
  return <>{list.map(r => <div className="tw-row" key={r.id}><div><strong>{display(r.proposed.title) || display(r.before.title) || r.recordId}</strong><small>{titleCase(r.resource)} · {titleCase(r.operation)} · {data.names[r.authorId] || "Team member"}</small>
    {r.reviewNote && <small>Review note: {r.reviewNote}</small>}</div><div><span className="tw-badge">{titleCase(r.status)}</span><small>{dateLabel(r.createdAt)}</small></div></div>)}</>;
}
function ReviewCard({ revision: r, data, action }: { revision: Revision; data: WorkspaceData; action: (body: unknown, message: string) => Promise<void> }) {
  const [note, setNote] = useState("");
  const flatten = (value: unknown, path = "", out: Record<string, unknown> = {}) => {
    if (Array.isArray(value)) value.forEach((v, i) => flatten(v, path + "[" + i + "]", out));
    else if (value && typeof value === "object") Object.entries(value).forEach(([k, v]) => flatten(v, path ? path + "." + k : k, out));
    else out[path] = value;
    return out;
  };
  const before = flatten(r.before), after = flatten(r.proposed);
  const changed = [...new Set([...Object.keys(before), ...Object.keys(after)])].filter(k => JSON.stringify(before[k]) !== JSON.stringify(after[k]));
  const value = (v: unknown) => typeof v === "string" ? v : v === undefined ? "—" : JSON.stringify(v);
  return <article className="tw-review"><RevisionList list={[r]} data={data} />
    <details><summary>Compare changed fields ({changed.length})</summary>{changed.map(k => <div className="tw-diff" key={k}><strong>{k}</strong><div className="tw-compare">
      <div><small>Published before</small><pre>{value(before[k])}</pre></div><div><small>Proposed</small><pre>{value(after[k])}</pre>
      {typeof after[k] === "string" && /^\/(?:api\/(?:media\/images|team\/assets)\/|assets\/)/.test(after[k] as string) && <img className="tw-preview" src={after[k] as string} alt="Proposed image" />}</div>
    </div></div>)}</details>
    <label>Review note<textarea value={note} maxLength={2000} onChange={e => setNote(e.target.value)} placeholder="Required when requesting changes" /></label>
    <div className="tw-actions"><button onClick={() => void action({ action: "review", id: r.id, version: r.version, decision: "approve", note }, "Changes published.")}>Approve & publish</button>
    <button className="tw-secondary" disabled={!note.trim()} onClick={() => void action({ action: "review", id: r.id, version: r.version, decision: "changes", note }, "Changes requested.")}>Request changes</button></div>
  </article>;
}
function ActivityEntry({ event, name }: { event: WorkspaceData["audit"][number]; name: string }) {
  const [detail, setDetail] = useState<unknown>(undefined);
  const [error, setError] = useState("");
  async function inspect() {
    try { const result = await api<{ detail: unknown }>("activity/" + encodeURIComponent(event.id)); setDetail(result.detail); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not load details."); }
  }
  return <div className="tw-row"><div><strong>{event.action}</strong><small>{name} · {event.subject}</small>
    {detail === undefined ? <button className="tw-secondary" onClick={() => void inspect()}>View details</button> :
      <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", maxHeight: 360, overflow: "auto" }}>{JSON.stringify(detail, null, 2)}</pre>}
    {error && <small role="alert">{error}</small>}</div><small>{dateLabel(event.createdAt)}</small></div>;
}

function Profile({ data, refresh, notify }: { data: WorkspaceData; refresh: () => Promise<void>; notify: (s: string) => void }) {
  const [name, setName] = useState(data.member?.name || "");
  const [bio, setBio] = useState(data.member?.bio || "");
  const [jobTitle, setTitle] = useState(data.member?.jobTitle || "");
  const [currentPassword, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  async function run(fn: () => Promise<unknown>, message: string) {
    try { await fn(); await refresh(); notify(message); } catch (e) { notify(e instanceof Error ? e.message : "Request failed."); }
  }
  return <div className="tw-stack"><section className="tw-card"><h2>Your profile</h2>
    {data.member?.avatar && <img className="tw-avatar" src={data.member.avatar} alt="Profile" />}
    <label>Profile image<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => { const f = e.target.files?.[0]; if (f) void run(() => upload("avatar", f), "Profile image updated."); }} /></label>
    <form className="tw-form" onSubmit={e => { e.preventDefault(); void run(() => api("auth", { action: "profile", name, bio, jobTitle }), "Profile saved."); }}>
      <label>Name<input required maxLength={100} value={name} onChange={e => setName(e.target.value)} /></label>
      <label>Job title<input maxLength={100} value={jobTitle} onChange={e => setTitle(e.target.value)} /></label>
      <label>Bio<textarea maxLength={1000} value={bio} onChange={e => setBio(e.target.value)} /></label><button>Save profile</button></form></section>
    {!data.actor.owner && <Authenticator enabled={Boolean(data.member?.totpEnabled)} refresh={refresh} notify={notify} />}
    {!data.actor.owner && <section className="tw-card"><h2>Change password</h2><form className="tw-form" onSubmit={e => { e.preventDefault(); void run(async () => { await api("auth", { action: "password", currentPassword, password }); setCurrent(""); setPassword(""); }, "Password changed."); }}>
      <label>Current password<input type="password" autoComplete="current-password" required value={currentPassword} onChange={e => setCurrent(e.target.value)} /></label>
      <label>New password<input type="password" autoComplete="new-password" minLength={12} maxLength={128} required value={password} onChange={e => setPassword(e.target.value)} /></label><button>Update password</button></form></section>}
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
  return <section className="tw-card"><h2>Authenticator</h2>
    <p>{enabled ? "Two-factor authentication is enabled." : "Enable an authenticator to approve changes securely."}</p>
    {!enabled && <form className="tw-form" onSubmit={submit}>
      <label>Current password<input type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} /></label>
      {setup && <><p>Enter this secret in your authenticator or <a href={setup.uri}>open authenticator</a>.</p><code>{setup.secret}</code>
        <label>Six-digit code<input inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={e => setCode(e.target.value)} /></label></>}
      <button disabled={busy}>{setup ? "Confirm authenticator" : "Set up authenticator"}</button>
      {setup && <button type="button" className="tw-secondary" onClick={() => { setSetup(null); setCode(""); }}>Cancel</button>}
    </form>}
  </section>;
}
