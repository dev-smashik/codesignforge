"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RichTextEditor } from "@/components/admin/rich-text-editor";
import { sanitizeRichTextHtml } from "@/lib/rich-text";

type Post = {
  id: string;
  slug: string;
  title: string;
  description: string;
  tags: string;
  cover: string;
  author: string;
  authorImage: string;
  authorId?: string | null;
  bodyHtml: string;
  published: boolean;
  deletedAt: string | null;
  draftExpiresAt?: string | null;
  seoTitle?: string;
  metaDescription?: string;
  primaryKeyword?: string;
  secondaryKeywords?: string;
  searchIntent?: string;
  reviewer?: string;
  lastReviewedAt?: string | null;
  views?: number;
  createdAt: string;
  updatedAt?: string;
};

type Author = {
  id: string;
  slug: string;
  name: string;
  role: string;
  bio: string;
  image: string;
  website: string;
  socials: unknown;
  _count?: { posts: number };
};

const RETENTION_FALLBACK = 30;

function daysLeftInBin(deletedAt: string, retentionDays: number) {
  const expires = new Date(deletedAt).getTime() + retentionDays * 24 * 60 * 60 * 1000;
  return Math.max(0, Math.ceil((expires - Date.now()) / (24 * 60 * 60 * 1000)));
}

function daysUntil(date: string) {
  return Math.max(0, Math.ceil((new Date(date).getTime() - Date.now()) / (24 * 60 * 60 * 1000)));
}

function hasText(form: { title: string; bodyHtml: string }) {
  return form.title.trim().length > 0 || form.bodyHtml.replace(/<[^>]*>/g, "").trim().length > 0;
}

const emptyForm = {
  slug: "", title: "", description: "", tags: "", cover: "", author: "", authorImage: "", authorId: "",
  bodyHtml: "", published: true, seoTitle: "", metaDescription: "", primaryKeyword: "",
  secondaryKeywords: "", searchIntent: "", reviewer: "", lastReviewedAt: "",
};

const emptyAuthorForm = { name: "", slug: "", role: "", bio: "", image: "", website: "" };

const SEARCH_INTENTS = ["Informational", "Commercial", "Transactional", "Navigational", "Comparison"];

function socialsToText(socials: unknown) {
  if (!Array.isArray(socials)) return "";
  return socials
    .flatMap((item) => {
      if (!item || typeof item !== "object") return [];
      const record = item as Record<string, unknown>;
      const url = String(record.url ?? "").trim();
      if (!url) return [];
      return [`${String(record.label ?? "").trim()} | ${url}`];
    })
    .join("\n");
}

/** "Label | https://url" per line; a bare URL line is accepted too. */
function parseSocialsText(text: string) {
  return text.split("\n").map((line) => line.trim()).filter(Boolean).flatMap((line) => {
    const [first, ...rest] = line.split("|");
    const url = rest.length ? rest.join("|").trim() : first.trim();
    const label = rest.length ? first.trim() : "";
    return url ? [{ label, url }] : [];
  });
}

