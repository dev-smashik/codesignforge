"use client";

import { useCallback, useEffect, useState } from "react";
import { RichTextEditor } from "@/components/admin/rich-text-editor";
import { sanitizeRichTextHtml } from "@/lib/rich-text";

type Post = {
  id: string;
  slug: string;
  title: string;
  description: string;
  tags: string;
  cover: string;
  bodyHtml: string;
  published: boolean;
  createdAt: string;
};

const emptyForm = { slug: "", title: "", description: "", tags: "", cover: "", bodyHtml: "", published: true };

export function BlogAdminClient() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/blog");
    if (!res.ok) { setError("Could not load posts. Are you signed in?"); return; }
    const data = await res.json();
    setPosts(data.posts ?? []);
  }, []);

  useEffect(() => { load(); }, [load]);

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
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
    setForm(emptyForm); setEditingId(null);
    load();
  }

  function edit(post: Post) {
    setEditingId(post.id);
    setForm({ slug: post.slug, title: post.title, description: post.description, tags: post.tags, cover: post.cover ?? "", bodyHtml: post.bodyHtml, published: post.published });
    setMessage(""); setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function remove(post: Post) {
    if (!window.confirm(`Delete "${post.title}"? This cannot be undone.`)) return;
    setBusy(true);
    const res = await fetch(`/api/admin/blog/${post.id}`, { method: "DELETE" });
    setBusy(false);
    if (!res.ok) { setError("Delete failed."); return; }
    if (editingId === post.id) { setEditingId(null); setForm(emptyForm); }
    load();
  }

  async function seed() {
    setBusy(true); setError(""); setMessage("");
    const res = await fetch("/api/admin/blog/seed", { method: "POST" });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { setError(data.error ?? "Seed failed."); return; }
    setMessage(`Imported ${data.created ?? 0} starter article(s) into the database. They are now editable below.`);
    load();
  }

  const [coverBusy, setCoverBusy] = useState(false);
  async function uploadCover(file?: File) {
    if (!file) return;
    setCoverBusy(true); setError("");
    const formData = new FormData(); formData.set("image", file);
    try {
      const res = await fetch("/api/admin/image", { method: "POST", body: formData });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Cover upload failed.");
      setForm((f) => ({ ...f, cover: String(data.src ?? "") }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Cover upload failed.");
    } finally { setCoverBusy(false); }
  }

  const inputClass = "w-full rounded-md border border-border bg-background px-3 py-2 text-sm";
  const labelClass = "block text-xs font-semibold text-muted-foreground mb-1";

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border bg-background/90 px-4 backdrop-blur md:px-8">
        <div className="flex items-center gap-3">
          <div className="grid size-9 place-items-center rounded-lg bg-primary font-bold text-primary-foreground">CF</div>
          <div><p className="text-sm font-semibold">Blog posts</p><p className="text-xs text-muted-foreground">Create, edit, publish &amp; delete articles</p></div>
        </div>
        <div className="flex items-center gap-2">
          <a className="rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-accent" href="/admin">← Content editor</a>
          <a className="rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-accent" href="/blog" target="_blank" rel="noreferrer">View blog ↗</a>
        </div>
      </header>

      <main className="mx-auto grid max-w-[1200px] gap-6 p-4 md:grid-cols-[1fr_380px] md:p-8">
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h1 className="text-lg font-semibold">Published &amp; draft posts ({posts.length})</h1>
            <input className={`${inputClass} max-w-xs`} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search posts…" aria-label="Search posts" />
            <button type="button" className="rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-accent disabled:opacity-50" onClick={seed} disabled={busy}>
              Import starter articles
            </button>
          </div>
          {message && <p className="rounded-md bg-green-100 px-3 py-2 text-sm text-green-900">{message}</p>}
          {error && <p className="rounded-md bg-red-100 px-3 py-2 text-sm text-red-900">{error}</p>}
          {posts.length === 0 && (
            <p className="rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground">
              No posts in the database yet. The 3 starter articles are still served from files — click <strong>Import starter articles</strong> to make them editable here, or create a new post with the form.
            </p>
          )}
          {posts.filter((p) => !search.trim() || `${p.title} ${p.slug} ${p.tags}`.toLowerCase().includes(search.trim().toLowerCase())).map((post) => (
            <article key={post.id} className="rounded-lg border border-border bg-card p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-semibold">{post.title}</h2>
                  <p className="text-xs text-muted-foreground">/blog/{post.slug} · {new Date(post.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} · {post.published ? "Published" : "Draft"}</p>
                  {post.description && <p className="mt-1 text-sm text-muted-foreground">{post.description}</p>}
                </div>
                <div className="flex flex-none gap-2">
                  <a className="rounded-md border border-border px-2 py-1 text-xs hover:bg-accent" href={`/blog/${post.slug}`} target="_blank" rel="noreferrer">View</a>
                  <button type="button" className="rounded-md border border-border px-2 py-1 text-xs hover:bg-accent" onClick={() => edit(post)}>Edit</button>
                  <button type="button" className="rounded-md border border-red-300 px-2 py-1 text-xs text-red-700 hover:bg-red-50 disabled:opacity-50" onClick={() => remove(post)} disabled={busy}>Delete</button>
                </div>
              </div>
            </article>
          ))}
        </section>

        <form onSubmit={save} className="h-fit space-y-4 rounded-lg border border-border bg-card p-4 md:sticky md:top-24">
          <h2 className="font-semibold">{editingId ? "Edit post" : "New post"}</h2>
          <div><label className={labelClass} htmlFor="blog-title">Title *</label><input id="blog-title" className={inputClass} value={form.title} onChange={set("title")} required placeholder="How Much Does UI/UX Design Cost in 2026?" /></div>
          <div><label className={labelClass} htmlFor="blog-slug">URL slug (leave empty to auto-generate from title)</label><input id="blog-slug" className={inputClass} value={form.slug} onChange={set("slug")} placeholder="how-much-does-ui-ux-design-cost" /></div>
          <div><label className={labelClass} htmlFor="blog-desc">Meta description (SEO)</label><textarea id="blog-desc" className={inputClass} rows={3} value={form.description} onChange={set("description")} placeholder="One or two sentences shown in Google results…" /></div>
          <div><label className={labelClass} htmlFor="blog-tags">Tags (comma separated)</label><input id="blog-tags" className={inputClass} value={form.tags} onChange={set("tags")} placeholder="UI/UX Design, Pricing" /></div>
          <div><label className={labelClass} htmlFor="blog-cover">Cover image URL or path (optional)</label><input id="blog-cover" className={inputClass} value={form.cover} onChange={set("cover")} placeholder="/blog/covers/my-post.svg or https://…" />
            <div className="mt-2 flex items-center gap-3">
              <label className="inline-flex cursor-pointer items-center rounded-md border border-border px-3 py-2 text-xs font-medium hover:bg-accent has-[input:disabled]:opacity-60">{coverBusy ? "Uploading…" : "Upload cover image"}<input className="sr-only" type="file" accept="image/png,image/jpeg,image/webp,image/gif" disabled={coverBusy} onChange={(e) => { void uploadCover(e.currentTarget.files?.[0]); e.currentTarget.value = ""; }} /></label>
              {form.cover && <img src={form.cover} alt="Cover preview" className="h-12 w-20 rounded object-cover" />}
            </div></div>
          <div>
            <label className={labelClass} htmlFor="blog-body">Article body *</label>
            <RichTextEditor key={editingId ?? "new"} label="Article body" value={form.bodyHtml} onChange={(html) => setForm((f) => ({ ...f, bodyHtml: html }))} />
            <p className="mt-1 text-xs text-muted-foreground">Formatting saves when you click outside the editor. Scripts and unsafe markup are stripped on save.</p>
            {form.bodyHtml.trim() && (
              <details className="mt-3 rounded-lg border border-border">
                <summary className="cursor-pointer px-3 py-2 text-xs font-semibold">Preview (as published)</summary>
                <div className="blog-article-body px-4 pb-4" dangerouslySetInnerHTML={{ __html: sanitizeRichTextHtml(form.bodyHtml) }} />
              </details>
            )}
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.published} onChange={(e) => setForm((f) => ({ ...f, published: e.target.checked }))} /> Published (visible on /blog)</label>
          <div className="flex gap-2">
            <button type="submit" className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50" disabled={busy}>{busy ? "Saving…" : editingId ? "Save changes" : "Create post"}</button>
            {editingId && <button type="button" className="rounded-md border border-border px-4 py-2 text-sm hover:bg-accent" onClick={() => { setEditingId(null); setForm(emptyForm); }}>Cancel edit</button>}
          </div>
        </form>
      </main>
    </div>
  );
}
