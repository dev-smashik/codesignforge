"use client";

import { useEffect, useRef, useState } from "react";
import { AlignCenter, AlignLeft, AlignRight, Bold, Code, Eraser, Heading2, Heading3, Image, Italic, Link, List, ListOrdered, Pilcrow, Quote, Redo2, Strikethrough, Table, Type, Underline, Undo2, WrapText, X, ImagePlus, FileCode2, Palette, type LucideIcon } from "lucide-react";
import "./rich-text-editor.css";

const toolbarIcons: Record<string, LucideIcon> = {
  B: Bold, I: Italic, U: Underline, "S̶": Strikethrough, Paragraph: Pilcrow, H2: Heading2, H3: Heading3,
  "• List": List, "1. List": ListOrdered, Quote, "Align left": AlignLeft, Center: AlignCenter,
  "Align right": AlignRight, Undo: Undo2, Redo: Redo2, "Clear format": Eraser,
};

function ToolbarLabel({ icon: Icon, children }: { icon: LucideIcon; children: React.ReactNode }) {
  return <><Icon aria-hidden="true" className="rte-mobile-icon" /><span className="rte-desktop-label">{children}</span></>;
}

async function readApiPayload(response: Response): Promise<{ [key: string]: unknown }> {
  const text = await response.text();
  try {
    const parsed: unknown = JSON.parse(text);
    return parsed && typeof parsed === "object" ? parsed as { [key: string]: unknown } : { value: parsed };
  } catch {
    const detail = text.trim().replace(/\s+/g, " ").slice(0, 200);
    return { error: `Request failed (HTTP ${response.status}${response.statusText ? ` ${response.statusText}` : ""})${detail ? `: ${detail}` : "."}` };
  }
}
function payloadError(payload: { [key: string]: unknown }, fallback: string) {
  return typeof payload.error === "string" ? payload.error : fallback;
}