export function BlogAdminClient() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [deletedPosts, setDeletedPosts] = useState<Post[]>([]);
  const [retentionDays, setRetentionDays] = useState(RETENTION_FALLBACK);
  const [showTrash, setShowTrash] = useState(false);
  const [showDrafts, setShowDrafts] = useState(false);
  const [availableTags, setAvailableTags] = useState<string[]>([]);
  const [authors, setAuthors] = useState<Author[]>([]);
  const [showAuthors, setShowAuthors] = useState(false);
  const [authorForm, setAuthorForm] = useState(emptyAuthorForm);
  const [authorSocialsText, setAuthorSocialsText] = useState("");
  const [editingAuthorId, setEditingAuthorId] = useState<string | null>(null);
  const [authorBusy, setAuthorBusy] = useState(false);
  const [editorSession, setEditorSession] = useState(0);
  const [autosaveState, setAutosaveState] = useState<"idle" | "pending" | "saving" | "saved" | "error">("idle");
  const [editingIsDraft, setEditingIsDraft] = useState(true);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [view, setView] = useState<"list" | "editor">("list");
  const [coverBusy, setCoverBusy] = useState(false);
  const [coverSize, setCoverSize] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/blog");
    if (!res.ok) { setError("Could not load posts. Are you signed in?"); return; }
    const data = await res.json();
    setPosts(data.posts ?? []);
    setDeletedPosts(data.deleted ?? []);
    setRetentionDays(data.retentionDays ?? RETENTION_FALLBACK);
    setAvailableTags(data.availableTags ?? []);
    setAuthors(data.authors ?? []);
  }, []);

  useEffect(() => { load(); }, [load]);

  // Tags may have been edited in the content editor in another tab; refresh
  // the vocabulary when this page regains focus.
  useEffect(() => {
    const refresh = () => { if (document.visibilityState === "visible") void load(); };
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [load]);

  const formRef = useRef(form);
  const editingIdRef = useRef<string | null>(null);
  const baselineRef = useRef(JSON.stringify(emptyForm));
  const autosaveBusy = useRef(false);
  const autosaveQueued = useRef(false);

  useEffect(() => { formRef.current = form; }, [form]);

  const runAutosave = useCallback(async () => {
    const current = formRef.current;
    if (!hasText(current)) return;
    if (autosaveBusy.current) { autosaveQueued.current = true; return; }
    autosaveBusy.current = true;
    setAutosaveState("saving");
    try {
      const res = await fetch("/api/admin/blog/autosave", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...current, id: editingIdRef.current ?? undefined }),
      });
      if (!res.ok) throw new Error("Autosave failed.");
      const data = await res.json();
      if (data.post?.id) {
        editingIdRef.current = data.post.id;
        setEditingId(data.post.id);
      }
      baselineRef.current = JSON.stringify(current);
      setAutosaveState("saved");
    } catch {
      setAutosaveState("error");
      setError("Draft autosave failed. Your text is still in the editor.");
    } finally {
      autosaveBusy.current = false;
      if (autosaveQueued.current) { autosaveQueued.current = false; void runAutosave(); }
    }
  }, []);

  // Debounced autosave: one character is enough to keep the post as a draft.
  useEffect(() => {
    if (view !== "editor" || !editingIsDraft) return;
    if (!hasText(form) || JSON.stringify(form) === baselineRef.current) return;
    setAutosaveState("pending");
    const timer = setTimeout(() => { void runAutosave(); }, 1200);
    return () => clearTimeout(timer);
  }, [form, view, editingIsDraft, runAutosave]);

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(""); setMessage("");
    const url = editingId ? `/api/admin/blog/${editingId}` : "/api/admin/blog";
    const res = await fetch(url, { method: editingId ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { setError(data.error ?? "Save failed."); return; }
    setMessage(editingId ? "Post updated." : "Post created.");
    editingIdRef.current = null;
    baselineRef.current = JSON.stringify(emptyForm);
    setAutosaveState("idle");
    setForm(emptyForm); setEditingId(null); setView("list");
    load();
  }

  function resetForm() {
    editingIdRef.current = null;
    baselineRef.current = JSON.stringify(emptyForm);
    setAutosaveState("idle");
    setEditingId(null);
    setForm(emptyForm);
    setMessage(""); setError("");
  }

  function newPost() {
    resetForm();
    setEditingIsDraft(true);
    setEditorSession((n) => n + 1);
    setView("editor");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function backToList() {
    // Flush anything not yet autosaved before leaving the editor.
    if (view === "editor" && editingIsDraft && hasText(formRef.current) && JSON.stringify(formRef.current) !== baselineRef.current) {
      await runAutosave();
    }
    resetForm();
    setView("list");
    load();
  }

  function edit(post: Post) {
    const loaded = {
      slug: post.slug, title: post.title, description: post.description, tags: post.tags,
      cover: post.cover ?? "", author: post.author ?? "", authorImage: post.authorImage ?? "",
      authorId: post.authorId ?? "", bodyHtml: post.bodyHtml, published: post.published,
      seoTitle: post.seoTitle ?? "", metaDescription: post.metaDescription ?? "",
      primaryKeyword: post.primaryKeyword ?? "", secondaryKeywords: post.secondaryKeywords ?? "",
      searchIntent: post.searchIntent ?? "", reviewer: post.reviewer ?? "",
      lastReviewedAt: post.lastReviewedAt ? post.lastReviewedAt.slice(0, 10) : "",
    };
    editingIdRef.current = post.id;
    baselineRef.current = JSON.stringify(loaded);
    setEditingIsDraft(!post.published);
    setAutosaveState("idle");
    setEditingId(post.id);
    setForm(loaded);
    setEditorSession((n) => n + 1);
    setMessage(""); setError(""); setView("editor");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function remove(post: Post) {
    if (!window.confirm(`Move "${post.title}" to the recycle bin? It will be permanently deleted after ${retentionDays} days.`)) return;
    setBusy(true); setError(""); setMessage("");
    const res = await fetch(`/api/admin/blog/${post.id}`, { method: "DELETE" });
    setBusy(false);
    if (!res.ok) { setError("Delete failed."); return; }
    setMessage(`"${post.title}" moved to the recycle bin. It will be permanently deleted after ${retentionDays} days.`);
    if (editingId === post.id) { setEditingId(null); setForm(emptyForm); }
    load();
  }

  async function restore(post: Post) {
    setBusy(true); setError(""); setMessage("");
    const res = await fetch(`/api/admin/blog/${post.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "restore" }) });
    setBusy(false);
    if (!res.ok) { setError("Restore failed."); return; }
    setMessage(`"${post.title}" restored.`);
    load();
  }

  async function purge(post: Post) {
    if (!window.confirm(`Permanently delete "${post.title}"? This cannot be undone.`)) return;
    setBusy(true); setError(""); setMessage("");
    const res = await fetch(`/api/admin/blog/${post.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "purge" }) });
    setBusy(false);
    if (!res.ok) { setError("Permanent delete failed."); return; }
    setMessage(`"${post.title}" permanently deleted.`);
    load();
  }

  function newAuthor() {
    setEditingAuthorId(null);
    setAuthorForm(emptyAuthorForm);
    setAuthorSocialsText("");
    setMessage(""); setError("");
  }

  function editAuthor(author: Author) {
    setEditingAuthorId(author.id);
    setAuthorForm({ name: author.name, slug: author.slug, role: author.role ?? "", bio: author.bio ?? "", image: author.image ?? "", website: author.website ?? "" });
    setAuthorSocialsText(socialsToText(author.socials));
    setMessage(""); setError("");
  }

  async function saveAuthor(e: React.FormEvent) {
    e.preventDefault();
    setAuthorBusy(true); setError(""); setMessage("");
    const url = editingAuthorId ? `/api/admin/authors/${editingAuthorId}` : "/api/admin/authors";
    const res = await fetch(url, {
      method: editingAuthorId ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...authorForm, socials: parseSocialsText(authorSocialsText) }),
    });
    const data = await res.json().catch(() => ({}));
    setAuthorBusy(false);
    if (!res.ok) { setError(data.error ?? "Author save failed."); return; }
    setMessage(editingAuthorId ? "Author updated." : "Author created.");
    setEditingAuthorId(null); setAuthorForm(emptyAuthorForm); setAuthorSocialsText("");
    load();
  }

  async function deleteAuthor(author: Author) {
    if (!window.confirm(`Delete the author profile "${author.name}"? Their posts stay, but lose the profile link.`)) return;
    setAuthorBusy(true); setError(""); setMessage("");
    const res = await fetch(`/api/admin/authors/${author.id}`, { method: "DELETE" });
    setAuthorBusy(false);
    if (!res.ok) { setError("Author delete failed."); return; }
    setMessage(`Author "${author.name}" deleted.`);
    if (editingAuthorId === author.id) newAuthor();
    load();
  }

  async function uploadAuthorProfileImage(file?: File) {
    if (!file) return;
    setCoverBusy(true); setError("");
    const formData = new FormData(); formData.set("image", file);
    try {
      const res = await fetch("/api/admin/image", { method: "POST", body: formData });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Author image upload failed.");
      setAuthorForm((f) => ({ ...f, image: String(data.src ?? "") }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Author image upload failed.");
    } finally { setCoverBusy(false); }
  }

  async function seed() {
    setBusy(true); setError(""); setMessage("");
    const res = await fetch("/api/admin/blog/seed", { method: "POST" });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { setError(data.error ?? "Seed failed."); return; }
    const skipped = data.skipped ?? 0;
    setMessage(`Imported ${data.created ?? 0} starter article(s) into the database. They are now editable below.${skipped ? ` Skipped ${skipped} article(s) you deleted.` : ""}`);
    load();
  }

  async function uploadCover(file?: File) {
    if (!file) return;
    setCoverBusy(true); setError("");
    const formData = new FormData(); formData.set("image", file);
    try {
      const res = await fetch("/api/admin/image", { method: "POST", body: formData });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Cover upload failed.");
      setCoverSize(""); setForm((f) => ({ ...f, cover: String(data.src ?? "") }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Cover upload failed.");
    } finally { setCoverBusy(false); }
  }

  const selectedTags = useMemo(() => form.tags.split(",").map((t) => t.trim()).filter(Boolean), [form.tags]);
  const toggleTag = (tag: string) => {
    setForm((f) => {
      const current = f.tags.split(",").map((t) => t.trim()).filter(Boolean);
      const next = current.includes(tag) ? current.filter((t) => t !== tag) : [...current, tag];
      return { ...f, tags: next.join(", ") };
    });
  };
  const wordCount = useMemo(() => {
    const text = form.bodyHtml.replace(/<[^>]*>/g, " ").trim();
    return text ? text.split(/\s+/).length : 0;
  }, [form.bodyHtml]);
  const readMinutes = Math.max(1, Math.round(wordCount / 200));
  const filteredPosts = posts.filter((p) =>
    !search.trim() || `${p.title} ${p.slug} ${p.tags}`.toLowerCase().includes(search.trim().toLowerCase()),
  );
  const drafts = posts.filter((p) => !p.published);

  async function uploadAuthorImage(file?: File) {
    if (!file) return;
    setCoverBusy(true); setError("");
    const formData = new FormData(); formData.set("image", file);
    try {
      const res = await fetch("/api/admin/image", { method: "POST", body: formData });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Author image upload failed.");
      setForm((f) => ({ ...f, authorImage: String(data.src ?? "") }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Author image upload failed.");
    } finally { setCoverBusy(false); }
  }

  const inputClass = "w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-ring";
  const labelClass = "block text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-1.5";
  const cardClass = "rounded-2xl border border-border bg-card shadow-sm";

  return (
    <div className="min-h-screen bg-muted/40 text-foreground">
      <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-3 px-4 md:px-8">
          <div className="flex items-center gap-3">
            <div className="grid size-9 place-items-center rounded-lg bg-primary font-bold text-primary-foreground">CF</div>
            <div>
              <p className="text-sm font-semibold leading-tight">Blog manager</p>
              <p className="text-xs text-muted-foreground">Write, publish and organize articles</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <a className="hidden rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-accent sm:inline-flex" href="/admin">← Content editor</a>
            <a className="hidden rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-accent sm:inline-flex" href="/blog" target="_blank" rel="noreferrer">View blog ↗</a>
            <button type="button" onClick={newPost} className="rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:opacity-90">+ Add new blog</button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1280px] space-y-6 p-4 md:p-8">
        {message && <p role="status" className="rounded-xl bg-emerald-100 px-4 py-3 text-sm font-medium text-emerald-900">{message}</p>}
        {error && <p role="alert" className="rounded-xl bg-red-100 px-4 py-3 text-sm font-medium text-red-900">{error}</p>}

        {view === "editor" ? (
        <form id="blog-editor" onSubmit={save} className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          {/* Main writing column */}
          <section className={`${cardClass} space-y-5 p-5 md:p-7`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <button type="button" onClick={() => { void backToList(); }} className="rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium hover:bg-accent">← All posts</button>
                <h1 className="text-lg font-semibold">{editingId ? "Edit article" : "Write a new article"}</h1>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${form.published ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                {form.published ? "Published" : "Draft"}
              </span>
            </div>

            <div>
              <label className={labelClass} htmlFor="blog-title">Title *</label>
              <input
                id="blog-title"
                className="w-full border-b-2 border-border bg-transparent pb-2 text-2xl font-bold tracking-tight outline-none placeholder:text-muted-foreground/60 focus:border-primary md:text-3xl"
                value={form.title}
                onChange={set("title")}
                required
                placeholder="How Much Does UI/UX Design Cost in 2026?"
              />
            </div>

            <div>
              <label className={labelClass} htmlFor="blog-desc">Description (used in cards &amp; Google results)</label>
              <textarea id="blog-desc" className={inputClass} rows={3} value={form.description} onChange={set("description")} placeholder="One or two sentences that summarize the article…" />
              <p className={`mt-1 text-right text-xs ${form.description.length > 160 ? "text-amber-600" : "text-muted-foreground"}`}>{form.description.length}/160 characters recommended</p>
            </div>

            <div>
              <label className={labelClass} htmlFor="blog-body">Article body *</label>
              <RichTextEditor key={editorSession} label="Article body" value={form.bodyHtml} onChange={(html) => setForm((f) => ({ ...f, bodyHtml: html }))} />
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <p>Formatting saves when you click outside the editor. Use <span className="font-mono">{"</>"}</span> for inline code and <span className="font-mono">Code block</span> for multi-line code. Unsafe markup is stripped on save.</p>
                <p>{wordCount.toLocaleString()} words · ~{readMinutes} min read</p>
              </div>
              {form.bodyHtml.trim() && (
                <details className="mt-4 overflow-hidden rounded-xl border border-border bg-white text-neutral-900">
                  <summary className="cursor-pointer bg-neutral-100 px-4 py-2.5 text-sm font-semibold text-neutral-900">Preview (as published)</summary>
                  <div className="blog-article-body max-h-[560px] overflow-y-auto px-5 py-4" dangerouslySetInnerHTML={{ __html: sanitizeRichTextHtml(form.bodyHtml) }} />
                </details>
              )}
              <details className="mt-4 rounded-xl border border-border bg-muted/30 p-4 text-sm">
                <summary className="cursor-pointer font-semibold">Content guidance (optional)</summary>
                <ul className="mt-3 list-disc space-y-1.5 pl-5 text-muted-foreground">
                  <li>Set the search intent in the SEO panel so the article has one clear job.</li>
                  <li>Use descriptive, question-oriented headings where they genuinely help readers.</li>
                  <li>Answer important questions concisely, then explain the details.</li>
                  <li>Define technical concepts the first time they appear.</li>
                  <li>Include practical examples and implementation details.</li>
                  <li>Cite credible references instead of vague claims.</li>
                  <li>Link naturally to relevant services and other articles.</li>
                </ul>
                <p className="mt-3 text-xs text-muted-foreground">Writing guidelines only - nothing here is generated automatically.</p>
              </details>
            </div>
          </section>

          <section className={`${cardClass} space-y-4 p-5 md:p-7`}>
            <div>
              <h2 className="text-lg font-semibold">SEO &amp; editorial</h2>
              <p className="text-xs text-muted-foreground">Optional. Empty fields fall back to the title and description above.</p>
            </div>
            <div>
              <label className={labelClass} htmlFor="blog-seo-title">SEO title override</label>
              <input id="blog-seo-title" className={inputClass} maxLength={120} value={form.seoTitle} onChange={set("seoTitle")} placeholder="Defaults to the article title" />
              <p className={`mt-1 text-right text-xs ${form.seoTitle.length > 60 ? "text-amber-600" : "text-muted-foreground"}`}>{form.seoTitle.length}/60 characters recommended</p>
            </div>
            <div>
              <label className={labelClass} htmlFor="blog-meta-description">Meta description override</label>
              <textarea id="blog-meta-description" className={inputClass} rows={2} maxLength={300} value={form.metaDescription} onChange={set("metaDescription")} placeholder="Defaults to the description above" />
              <p className={`mt-1 text-right text-xs ${form.metaDescription.length > 160 ? "text-amber-600" : "text-muted-foreground"}`}>{form.metaDescription.length}/160 characters recommended</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium">Primary keyword<input className={inputClass} maxLength={100} value={form.primaryKeyword} onChange={set("primaryKeyword")} placeholder="e.g. UX research methods" /></label>
              <label className="block text-sm font-medium">Secondary keywords<input className={inputClass} maxLength={300} value={form.secondaryKeywords} onChange={set("secondaryKeywords")} placeholder="Comma separated" /></label>
              <label className="block text-sm font-medium">Search intent
                <select className={inputClass} value={form.searchIntent} onChange={set("searchIntent")}>
                  <option value="">Not set</option>
                  {SEARCH_INTENTS.map((intent) => <option key={intent} value={intent}>{intent}</option>)}
                </select>
              </label>
              <label className="block text-sm font-medium">Reviewer<input className={inputClass} maxLength={120} value={form.reviewer} onChange={set("reviewer")} placeholder="Only if someone actually reviewed it" /></label>
              <label className="block text-sm font-medium">Last reviewed date<input type="date" className={inputClass} value={form.lastReviewedAt} onChange={set("lastReviewedAt")} /></label>
            </div>
          </section>

          {/* Settings column */}
          <aside className="space-y-4 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto lg:pr-1">
            <section className={`${cardClass} space-y-4 p-5`}>
              <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Publishing</h2>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium">{form.published ? "Published" : "Draft"}</p>
                  <p className="text-xs text-muted-foreground">{form.published ? "Visible on /blog" : "Only visible in admin"}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={form.published}
                  aria-label="Published"
                  onClick={() => setForm((f) => ({ ...f, published: !f.published }))}
                  className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${form.published ? "bg-emerald-500" : "bg-muted-foreground/40"}`}
                >
                  <span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-all ${form.published ? "left-[22px]" : "left-0.5"}`} />
                </button>
              </div>
              <div>
                <label className={labelClass} htmlFor="blog-author-profile">Author profile</label>
                <select id="blog-author-profile" className={inputClass} value={form.authorId} onChange={set("authorId")}>
                  <option value="">No profile - use the name &amp; photo below</option>
                  {authors.map((author) => <option key={author.id} value={author.id}>{author.name}{author.role ? ` - ${author.role}` : ""}</option>)}
                </select>
                <p className="mt-1 text-xs text-muted-foreground">Linked profiles get a public author page and Person schema.</p>
              </div>
              <div>
                <label className={labelClass} htmlFor="blog-author">Author name</label>
                <input id="blog-author" className={inputClass} value={form.author} onChange={set("author")} placeholder="e.g. Smashik Hossain" />
                <p className="mt-1 text-xs text-muted-foreground">Shown as “By …” on the article. Leave empty for Codesign Forge Team.</p>
                <div className="mt-3 flex items-center gap-3">
                  {form.authorImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={form.authorImage} alt="Author preview" className="size-11 shrink-0 rounded-full border border-border object-cover" />
                  ) : (
                    <span className="grid size-11 shrink-0 place-items-center rounded-full bg-muted text-xs font-bold text-muted-foreground" aria-hidden="true">?</span>
                  )}
                  <div className="min-w-0 flex-1">
                    <label className={labelClass} htmlFor="blog-author-image">Author photo (optional, square works best)</label>
                    <input id="blog-author-image" className={`${inputClass} font-mono text-xs`} value={form.authorImage} onChange={set("authorImage")} placeholder="Upload or paste image URL…" />
                  </div>
                </div>
                <div className="mt-2 flex gap-2">
                  <label className="inline-flex flex-1 cursor-pointer items-center justify-center rounded-lg border border-border px-3 py-2 text-xs font-medium hover:bg-accent has-[input:disabled]:opacity-60">
                    {coverBusy ? "Uploading…" : "Upload photo"}
                    <input className="sr-only" type="file" accept="image/png,image/jpeg,image/webp,image/gif" disabled={coverBusy} onChange={(e) => { void uploadAuthorImage(e.currentTarget.files?.[0]); e.currentTarget.value = ""; }} />
                  </label>
                  {form.authorImage && (
                    <button type="button" onClick={() => setForm((f) => ({ ...f, authorImage: "" }))} className="rounded-lg border border-destructive/40 px-3 py-2 text-xs font-medium text-destructive hover:bg-destructive/10">Remove</button>
                  )}
                </div>
              </div>
              {editingIsDraft && autosaveState !== "idle" && (
                <p role="status" className={`text-xs ${autosaveState === "error" ? "text-destructive" : "text-muted-foreground"}`}>
                  {autosaveState === "pending" && "Waiting to autosave…"}
                  {autosaveState === "saving" && "Autosaving draft…"}
                  {autosaveState === "saved" && "Draft autosaved · kept for 30 days"}
                  {autosaveState === "error" && "Autosave failed - text is still in the editor"}
                </p>
              )}
              <button type="submit" className="w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50" disabled={busy}>
                {busy ? "Saving…" : editingId ? "Save changes" : "Create post"}
              </button>
              <div className="flex gap-2">
                {editingId && (
                  <>
                    <button type="button" onClick={() => { void backToList(); }} className="flex-1 rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-accent">Cancel edit</button>
                    <a className="flex-1 rounded-lg border border-border px-3 py-2 text-center text-sm font-medium hover:bg-accent" href={`/blog/${form.slug || editingId}`} target="_blank" rel="noreferrer">View post ↗</a>
                  </>
                )}
              </div>
            </section>

            <section className={`${cardClass} space-y-2 p-5`}>
              <label className={labelClass} htmlFor="blog-slug">URL slug</label>
              <p className="text-sm text-muted-foreground">
                codesignforge.com/blog/<span className="font-mono text-foreground">{form.slug || "auto-from-title"}</span>
              </p>
              <input id="blog-slug" className={`${inputClass} font-mono text-xs`} value={form.slug} onChange={set("slug")} placeholder="how-much-does-ui-ux-design-cost" />
              <p className="text-xs text-muted-foreground">Leave empty to generate from the title.</p>
            </section>

            <section className={`${cardClass} space-y-2 p-5`}>
              <p className={labelClass}>Tags</p>
              {availableTags.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {availableTags.map((tag) => {
                    const active = selectedTags.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        aria-pressed={active}
                        onClick={() => toggleTag(tag)}
                        className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${active ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-accent"}`}
                      >
                        {tag}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">No tags yet. Add them in Content editor → Blog page → Tags.</p>
              )}
              <p className="text-xs text-muted-foreground">Select the tags for this post. The list is managed on the Blog page.</p>
            </section>

            <section className={`${cardClass} space-y-3 p-5`}>
              <label className={labelClass} htmlFor="blog-cover">Cover image</label>
              {form.cover ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={form.cover} alt="Cover preview" className="aspect-video w-full rounded-lg border border-border object-cover" onLoad={(e) => { const { naturalWidth: w, naturalHeight: h } = e.currentTarget; if (w && h) setCoverSize(`${w.toLocaleString()} × ${h.toLocaleString()} px`); }} />
              ) : (
                <p className="grid aspect-video place-items-center rounded-lg border border-dashed border-border text-xs text-muted-foreground">No cover — a branded placeholder is shown</p>
              )}
              <p className="text-xs text-muted-foreground">
                Recommended: <span className="font-semibold text-foreground">1600 × 900 px</span> (16:9, same ratio as cards &amp; hero). Minimum 1200 × 675 px.
                {coverSize && <> Current image: <span className="font-semibold text-foreground">{coverSize}</span>.</>}
              </p>
              <input id="blog-cover" className={`${inputClass} font-mono text-xs`} value={form.cover} onChange={set("cover")} placeholder="https://… or /path/to/image.jpg" />
              <div className="flex gap-2">
                <label className="inline-flex flex-1 cursor-pointer items-center justify-center rounded-lg border border-border px-3 py-2 text-xs font-medium hover:bg-accent has-[input:disabled]:opacity-60">
                  {coverBusy ? "Uploading…" : "Upload image"}
                  <input className="sr-only" type="file" accept="image/png,image/jpeg,image/webp,image/gif" disabled={coverBusy} onChange={(e) => { void uploadCover(e.currentTarget.files?.[0]); e.currentTarget.value = ""; }} />
                </label>
                {form.cover && (
                  <button type="button" onClick={() => { setCoverSize(""); setForm((f) => ({ ...f, cover: "" })); }} className="rounded-lg border border-destructive/40 px-3 py-2 text-xs font-medium text-destructive hover:bg-destructive/10">Remove</button>
                )}
              </div>

            </section>
          </aside>
        </form>
        ) : (
        <>
        {/* Posts list */}
        <section className={`${cardClass} overflow-hidden`}>
          <div className="flex flex-wrap items-center gap-3 border-b border-border p-5">
            <div className="mr-auto">
              <h2 className="text-base font-semibold">All posts ({posts.length})</h2>
              <p className="text-xs text-muted-foreground">{posts.filter((p) => p.published).length} published · {posts.filter((p) => !p.published).length} drafts</p>
            </div>
            <input className={`${inputClass} max-w-xs`} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by title, tag or slug…" aria-label="Search posts" />
            <button type="button" className="rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-accent disabled:opacity-50" onClick={() => setShowAuthors((v) => !v)} aria-expanded={showAuthors}>
              {showAuthors ? "Hide authors" : `Authors (${authors.length})`}
            </button>
            <button type="button" className="rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-accent disabled:opacity-50" onClick={() => setShowDrafts((v) => !v)} aria-expanded={showDrafts}>
              {showDrafts ? "Hide drafts" : `Drafts (${drafts.length})`}
            </button>
            <button type="button" className="rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-accent disabled:opacity-50" onClick={() => setShowTrash((v) => !v)} aria-expanded={showTrash}>
              {showTrash ? "Hide recycle bin" : `Recycle bin (${deletedPosts.length})`}
            </button>
            <button type="button" className="rounded-lg border border-border px-3 py-2 text-sm font-medium hover:bg-accent disabled:opacity-50" onClick={seed} disabled={busy}>
              Import starter articles
            </button>
          </div>

          {posts.length === 0 && (
            <p className="p-5 text-sm text-muted-foreground">
              No posts in the database yet. The 3 starter articles are still served from files — click <strong>Import starter articles</strong> to make them editable here, or write a new post above.
            </p>
          )}
          {posts.length > 0 && filteredPosts.length === 0 && (
            <p className="p-5 text-sm text-muted-foreground">No posts match “{search}”.</p>
          )}

          <ul className="divide-y divide-border">
            {filteredPosts.map((post) => (
              <li key={post.id} className={`flex flex-wrap items-center gap-4 px-5 py-4 transition-colors hover:bg-muted/40 ${editingId === post.id ? "bg-muted/60" : ""}`}>
                {post.cover ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={post.cover} alt="" className="hidden h-14 w-24 shrink-0 rounded-lg border border-border object-cover sm:block" />
                ) : (
                  <span className="hidden h-14 w-24 shrink-0 rounded-lg bg-primary/10 sm:grid sm:place-items-center text-xs font-bold text-primary" aria-hidden="true">CF</span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{post.title}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    <span className="font-mono">/blog/{post.slug}</span> · {new Date(post.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} · {(post.views ?? 0).toLocaleString("en-US")} views
                  </p>
                  {post.description && <p className="mt-0.5 line-clamp-1 text-sm text-muted-foreground">{post.description}</p>}
                </div>
                <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${post.published ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                  {post.published ? "Published" : "Draft"}
                </span>
                <div className="flex flex-none gap-2">
                  <a className="rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium hover:bg-accent" href={`/blog/${post.slug}`} target="_blank" rel="noreferrer">View</a>
                  <button type="button" className="rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium hover:bg-accent" onClick={() => edit(post)}>Edit</button>
                  <button type="button" className="rounded-lg border border-red-300 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50" onClick={() => remove(post)} disabled={busy}>Delete</button>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {showAuthors && (
        <section className={`${cardClass} overflow-hidden`}>
          <div className="border-b border-border p-5">
            <h2 className="text-base font-semibold">Authors ({authors.length})</h2>
            <p className="text-xs text-muted-foreground">Public author profiles. Link a post to a profile from its Publishing panel - only add real credentials and social links.</p>
          </div>

          <form onSubmit={saveAuthor} className="space-y-4 border-b border-border p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">{editingAuthorId ? "Edit author" : "New author"}</h3>
              {editingAuthorId && <button type="button" onClick={newAuthor} className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:bg-accent">Cancel edit</button>}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium">Full name *<input className={inputClass} maxLength={120} value={authorForm.name} onChange={(e) => setAuthorForm((f) => ({ ...f, name: e.target.value }))} required /></label>
              <label className="block text-sm font-medium">URL slug<input className={inputClass} maxLength={120} value={authorForm.slug} onChange={(e) => setAuthorForm((f) => ({ ...f, slug: e.target.value }))} placeholder="auto-from-name" /></label>
              <label className="block text-sm font-medium">Job title / role<input className={inputClass} maxLength={120} value={authorForm.role} onChange={(e) => setAuthorForm((f) => ({ ...f, role: e.target.value }))} placeholder="e.g. Product Designer" /></label>
              <label className="block text-sm font-medium">Website<input className={inputClass} maxLength={500} value={authorForm.website} onChange={(e) => setAuthorForm((f) => ({ ...f, website: e.target.value }))} placeholder="https://…" /></label>
            </div>
            <label className="block text-sm font-medium">Professional biography<textarea className={inputClass} rows={3} maxLength={2000} value={authorForm.bio} onChange={(e) => setAuthorForm((f) => ({ ...f, bio: e.target.value }))} placeholder="Short, factual bio - no invented credentials." /></label>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="mb-1.5 text-sm font-medium">Profile image</p>
                <div className="flex items-center gap-3">
                  {authorForm.image
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={authorForm.image} alt="Author preview" className="size-11 shrink-0 rounded-full border border-border object-cover" />
                    : <span className="grid size-11 shrink-0 place-items-center rounded-full bg-muted text-xs font-bold text-muted-foreground" aria-hidden="true">?</span>}
                  <label className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-border px-3 py-2 text-xs font-medium hover:bg-accent has-[input:disabled]:opacity-60">
                    {coverBusy ? "Uploading…" : "Upload photo"}
                    <input className="sr-only" type="file" accept="image/png,image/jpeg,image/webp,image/gif" disabled={coverBusy} onChange={(e) => { void uploadAuthorProfileImage(e.currentTarget.files?.[0]); e.currentTarget.value = ""; }} />
                  </label>
                  {authorForm.image && <button type="button" onClick={() => setAuthorForm((f) => ({ ...f, image: "" }))} className="rounded-lg border border-destructive/40 px-3 py-2 text-xs font-medium text-destructive hover:bg-destructive/10">Remove</button>}
                </div>
              </div>
              <label className="block text-sm font-medium">Social profiles (one per line: <span className="font-mono text-xs">Label | https://…</span>)<textarea className={inputClass} rows={3} value={authorSocialsText} onChange={(e) => setAuthorSocialsText(e.target.value)} placeholder={"LinkedIn | https://linkedin.com/in/…"} /></label>
            </div>
            <button type="submit" disabled={authorBusy} className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50">{authorBusy ? "Saving…" : editingAuthorId ? "Save author" : "Create author"}</button>
          </form>

          {authors.length === 0 ? (
            <p className="p-5 text-sm text-muted-foreground">No author profiles yet.</p>
          ) : (
            <ul className="divide-y divide-border">
              {authors.map((author) => (
                <li key={author.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                  {author.image
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={author.image} alt="" className="size-10 shrink-0 rounded-full border border-border object-cover" />
                    : <span className="grid size-10 shrink-0 place-items-center rounded-full bg-muted text-xs font-bold text-muted-foreground" aria-hidden="true">{author.name.slice(0, 2).toUpperCase()}</span>}
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{author.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{author.role || "No role"} · <span className="font-mono">/authors/{author.slug}</span> · {author._count?.posts ?? 0} post(s)</p>
                  </div>
                  <div className="flex flex-none gap-2">
                    <button type="button" className="rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium hover:bg-accent" onClick={() => editAuthor(author)}>Edit</button>
                    <button type="button" className="rounded-lg border border-red-300 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50" onClick={() => deleteAuthor(author)} disabled={authorBusy}>Delete</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
        )}

        {showDrafts && (
        <section className={`${cardClass} overflow-hidden`}>
          <div className="border-b border-border p-5">
            <h2 className="text-base font-semibold">Drafts ({drafts.length})</h2>
            <p className="text-xs text-muted-foreground">Unfinished posts are autosaved here. Autosaved drafts are kept for 30 days; open one to continue writing.</p>
          </div>
          {drafts.length === 0 ? (
            <p className="p-5 text-sm text-muted-foreground">No drafts yet. Start writing a new post and it will be saved here automatically.</p>
          ) : (
            <ul className="divide-y divide-border">
              {drafts.map((post) => (
                <li key={post.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{post.title || "Untitled draft"}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      <span className="font-mono">/blog/{post.slug}</span> · saved {new Date(post.updatedAt ?? post.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                    </p>
                  </div>
                  {post.draftExpiresAt && (
                    <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">
                      {daysUntil(post.draftExpiresAt)} day(s) left
                    </span>
                  )}
                  <div className="flex flex-none gap-2">
                    <button type="button" className="rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium hover:bg-accent" onClick={() => edit(post)}>Edit draft</button>
                    <button type="button" className="rounded-lg border border-red-300 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50" onClick={() => remove(post)} disabled={busy}>Delete</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
        )}

        {showTrash && (
        <section className={`${cardClass} overflow-hidden`}>
          <div className="border-b border-border p-5">
            <h2 className="text-base font-semibold">Recycle bin ({deletedPosts.length})</h2>
            <p className="text-xs text-muted-foreground">Deleted posts are kept for {retentionDays} days, then permanently deleted automatically. Restore one to bring it back.</p>
          </div>
          {deletedPosts.length === 0 ? (
            <p className="p-5 text-sm text-muted-foreground">The recycle bin is empty.</p>
          ) : (
            <ul className="divide-y divide-border">
              {deletedPosts.map((post) => (
                <li key={post.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{post.title}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      <span className="font-mono">/blog/{post.slug}</span>
                      {post.deletedAt && <> · deleted {new Date(post.deletedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</>}
                    </p>
                  </div>
                  <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">
                    {post.deletedAt ? `${daysLeftInBin(post.deletedAt, retentionDays)} day(s) left` : ""}
                  </span>
                  <div className="flex flex-none gap-2">
                    <button type="button" className="rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium hover:bg-accent disabled:opacity-50" onClick={() => restore(post)} disabled={busy}>Restore</button>
                    <button type="button" className="rounded-lg border border-red-300 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50" onClick={() => purge(post)} disabled={busy}>Delete forever</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
        )}
        </>
        )}
      </main>
    </div>
  );
}