export function RichTextEditor({ value, onChange, label = "Rich text editor", variant = "default", teamResource, compact = false }: { value: string; onChange: (value: string) => void; label?: string; variant?: "default" | "policy"; teamResource?: "projects" | "blogs" | "services"; compact?: boolean }) {
  const editorRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const savedRange = useRef<Range | null>(null);
  // Only the value at mount is rendered into the editable area. Re-rendering
  // new HTML from the parent would reset the caret while typing; the editor is
  // remounted (by key) when the admin switches posts instead.
  const [initialValue] = useState(value);
  const [imageStatus, setImageStatus] = useState("");
  const [mobileEditing, setMobileEditing] = useState(false);
  const [view, setView] = useState<"write" | "preview">("write");
  const [previewSize, setPreviewSize] = useState<"desktop" | "mobile">("desktop");
  const [outline, setOutline] = useState<string[]>([]);
  const previewRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!compact) return;
    const doc = new DOMParser().parseFromString(value, "text/html");
    setOutline(Array.from(doc.querySelectorAll("h2,h3"), el => el.textContent?.trim() || "Untitled heading"));
  }, [value, compact]);
  const goToHeading = (index: number) => {
    const root = view === "preview" ? previewRef.current : editorRef.current;
    root?.querySelectorAll("h2,h3")[index]?.scrollIntoView({ block: "center", behavior: "smooth" });
  };
  const [anchorHeight, setAnchorHeight] = useState(0);
  useEffect(() => {
    const trackSelection = () => {
      const selection = window.getSelection();
      if (selection?.rangeCount && editorRef.current?.contains(selection.getRangeAt(0).commonAncestorContainer)) {
        savedRange.current = selection.getRangeAt(0).cloneRange();
      }
    };
    document.addEventListener("selectionchange", trackSelection);
    return () => document.removeEventListener("selectionchange", trackSelection);
  }, []);
  useEffect(() => {
    if (!mobileEditing) return;
    const container = containerRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const viewport = window.visualViewport;
    const resize = () => {
      if (!window.matchMedia("(max-width: 767px)").matches) { setMobileEditing(false); return; }
      if (!container) return;
      container.style.setProperty("--rte-viewport-height", `${viewport?.height ?? window.innerHeight}px`);
      container.style.setProperty("--rte-viewport-top", `${viewport?.offsetTop ?? 0}px`);
    };
    resize();
    viewport?.addEventListener("resize", resize);
    viewport?.addEventListener("scroll", resize);
    window.addEventListener("resize", resize);
    return () => {
      document.body.style.overflow = previousOverflow;
      viewport?.removeEventListener("resize", resize);
      viewport?.removeEventListener("scroll", resize);
      window.removeEventListener("resize", resize);
      container?.style.removeProperty("--rte-viewport-height");
      container?.style.removeProperty("--rte-viewport-top");
    };
  }, [mobileEditing]);
  const format = (command: string, commandValue?: string) => {
    const editor = editorRef.current;
    if (!editor) return;
    const selection = window.getSelection();
    if (savedRange.current && (!selection?.rangeCount || !editor.contains(selection.getRangeAt(0).commonAncestorContainer))) {
      const range = savedRange.current.cloneRange();
      editor.focus();
      selection?.removeAllRanges();
      selection?.addRange(range);
    }
    editor.focus();
    // Alignment must be written as inline style, otherwise the browser emits
    // attributes the sanitizer strips when the post is saved.
    const needsStyle = command.startsWith("justify");
    if (needsStyle) document.execCommand("styleWithCSS", false, "true");
    document.execCommand(command, false, commandValue);
    if (needsStyle) document.execCommand("styleWithCSS", false, "false");
    onChange(editor.innerHTML);
  };
  const toolbarButton = (label: string, command: string, commandValue?: string) => <button key={label} type="button" title={label} aria-label={label} onMouseDown={(event) => event.preventDefault()} onClick={() => format(command, commandValue)} className="rounded-md border border-border px-2.5 py-1.5 text-xs font-semibold hover:bg-accent"><ToolbarLabel icon={toolbarIcons[label]}>{label}</ToolbarLabel></button>;
  const uploadAndInsertImage = async (file?: File) => {
    if (!file) return;
    setImageStatus("Uploading image…");
    const form = new FormData(); form.set("image", file);
    try {
      if (teamResource) form.set("resource", teamResource);
      const response = await fetch(teamResource ? "/api/team/media" : "/api/admin/image", { method: "POST", body: form });
      const result = await readApiPayload(response);
      if (teamResource) result.src = result.url;
      if (!response.ok) throw new Error(payloadError(result, "Image upload failed."));
      const editor = editorRef.current;
      if (!editor) throw new Error("The text editor is no longer available.");
      editor.focus();
      const selection = window.getSelection();
      if (savedRange.current && selection) {
        selection.removeAllRanges();
        selection.addRange(savedRange.current);
      }
      const safeSrc = String(result.src).replaceAll("&", "&amp;").replaceAll('"', "&quot;");
      // Read the real pixel size so the <img> reserves space before it loads
      // (avoids layout shift); CSS keeps it responsive via height:auto.
      const dimensions = await new Promise<{ width: number; height: number }>((resolve) => {
        const probe = new window.Image();
        probe.onload = () => resolve({ width: probe.naturalWidth, height: probe.naturalHeight });
        probe.onerror = () => resolve({ width: 0, height: 0 });
        probe.src = String(result.src);
      });
      const sizeAttrs = dimensions.width && dimensions.height ? ` width="${dimensions.width}" height="${dimensions.height}"` : "";
      document.execCommand("insertHTML", false, `<img src="${safeSrc}" alt="${file.name.replace(/[<>"&]/g, " ")}"${sizeAttrs} loading="lazy" decoding="async" style="max-width:100%;height:auto">`);
      onChange(editor.innerHTML);
      setImageStatus(`${String(result.fileName ?? file.name)} inserted. Save changes to publish it.`);
    } catch (error) {
      setImageStatus(error instanceof Error ? error.message : "Image upload failed.");
    }
  };
  const escapeHtml = (text: string) =>
    text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

  const insertInlineCode = () => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.focus();
    const selection = window.getSelection();
    const selected = selection?.toString() ?? "";
    const html = `<code>${escapeHtml(selected || "code")}</code>`;
    document.execCommand("insertHTML", false, html);
    // Select the inserted code text so typing replaces it immediately.
    if (selection && !selected) {
      const codeEl = editor.querySelector("code:last-of-type");
      if (codeEl) {
        const range = document.createRange();
        range.selectNodeContents(codeEl);
        selection.removeAllRanges();
        selection.addRange(range);
      }
    }
    onChange(editor.innerHTML);
  };

  const insertCodeBlock = () => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.focus();
    const selection = window.getSelection();
    const selected = selection?.toString() ?? "";
    const code = escapeHtml(selected || "// write your code here");
    document.execCommand("insertHTML", false, `<pre><code>${code}</code></pre><p><br></p>`);
    // Move the caret into the new block and select its text for easy typing/pasting.
    const pre = editor.querySelectorAll("pre")[editor.querySelectorAll("pre").length - 1];
    if (pre && selection) {
      const range = document.createRange();
      range.selectNodeContents(pre.querySelector("code") ?? pre);
      selection.removeAllRanges();
      selection.addRange(range);
    }
    onChange(editor.innerHTML);
  };

  const applyLineHeight = (value: string) => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.focus();
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) {
      editor.style.lineHeight = value;
      return;
    }
    const range = selection.getRangeAt(0);
    const blockSelector = "p,h1,h2,h3,h4,h5,h6,li,blockquote,pre";
    const blocks = new Set<HTMLElement>(
      Array.from(editor.querySelectorAll<HTMLElement>(blockSelector)).filter((el) => range.intersectsNode(el)),
    );
    if (range.collapsed) {
      let node: Node | null = range.startContainer;
      if (node.nodeType === Node.TEXT_NODE) node = node.parentNode;
      const block = node instanceof Element ? node.closest<HTMLElement>(blockSelector) : null;
      if (block && editor.contains(block)) blocks.add(block);
    }
    if (blocks.size === 0) {
      editor.style.lineHeight = value;
    } else {
      for (const block of blocks) block.style.lineHeight = value;
    }
    onChange(editor.innerHTML);
  };

  const currentCell = (): HTMLTableCellElement | null => {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return null;
    let node: Node | null = selection.getRangeAt(0).startContainer;
    if (node.nodeType === Node.TEXT_NODE) node = node.parentNode;
    return node instanceof Element ? node.closest<HTMLTableCellElement>("td,th") : null;
  };

  const applyTableAction = (action: string) => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.focus();
    if (action === "insert") {
      const range = savedRange.current?.cloneRange();
      const spec = window.prompt("Table size as rows x columns (e.g. 3x3)", "3x3");
      if (!spec) return;
      const match = spec.match(/(\d+)\s*[x×*]\s*(\d+)/i);
      const rows = Math.min(Math.max(Number(match?.[1] ?? 3), 1), 20);
      const cols = Math.min(Math.max(Number(match?.[2] ?? 3), 1), 8);
      const selection = window.getSelection();
      if (range && selection) {
        editor.focus();
        selection.removeAllRanges();
        selection.addRange(range);
      }
      const header = `<thead><tr>${"<th>Header</th>".repeat(cols)}</tr></thead>`;
      const body = `<tbody>${(`<tr>${"<td><br></td>".repeat(cols)}</tr>`).repeat(Math.max(rows - 1, 0))}</tbody>`;
      document.execCommand("insertHTML", false, `<table>${header}${body}</table><p><br></p>`);
      onChange(editor.innerHTML);
      return;
    }
    const cell = currentCell();
    const row = cell?.parentElement;
    const table = cell?.closest("table");
    if (!cell || !row || !table) return;
    const columnIndex = Array.from(row.children).indexOf(cell);
    if (action === "row") {
      const newRow = row.cloneNode(true) as HTMLTableRowElement;
      for (const c of Array.from(newRow.children)) c.innerHTML = "<br>";
      row.after(newRow);
    } else if (action === "column") {
      for (const r of Array.from(table.rows)) {
        const reference = r.children[columnIndex];
        const newCell = document.createElement(reference?.tagName === "TH" ? "th" : "td");
        newCell.innerHTML = "<br>";
        if (reference) reference.after(newCell);
        else r.appendChild(newCell);
      }
    } else if (action === "deleteRow") {
      if (table.rows.length > 1) row.remove();
    } else if (action === "deleteColumn") {
      if (columnIndex >= 0) for (const r of Array.from(table.rows)) r.children[columnIndex]?.remove();
    }
    onChange(editor.innerHTML);
  };

  const currentImage = (): HTMLImageElement | null => {
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) return null;
    const range = selection.getRangeAt(0);
    const start = range.startContainer;
    if (start instanceof HTMLImageElement) return start;
    const child = start.childNodes[range.startOffset];
    if (child instanceof HTMLImageElement) return child;
    if (start instanceof Element) {
      const closest = start.closest("img");
      if (closest instanceof HTMLImageElement) return closest;
    }
    const picked = range.cloneContents().querySelector("img");
    if (picked && editorRef.current) {
      const src = picked.getAttribute("src");
      return Array.from(editorRef.current.querySelectorAll("img")).find((img) => img.getAttribute("src") === src) ?? null;
    }
    return null;
  };

  const editImageAlt = () => {
    const editor = editorRef.current;
    if (!editor) return;
    const image = currentImage();
    if (!image) { setImageStatus("Click an image in the article first, then set its alt text."); return; }
    const next = window.prompt("Image alt text (describe the image; leave empty if it is decorative)", image.getAttribute("alt") ?? "");
    if (next === null) return;
    image.setAttribute("alt", next.trim());
    onChange(editor.innerHTML);
    setImageStatus("Image alt text updated. Save changes to publish it.");
  };

  const saveSelection = () => {
    const selection = window.getSelection();
    savedRange.current = selection?.rangeCount ? selection.getRangeAt(0).cloneRange() : null;
  };

  const restoreSelection = () => {
    const editor = editorRef.current;
    const selection = window.getSelection();
    if (!editor || !savedRange.current || !selection) return false;
    editor.focus();
    selection.removeAllRanges();
    selection.addRange(savedRange.current);
    return true;
  };

  const openImagePicker = () => {
    editorRef.current?.focus();
    const selection = window.getSelection();
    savedRange.current = selection?.rangeCount ? selection.getRangeAt(0).cloneRange() : null;
    imageInputRef.current?.click();
  };

  return <div className="rte-anchor" style={mobileEditing ? { height: anchorHeight } : undefined}><div ref={containerRef} className={`rte-container rounded-lg border border-input bg-background shadow-sm focus-within:ring-2 focus-within:ring-ring${mobileEditing ? " rte-editing" : ""}${compact ? " rte-compact" : ""}`}>
    {mobileEditing && <div className="rte-mobile-header"><strong>{label}</strong><button type="button" aria-label="Close mobile editor" onClick={() => { editorRef.current?.blur(); setMobileEditing(false); }}><X size={18} /> Done</button></div>}
    {compact && <div className="rte-view-bar">
      <div className="rte-view-tabs" aria-label="Editor view">
        <button type="button" aria-pressed={view === "write"} onClick={() => setView("write")}>Write</button>
        <button type="button" aria-pressed={view === "preview"} onClick={() => setView("preview")}>Preview</button>
      </div>
      {view === "preview" && <div className="rte-view-tabs">
        <button type="button" aria-pressed={previewSize === "desktop"} onClick={() => setPreviewSize("desktop")}>Desktop</button>
        <button type="button" aria-pressed={previewSize === "mobile"} onClick={() => setPreviewSize("mobile")}>Mobile</button>
      </div>}
      {outline.length > 0 && <details className="rte-outline"><summary>Article outline</summary><div>{outline.map((heading, i) => <button key={i} type="button" onClick={e => { goToHeading(i); e.currentTarget.closest("details")?.removeAttribute("open"); }}>{heading}</button>)}</div></details>}
    </div>}
    {!compact && <p className="rte-guidance border-b border-border px-3 py-2 text-xs text-muted-foreground">For images inserted into this text, use about 1,600 px wide × 900 px high. Large images scale to fit the content column.</p>}
    {compact && view === "write" && <div className="rte-toolbar rte-compact-tools">
      {toolbarButton("B", "bold")}{toolbarButton("I", "italic")}
      {toolbarButton("H2", "formatBlock", "<h2>")}{toolbarButton("H3", "formatBlock", "<h3>")}
      {toolbarButton("• List", "insertUnorderedList")}
      <button type="button" aria-label="Add link" onMouseDown={saveSelection} onClick={() => { const href = window.prompt("Link URL"); if (href && restoreSelection()) format("createLink", href); }}><ToolbarLabel icon={Link}>Link</ToolbarLabel></button>
      <button type="button" aria-label="Insert image" onMouseDown={e => e.preventDefault()} onClick={openImagePicker}><ToolbarLabel icon={ImagePlus}>Image</ToolbarLabel></button>
    </div>}
    <details className="rte-more" open={compact ? undefined : true} hidden={compact && view !== "write"}><summary hidden={!compact}>More formatting</summary>
    {/* Sticks below the 64px admin header so the formatting menu stays reachable while scrolling a long article. */}
    <div role="toolbar" aria-label="Description formatting" className="rte-toolbar sticky top-16 z-10 flex flex-wrap gap-1.5 border-b border-border bg-background p-2 shadow-sm">
      <div className="rte-toolbar-row">
      {toolbarButton("B", "bold")}{toolbarButton("I", "italic")}{toolbarButton("U", "underline")}{toolbarButton("S̶", "strikeThrough")}
      {toolbarButton("Paragraph", "formatBlock", "<p>")}{toolbarButton("H2", "formatBlock", "<h2>")}{toolbarButton("H3", "formatBlock", "<h3>")}
      {toolbarButton("• List", "insertUnorderedList")}{toolbarButton("1. List", "insertOrderedList")}{toolbarButton("Quote", "formatBlock", "<blockquote>")}
      <button type="button" title="Inline code (wrap selected text, or type after inserting)" aria-label="Inline code" onMouseDown={(e) => e.preventDefault()} onClick={insertInlineCode} className="rounded-md border border-border px-2.5 py-1.5 font-mono text-xs font-semibold hover:bg-accent"><ToolbarLabel icon={Code}>{"</>"}</ToolbarLabel></button>
      <button type="button" title="Code block (wraps selected text, or inserts an editable block)" aria-label="Code block" onMouseDown={(e) => e.preventDefault()} onClick={insertCodeBlock} className="rounded-md border border-border px-2.5 py-1.5 font-mono text-xs font-semibold hover:bg-accent"><ToolbarLabel icon={FileCode2}>Code block</ToolbarLabel></button>
      </div><div className="rte-toolbar-row">
      {toolbarButton("Align left", "justifyLeft")}{toolbarButton("Center", "justifyCenter")}{toolbarButton("Align right", "justifyRight")}
      {toolbarButton("Undo", "undo")}{toolbarButton("Redo", "redo")}{toolbarButton("Clear format", "removeFormat")}
      <button type="button" title="Add link" aria-label="Add link" onMouseDown={saveSelection} onClick={() => { const href = window.prompt("Link URL"); if (href && restoreSelection()) format("createLink", href); }} className="rounded-md border border-border px-2.5 py-1.5 text-xs font-semibold hover:bg-accent"><ToolbarLabel icon={Link}>Link</ToolbarLabel></button>
      <label className="rte-color-control inline-flex cursor-pointer items-center gap-1 rounded-md border border-border px-2.5 py-1.5 text-xs font-semibold hover:bg-accent" title="Text color"><ToolbarLabel icon={Palette}>Text color</ToolbarLabel><input aria-label="Text color" type="color" className="size-4 cursor-pointer border-0 bg-transparent p-0" onMouseDown={saveSelection} onChange={(event) => { if (restoreSelection()) format("foreColor", event.target.value); }} /></label>
      <span className="rte-select" title="Text size"><Type className="rte-mobile-icon" aria-hidden="true" /><select aria-label="Text size" title="Text size" defaultValue="4" onMouseDown={saveSelection} onChange={(event) => { if (restoreSelection()) format("fontSize", event.target.value); }} className="rounded-md border border-border bg-background px-2 py-1 text-xs text-foreground"><option value="2">Small</option><option value="3">Normal</option><option value="4">Large</option><option value="5">X-Large</option><option value="6">Huge</option></select></span>
      <span className="rte-select" title="Line height"><WrapText className="rte-mobile-icon" aria-hidden="true" /><select aria-label="Line height" title="Line height (space between lines)" defaultValue="" onMouseDown={saveSelection} onChange={(event) => { if (event.target.value && restoreSelection()) applyLineHeight(event.target.value); event.target.value = ""; }} className="rounded-md border border-border bg-background px-2 py-1 text-xs text-foreground">
        <option value="">Line height</option>
        <option value="1.4">Tight</option>
        <option value="1.6">Normal</option>
        <option value="1.8">Relaxed</option>
        <option value="2">Loose</option>
        <option value="2.4">Double</option>
      </select></span>
      <span className="rte-select" title="Table"><Table className="rte-mobile-icon" aria-hidden="true" /><select aria-label="Table" title="Table" defaultValue="" onMouseDown={saveSelection} onChange={(event) => { if (event.target.value && restoreSelection()) applyTableAction(event.target.value); event.target.value = ""; }} className="rounded-md border border-border bg-background px-2 py-1 text-xs text-foreground">
        <option value="">Table</option>
        <option value="insert">Insert table…</option>
        <option value="row">Add row below</option>
        <option value="column">Add column right</option>
        <option value="deleteRow">Delete row</option>
        <option value="deleteColumn">Delete column</option>
      </select></span>
      <button type="button" title="Insert image" aria-label="Insert image" onMouseDown={(event) => event.preventDefault()} onClick={openImagePicker} className="rounded-md border border-border px-2.5 py-1.5 text-xs font-semibold hover:bg-accent"><ToolbarLabel icon={ImagePlus}>Insert image</ToolbarLabel></button>
      <button type="button" title="Edit alt text of the selected image" aria-label="Image alt" onMouseDown={(event) => event.preventDefault()} onClick={editImageAlt} className="rounded-md border border-border px-2.5 py-1.5 text-xs font-semibold hover:bg-accent"><ToolbarLabel icon={Image}>Image alt</ToolbarLabel></button>
      </div>
      <input ref={imageInputRef} className="sr-only" type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={(event) => { void uploadAndInsertImage(event.currentTarget.files?.[0]); event.currentTarget.value = ""; }} />
    </div></details>
    {imageStatus && <p role="status" className={`border-b border-border px-3 py-2 text-xs ${imageStatus.includes("inserted") ? "text-emerald-600" : imageStatus.includes("Uploading") ? "text-muted-foreground" : "text-destructive"}`}>{imageStatus}</p>}
    <div
      ref={editorRef}
      // The default variant uses the same article styles as the Preview/published page,
      // so what you write looks exactly like what you get.
      className={`admin-rich-editor min-h-48 overflow-x-auto rounded-b-lg bg-white px-4 py-3 text-neutral-900 outline-none${variant === "policy" ? " policy-rich-editor" : " blog-article-body"}`}
      contentEditable
      hidden={compact && view === "preview"}
      onFocus={() => {
        if (!mobileEditing && window.matchMedia("(max-width: 767px)").matches) {
          setAnchorHeight(containerRef.current?.offsetHeight ?? 0);
          setMobileEditing(true);
        }
      }}
      suppressContentEditableWarning
      dangerouslySetInnerHTML={{ __html: initialValue }}
      onInput={(event) => onChange(event.currentTarget.innerHTML)}
      onPaste={(event) => {
        if (variant === "policy") return;
        const html = event.clipboardData.getData("text/html");
        if (!html) return;
        const doc = new DOMParser().parseFromString(html, "text/html");
        const headings = Array.from(doc.body.querySelectorAll("h1"));
        if (!headings.length) return;
        for (const heading of headings.reverse()) {
          if (heading.querySelector("p,h2,h3,ul,ol,table,blockquote,pre")) {
            heading.replaceWith(...Array.from(heading.childNodes));
          } else if ((heading.textContent?.trim().length ?? 0) > 100) {
            const paragraph = doc.createElement("p");
            paragraph.append(...Array.from(heading.childNodes));
            heading.replaceWith(paragraph);
          }
        }
        event.preventDefault();
        document.execCommand("insertHTML", false, doc.body.innerHTML);
        if (editorRef.current) onChange(editorRef.current.innerHTML);
      }}
      onBlur={(event) => onChange(event.currentTarget.innerHTML)}
      onClick={(event) => {
        // Clicking an image selects it, so the alt-text button has a target.
        if (!(event.target instanceof HTMLImageElement)) return;
        const range = document.createRange();
        range.selectNode(event.target);
        const selection = window.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);
        savedRange.current = range.cloneRange();
      }}
      aria-label={label}
    />
    {compact && view === "preview" && <div className="rte-preview-area"><div ref={previewRef} className={`blog-article-body rte-article-preview ${previewSize === "mobile" ? "rte-preview-mobile" : ""}`} dangerouslySetInnerHTML={{ __html: value }} /></div>}
  </div></div>;
}
