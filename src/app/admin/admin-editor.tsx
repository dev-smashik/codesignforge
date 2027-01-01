"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { clientUuid } from "@/lib/client-uuid";
import { FeaturedProjectPicker } from "./featured-project-picker";
import { featuredIds } from "@/lib/featured-projects";
import type { OverviewProject } from "@/lib/project-overview";
import { projectFaqItems } from "@/lib/marketing-faqs";
import { Trash2 } from "lucide-react";
import { AdminShell } from "./admin-shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import type { SiteContent } from "@/lib/site-content";
import { DEFAULT_BRAND_PRIMARY, normalizeBrandPrimary } from "@/lib/brand-colors";
import { defaultProjectOverview, projectOverviewFontOptions, toolIconFor, type ProjectToolIcon } from "@/lib/project-overview";
import { getServiceDetailCopy, serviceSlug, type ServiceDetailCopy, type ServiceRecord } from "@/lib/service-detail-content";
import { RichTextEditor } from "@/components/admin/rich-text-editor";
import { createBlankProjectOverview, resolveProjectSections } from "@/lib/project-sections";
import { prepareProjectStudio } from "@/lib/project-studio-conversion";
import type { StudioBlock } from "@/lib/project-studio";
import { ProjectStudioEditor } from "../workspace/project-studio-editor";
import { ProjectDraftPreview } from "../workspace/project-draft-preview";
import "../workspace/workspace.css";
import { isLegacyPortfolioDemo, portfolioCards, type PortfolioCard } from "@/lib/portfolio-cards";

type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };
type EditorSection = { id: string; label: string; path: string[]; group: string; allowImageUpload?: boolean };
const sectionGroups: { id: string; label: string; sections: EditorSection[] }[] = [
  { id: "globalComponents", label: "Global components", sections: [
    { id: "globalContact", label: "Contact form", path: ["contact"], group: "globalComponents" },
  ] },
  { id: "home", label: "Home", sections: [
    { id: "hero", label: "Hero", path: ["hero"], group: "home" },
    { id: "trusted", label: "Trusted by", path: ["trusted"], group: "home" },
    { id: "intro", label: "Introduction", path: ["intro"], group: "home" },
    { id: "portfolio", label: "Portfolio cards", path: ["portfolio"], group: "home" },
    { id: "services", label: "Services", path: ["services"], group: "home" },
    { id: "process", label: "Project process", path: ["process"], group: "home" },
    { id: "cta", label: "CTA & socials", path: ["cta"], group: "home" },
    { id: "video", label: "Intro video", path: ["video"], group: "home" },
    { id: "about", label: "About us / Bento grid", path: ["about", "showcase", "bento"], group: "home" },
    { id: "caseStudies", label: "Case studies", path: ["caseStudies"], group: "home" },
    { id: "why", label: "Why choose us", path: ["why"], group: "home" },
    { id: "testimonials", label: "Testimonials", path: ["testimonials"], group: "home" },
    { id: "faq", label: "FAQ", path: ["marketingFaqs", "home"], group: "home" },
    { id: "footer", label: "Footer", path: ["footer"], group: "home" },
  ] },
  { id: "aboutPage", label: "About page", sections: [
    { id: "aboutPage.seo", label: "SEO & metadata", path: ["aboutPage", "seo"], group: "aboutPage" },
    { id: "aboutPage.hero", label: "Hero", path: ["aboutPage", "hero"], group: "aboutPage", allowImageUpload: true },
    { id: "aboutPage.trusted", label: "Trusted companies", path: ["aboutPage", "trusted"], group: "aboutPage", allowImageUpload: true },
    { id: "aboutPage.who", label: "Who we are", path: ["aboutPage", "who"], group: "aboutPage", allowImageUpload: true },
    { id: "aboutPage.partnerships", label: "Partnerships", path: ["aboutPage", "partnerships"], group: "aboutPage", allowImageUpload: true },
    { id: "aboutPage.story", label: "Our story", path: ["aboutPage", "story"], group: "aboutPage", allowImageUpload: true },
    { id: "aboutPage.core", label: "Core members", path: ["aboutPage", "core"], group: "aboutPage", allowImageUpload: true },
    { id: "aboutPage.team", label: "Team", path: ["aboutPage", "team"], group: "aboutPage", allowImageUpload: true },
    { id: "aboutPage.why", label: "Why choose us", path: ["aboutPage", "why"], group: "aboutPage" },
    { id: "aboutPage.testimonials", label: "Testimonials", path: ["aboutPage", "testimonials"], group: "aboutPage", allowImageUpload: true },
    { id: "aboutPage.contact", label: "Contact section", path: ["aboutPage", "contact"], group: "aboutPage" },
  ] },
  { id: "servicesPage", label: "Services page", sections: [
    { id: "servicePage.seo", label: "SEO & metadata", path: ["servicePage", "seo"], group: "servicesPage" },
    { id: "servicePage.overview", label: "Overview", path: ["servicePage", "overview"], group: "servicesPage", allowImageUpload: true },
    { id: "servicePage.images", label: "Images", path: ["servicePage"], group: "servicesPage", allowImageUpload: true },
    { id: "servicePage.services", label: "Service list", path: ["servicePage", "services"], group: "servicesPage", allowImageUpload: true },
    { id: "servicePage.process", label: "Project process", path: ["servicePage", "process"], group: "servicesPage" },
    { id: "servicePage.cta", label: "CTA & socials", path: ["servicePage", "cta"], group: "servicesPage", allowImageUpload: true },
    { id: "servicePage.faq", label: "FAQ", path: ["marketingFaqs", "services"], group: "servicesPage" },
    { id: "servicePage.contact", label: "Contact section", path: ["servicePage", "contact"], group: "servicesPage" },
    { id: "servicePage.footer", label: "Footer", path: ["servicePage", "footer"], group: "servicesPage", allowImageUpload: true },
  ] },
  { id: "serviceDetails", label: "Service detail pages", sections: [
    { id: "servicePage.details", label: "Service content", path: ["serviceDetails"], group: "serviceDetails" },
    { id: "servicePage.caseStudies", label: "Featured case study", path: ["servicePage", "caseStudies"], group: "serviceDetails", allowImageUpload: true },
    { id: "faq.uiux", label: "UI/UX FAQ", path: ["marketingFaqs", "serviceDetails", "ui-ux-product-design"], group: "serviceDetails" },
    { id: "faq.web", label: "Web development FAQ", path: ["marketingFaqs", "serviceDetails", "web-app-development"], group: "serviceDetails" },
    { id: "faq.brand", label: "Branding FAQ", path: ["marketingFaqs", "serviceDetails", "branding-identity"], group: "serviceDetails" },
    { id: "faq.webflow", label: "Webflow & Framer FAQ", path: ["marketingFaqs", "serviceDetails", "webflow-framer"], group: "serviceDetails" },
  ] },
  { id: "pageFaqs", label: "Pricing & contact", sections: [
    { id: "faq.pricing", label: "Pricing FAQ", path: ["marketingFaqs", "pricing"], group: "pageFaqs" },
    { id: "faq.contact", label: "Contact FAQ", path: ["marketingFaqs", "contact"], group: "pageFaqs" },
  ] },
  { id: "projectsPage", label: "Projects", sections: [
    { id: "projectsPage.gallery", label: "Project overview & gallery", path: ["projectsPage"], group: "projectsPage", allowImageUpload: true },
  ] },
  { id: "blogPage", label: "Blog page", sections: [
    { id: "blogPage.hero", label: "Hero", path: ["blogPage"], group: "blogPage" },
    { id: "blogPage.tags", label: "Tags", path: ["blogPage", "tags"], group: "blogPage" },
  ] },
  { id: "other", label: "Other", sections: [
    { id: "navigation", label: "Navigation", path: ["navigation"], group: "other" },
    { id: "seo", label: "SEO & page settings", path: ["seo"], group: "other" },
  ] },
  { id: "legal", label: "Legal", sections: [
    { id: "privacyPolicy", label: "Privacy Policy", path: ["privacyPolicy"], group: "legal" },
    { id: "termsConditions", label: "Terms & Conditions", path: ["termsConditions"], group: "legal" },
  ] },
  { id: "appearance", label: "Appearance", sections: [
    { id: "brandColors", label: "Brand colors", path: ["brandColors"], group: "appearance" },
  ] },
  { id: "settings", label: "Settings", sections: [
    { id: "emailSettings", label: "Email delivery", path: [], group: "settings" },
    { id: "bookingUrl", label: "Booking link", path: ["bookingUrl"], group: "settings" },
  ] },
];
const editorSections = sectionGroups.flatMap((group) => group.sections);
const inputClass = "mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground shadow-sm outline-none transition placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring";

function titleFor(key: string) { return key.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]/g, " ").replace(/^./, (s) => s.toUpperCase()); }
function isObject(value: JsonValue): value is { [key: string]: JsonValue } { return Boolean(value) && typeof value === "object" && !Array.isArray(value); }

// Reads an API response that may not be JSON: proxies and hosting layers answer
// oversized uploads with a plain-text "Request Entity Too Large" page, and calling
// response.json() on that used to surface as "Unexpected token 'R' ... is not valid JSON".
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

const MAX_VIDEO_MB = 50;
// Keep each request under the 1 MB body limit common to hosting proxies.
const VIDEO_CHUNK_BYTES = 512 * 1024;
const VIDEO_SINGLE_REQUEST_LIMIT = 900 * 1024;

function VideoUpload({ src, onUploaded, onDeleted }: { src: string; onUploaded: (src: string) => void; onDeleted: () => void }) {
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState("");
  const upload = async (file?: File) => {
    if (!file) return;
    setUploading(true); setMessage("");
    try {
      if (file.size > MAX_VIDEO_MB * 1024 * 1024) throw new Error(`Video must be ${MAX_VIDEO_MB} MB or smaller.`);
      let result: { [key: string]: unknown };
      if (file.size <= VIDEO_SINGLE_REQUEST_LIMIT) {
        const form = new FormData(); form.set("video", file);
        const response = await fetch("/api/admin/video", { method: "POST", body: form });
        result = await readApiPayload(response);
        if (!response.ok) throw new Error(payloadError(result, "Upload failed."));
      } else {
        const uploadId = clientUuid();
        const total = Math.ceil(file.size / VIDEO_CHUNK_BYTES);
        result = {};
        try {
          for (let index = 0; index < total; index += 1) {
            const chunkForm = new FormData();
            chunkForm.set("uploadId", uploadId);
            chunkForm.set("index", String(index));
            chunkForm.set("total", String(total));
            chunkForm.set("fileName", file.name);
            chunkForm.set("chunk", file.slice(index * VIDEO_CHUNK_BYTES, Math.min(file.size, (index + 1) * VIDEO_CHUNK_BYTES)), file.name);
            const response = await fetch("/api/admin/video/chunk", { method: "POST", body: chunkForm });
            result = await readApiPayload(response);
            if (!response.ok) throw new Error(payloadError(result, "Upload failed."));
            setMessage(`Uploading ${file.name}… ${Math.round(((index + 1) / total) * 100)}%`);
          }
        } catch (error) {
          void fetch(`/api/admin/video/chunk?uploadId=${uploadId}`, { method: "DELETE" }).catch(() => {});
          throw error;
        }
      }
      onUploaded(String(result.src ?? ""));
      setMessage(`${String(result.fileName ?? file.name)} uploaded. Save changes to publish it.`);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Upload failed."); }
    finally { setUploading(false); }
  };
  const remove = async () => {
    const match = /^\/api\/media\/videos\/([0-9a-f-]{36})$/i.exec(src);
    if (!match) {
      onDeleted();
      setMessage("Video removed from the selection. Save changes to publish.");
      return;
    }
    if (!window.confirm("Delete this uploaded video? This cannot be undone.")) return;
    setDeleting(true); setMessage("");
    try {
      const response = await fetch(`/api/admin/video/${match[1]}`, { method: "DELETE" });
      const result = await readApiPayload(response);
      if (!response.ok) throw new Error(payloadError(result, "Could not delete the video."));
      onDeleted();
      setMessage(result.unpublished ? "Video deleted and removed from the homepage." : "Uploaded video deleted.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not delete the video."); }
    finally { setDeleting(false); }
  };
  return <section className="mb-5 space-y-3 rounded-lg border border-border bg-muted/20 p-4">
    <div><h3 className="text-sm font-semibold">Upload intro video</h3><p className="mt-1 text-xs text-muted-foreground">MP4, WebM, or Ogg · up to 50 MB. The uploaded file is stored with this site’s database.</p></div>
    <div className="flex flex-wrap items-center gap-2">
      <label className="inline-flex cursor-pointer items-center rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 has-[input:disabled]:cursor-wait has-[input:disabled]:opacity-60">{uploading ? "Uploading…" : "Choose video"}<input className="sr-only" type="file" accept="video/mp4,video/webm,video/ogg,.mp4,.webm,.ogg" disabled={uploading || deleting} onChange={(event) => { void upload(event.currentTarget.files?.[0]); event.currentTarget.value = ""; }} /></label>
      {src && <button type="button" disabled={uploading || deleting} onClick={remove} className="inline-flex items-center rounded-md border border-destructive/40 px-3 py-2 text-sm font-medium text-destructive hover:bg-destructive/10 disabled:cursor-wait disabled:opacity-60">{deleting ? "Deleting…" : "Delete video"}</button>}
    </div>
    {message && <p role="status" className={`text-sm ${message.includes("uploaded") || message.includes("deleted") || message.includes("removed") ? "text-emerald-600" : message.startsWith("Uploading") ? "text-muted-foreground" : "text-destructive"}`}>{message}</p>}
    {src && <div><p className="mb-2 text-xs font-medium text-muted-foreground">Current selection preview</p><video className="max-h-72 w-full rounded-lg bg-black" src={src} controls playsInline preload="metadata" /></div>}
  </section>;
}

function imageDimensionGuidance(path: (string | number)[]): string {
  const value = path.map(String).join(".").toLowerCase();
  if (value.includes("about.showcase.banner")) return "Recommended upload: 2,400 × 1,000 px (landscape). The banner crops to a wide desktop frame and a 240 px tall mobile frame.";
  if (value.includes("about.showcase.cards")) return "Recommended upload: 1,600 × 900 px (16:9 landscape). Images fill the frame with a centered crop. The second card has text over the image.";
  if (value.includes("about.showcase.bento.teammembers") || value.includes("about.showcase.bento.testimonialimage")) return "Recommended upload: 640 × 640 px (square). The responsive Bento card crops to a square frame; keep the person centered.";
  if (value.includes("about.showcase.bento.partners")) return "Recommended upload: 360 × 160 px (transparent PNG or SVG). The logo sits in a compact horizontal strip; keep its full wordmark visible.";
  if (value.includes("about.showcase.bento.technologies")) return "Optional mark: 128 × 128 px square SVG or transparent PNG. The technology name stays visible if no image is uploaded.";
  if (value.includes("about.showcase")) return "Recommended upload: 1,200 × 1,600 px (portrait). The image fills the frame with a centered crop. Keep important details near the center.";
  if (value.includes("brandmark")) return "Recommended upload: 512 px wide × 512 px high (square PNG with transparent background).";
  if (value.includes("wordmarkmobile")) return "Recommended upload: 1,280 px wide × 240 px high (transparent PNG).";
  if (value.includes("wordmark")) return "Recommended upload: 2,560 px wide × 300 px high (transparent PNG).";
  if (value.includes("trusted") || value.includes("logos")) return "Recommended upload: 1,200 px wide × 400 px high (transparent PNG; center the logo with clear padding).";
  if (value.includes("socials") || (value.includes("partnerships") && value.includes("icon"))) return "Recommended upload: 192 px wide × 192 px high (square PNG with transparent background).";
  if (value.includes("members") || value.includes("team") || value.includes("portrait")) return "Recommended upload: 1,200 px wide × 1,500 px high (portrait, 4:5). The page crops the image to fit its card.";
  if (value.includes("testimonials") || value.includes("reviews")) return "Recommended upload: 512 px wide × 512 px high (square portrait/avatar).";
  if (value.includes("aboutpage") && value.includes("hero")) return "Recommended upload: 2,560 px wide × 1,200 px high (landscape). Mobile uses a centered crop.";
  if (value.includes("aboutpage.who") || value.includes("aboutpage.story")) return "Recommended upload: 1,600 px wide × 1,400 px high. The page crops it to the section’s image frame.";
  if (value.includes("heroimage")) return "Recommended upload: 2,560 × 1,160 px for the project overview cover. Mobile uses a centered 4:3 crop.";
  if (value.includes("blocks") && value.includes("image")) return "Recommended upload: 2,560 px wide × 1,800 px high for a project story image.";
  if (value.includes("portfolio") && value.includes("slides")) return "Recommended upload: 1,000 px wide × 1,360 px high (portrait 25:34, matching the carousel card). Square images also work — the carousel crops the center to portrait, so keep the subject centered.";
  if (value.includes("projects") || value.includes("project.image")) return "Recommended upload: 1,264 px wide × 624 px high (about 2:1) for project listing cards.";
  if (value.includes("privacy") || value.includes("background")) return "Recommended upload: 1,920 px wide × 1,080 px high (16:9). For a page background, choose a subtle image.";
  if (value.includes("servicepage") && value.includes("overview")) return "Recommended upload: 1,920 px wide × 540 px high (about 3.5:1). The hero is 360 px tall on desktop and crops the sides on narrow screens, so keep the subject centered.";
  if (value.includes("servicepage") && value.includes("services") && value.includes("items")) return "Recommended upload: 1,600 px wide × 640 px high (about 2.5:1). The card image is 480 px tall on desktop (240 px on mobile) and fills the width.";
  if (value.includes("servicespage") && value.includes("overview")) return "Recommended upload: 1,200 px wide × 1,200 px high. The responsive service hero crops to its image frame.";
  if (value.includes("service") || value.includes("services")) return "Recommended upload: 1,200 px wide × 1,400 px high (portrait). The page crops the image to fit its card.";
  if (value.includes("hero") && value.includes("gallery")) return "Recommended upload: 1,600 px wide × 1,120 px high (landscape 10:7 — the exact hero ring card shape on desktop AND mobile). Minimum 1,200 × 840 px. The card fills with object-fit: cover, so any other ratio gets cropped — keep important content inside a centered 10:7 frame.";
  if (value.includes("portfolio") || value.includes("gallery")) return "Recommended upload: 1,000 px wide × 1,360 px high (portrait 25:34 — the card shape). Minimum 500 × 680 px. The card crops any other ratio to fill, or letterboxes it when Show full image is on.";
  if (value.includes("casestud")) return "Recommended upload: 1,168 px wide × 768 px high (landscape case study image).";
  if (value.includes("artpieces")) return "Recommended upload: 1,600 px wide × 1,200 px high (landscape artwork).";
  return "Recommended upload: 1,600 px wide × 900 px high (landscape, 16:9). The page may crop the image to fit its frame.";
}

function measureImageFile(file: File): Promise<string> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      const { naturalWidth: w, naturalHeight: h } = img;
      URL.revokeObjectURL(url);
      if (!w || !h) { resolve(""); return; }
      let a = w, b = h;
      while (b) { [a, b] = [b, a % b]; }
      const ratio = a > 1 ? `${Math.round(w / a)}:${Math.round(h / a)}` : `${w}:${h}`;
      resolve(`${w.toLocaleString()} px wide × ${h.toLocaleString()} px high (${ratio})`);
    };
    img.onerror = () => { URL.revokeObjectURL(url); resolve(""); };
    img.src = url;
  });
}

function ImageUpload({ src, onUploaded, onDeleted, guidance = "Recommended upload: 1,600 px wide × 900 px high (landscape, 16:9). The page may crop the image to fit its frame." }: { src: string; onUploaded: (src: string) => void; onDeleted: (src: string, deleted: boolean) => void; guidance?: string }) {
  const [uploading, setUploading] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [message, setMessage] = useState("");
  const [actualDimensions, setActualDimensions] = useState("");
  const [selectedDimensions, setSelectedDimensions] = useState("");
  const upload = async (file?: File) => {
    if (!file) return;
    setActualDimensions("");
    setSelectedDimensions("");
    // Measure the chosen file first so its exact pixel size is visible
    // immediately, before and while it uploads.
    const measured = await measureImageFile(file);
    if (measured) setSelectedDimensions(measured);
    const form = new FormData(); form.set("image", file);
    setUploading(true); setMessage("");
    try {
      const response = await fetch("/api/admin/image", { method: "POST", body: form });
      const result = await readApiPayload(response);
      if (!response.ok) throw new Error(payloadError(result, "Image upload failed."));
      onUploaded(String(result.src ?? ""));
      setMessage(`${String(result.fileName ?? file.name)} uploaded. Save changes to publish it.`);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Image upload failed."); }
    finally { setUploading(false); }
  };
  const remove = async () => {
    const match = /^\/api\/media\/images\/([0-9a-f-]{36})$/i.exec(src);
    if (!match) {
      onDeleted(src, false);
      setActualDimensions("");
      setSelectedDimensions("");
      setMessage("Image removed from this field. Save changes to publish.");
      return;
    }
    if (!window.confirm("Delete this uploaded image and remove it anywhere it is used on the site? This cannot be undone.")) return;
    setDeleting(true); setMessage("");
    try {
      const response = await fetch(`/api/admin/image/${match[1]}`, { method: "DELETE" });
      const result = await readApiPayload(response);
      if (!response.ok) throw new Error(payloadError(result, "Could not delete the image."));
      onDeleted(src, true);
      setActualDimensions("");
      setSelectedDimensions("");
      setMessage("Uploaded image deleted and removed from saved content.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Could not delete the image."); }
    finally { setDeleting(false); }
  };
  // Plain <img> preview (not next/image) so the reported natural size is the original file's, not an optimized variant's.
  return <div className="mt-2 flex flex-wrap items-center gap-3">
    {src && <img src={src} alt="Current image preview" className="max-h-32 max-w-56 rounded-md border border-border object-contain" onLoad={(event) => {
      const { naturalWidth, naturalHeight } = event.currentTarget;
      if (naturalWidth && naturalHeight) setActualDimensions(`${naturalWidth.toLocaleString()} px wide × ${naturalHeight.toLocaleString()} px high`);
    }} />}
    <p className="basis-full text-xs font-normal leading-5 text-muted-foreground">{guidance}{selectedDimensions && <><br /><span className="font-semibold text-foreground">Selected image: {selectedDimensions}.</span></>}{actualDimensions && src && <><br />Current image: {actualDimensions}.</>}</p>
    <label className="inline-flex cursor-pointer items-center rounded-md border border-border px-3 py-2 text-xs font-medium hover:bg-accent has-[input:disabled]:cursor-wait has-[input:disabled]:opacity-60">{uploading ? "Uploading…" : "Upload image"}<input className="sr-only" type="file" accept="image/png,image/jpeg,image/webp,image/gif" disabled={uploading || deleting} onChange={(event) => { void upload(event.currentTarget.files?.[0]); event.currentTarget.value = ""; }} /></label>
    {src && <button type="button" disabled={uploading || deleting} onClick={remove} className="inline-flex items-center rounded-md border border-destructive/40 px-3 py-2 text-xs font-medium text-destructive hover:bg-destructive/10 disabled:cursor-wait disabled:opacity-60">{deleting ? "Deleting…" : /^\/api\/media\/images\//i.test(src) ? "Delete image" : "Remove image"}</button>}
    {message && <span role="status" className={`text-xs ${message.includes("uploaded") || message.includes("deleted") || message.includes("removed") ? "text-emerald-600" : "text-destructive"}`}>{message}</span>}
  </div>;
}

const projectTagPresets = ["Branding", "Mobile Apps", "SaaS", "UI/UX Design", "Web Development", "Webflow", "Framer", "Custom Software Development"];

const CARD_ASPECT = 500 / 680;
const CARD_SIZE_LABEL = "1,000 × 1,360 px";
const prismSlideGuidance = `Recommended upload: ${CARD_SIZE_LABEL} (25:34). Images with other ratios are cropped to fill the card unless Show full image is enabled. JPG, PNG or WebP.`;

function imageRatioLabel(width: number, height: number) {
  return `${(width / height).toFixed(2)}:1`;
}

function matchesCardAspect(width: number, height: number) {
  return Math.abs(width / height - CARD_ASPECT) / CARD_ASPECT <= 0.02;
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const valid = /^#[0-9a-f]{6}$/i.test(value);
  return <label className="block text-sm font-medium">{label}<span className="mt-1.5 flex items-center gap-2"><input aria-label={`${label} color picker`} type="color" value={valid ? value : "#e5e5e1"} onChange={(event) => onChange(event.target.value)} className="size-9 shrink-0 cursor-pointer rounded-md border border-input bg-background p-0.5" /><input aria-label={`${label} hex value`} className={inputClass} value={value} onChange={(event) => onChange(event.target.value)} placeholder="#e5e5e1" /></span><span className="mt-1 block text-xs font-normal text-muted-foreground">Backdrop {label === "Ground color" ? "behind" : "glow accent"}{label === "Ground color" ? " the card" : " tint"} — used while the photo loads and for the aura.</span></label>;
}

function PortfolioSlideCard({ slide, index, total, onChange, onMove, onDelete, onImageDeleted }: { slide: { [key: string]: JsonValue }; index: number; total: number; onChange: (patch: { [key: string]: JsonValue }) => void; onMove: (delta: number) => void; onDelete: () => void; onImageDeleted: (src: string) => void }) {
  const [dimensions, setDimensions] = useState<{ w: number; h: number } | null>(null);
  const [imageError, setImageError] = useState(false);
  const src = String(slide.src ?? "");
  const title = String(slide.title ?? "") || "Untitled slide";
  const fits = dimensions ? matchesCardAspect(dimensions.w, dimensions.h) : false;
  const set = (key: string, value: JsonValue) => onChange({ [key]: value });
  return <details data-admin-slide className="group rounded-xl border border-border bg-card shadow-sm">
    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-4 [&::-webkit-details-marker]:hidden md:px-5">
      <span className="flex min-w-0 items-center gap-3">
        {src ? <img src={src} alt="" className="h-16 w-12 shrink-0 rounded-md border border-border object-cover" onLoad={(event) => { const { naturalWidth: w, naturalHeight: h } = event.currentTarget; if (w && h) { setImageError(false); setDimensions({ w, h }); } }} onError={() => { setDimensions(null); setImageError(true); }} /> : <span className="grid h-16 w-12 shrink-0 place-items-center rounded-md border border-dashed border-border text-xs font-semibold text-muted-foreground">{index + 1}</span>}
        <span className="min-w-0">
          <span className="block truncate font-semibold">{String(index + 1).padStart(2, "0")} · {title}</span>
          <span className="mt-0.5 block truncate text-xs text-muted-foreground">{src ? (imageError ? "Image could not be loaded" : dimensions ? `${dimensions.w.toLocaleString()} × ${dimensions.h.toLocaleString()} px (${imageRatioLabel(dimensions.w, dimensions.h)})${fits ? " · ✓ 25:34" : " · ⚠ not 25:34"}` : "Loading size…") : "No image yet — expand to upload"} · {String(slide.tag ?? "")}</span>
        </span>
      </span>
      <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full border border-border text-muted-foreground transition group-open:rotate-45">+</span>
    </summary>
    <div className="space-y-5 border-t border-border p-4 md:p-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">This slide is card {index + 1} of {total} in the public carousel.</p>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" aria-label={`Move ${title} earlier`} disabled={index === 0} onClick={() => onMove(-1)} className="rounded-md border border-border px-2.5 py-1.5 text-sm hover:bg-accent disabled:opacity-40">↑ Earlier</button>
          <button type="button" aria-label={`Move ${title} later`} disabled={index === total - 1} onClick={() => onMove(1)} className="rounded-md border border-border px-2.5 py-1.5 text-sm hover:bg-accent disabled:opacity-40">↓ Later</button>
          <button type="button" onClick={onDelete} className="rounded-md border border-destructive/40 px-3 py-1.5 text-sm font-medium text-destructive hover:bg-destructive/10">Delete slide</button>
        </div>
      </header>
      <div>
        <p className="text-sm font-medium">Slide image</p>
        <ImageUpload src={src} guidance={prismSlideGuidance} onUploaded={(nextSrc) => set("src", nextSrc)} onDeleted={(deletedSrc, deleted) => { if (deleted) onImageDeleted(deletedSrc); else set("src", ""); }} />
        {src && <div className={`mt-2 rounded-lg border px-3 py-2.5 text-xs leading-5 ${dimensions && fits ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700" : "border-amber-500/30 bg-amber-500/10 text-amber-700"}`}>
          {imageError ? "The image could not be loaded. Check the URL or upload the file again."
            : !dimensions ? "Checking the image size…"
              : fits ? `✓ ${dimensions.w.toLocaleString()} × ${dimensions.h.toLocaleString()} px matches the 25:34 card.`
                : `This image is ${imageRatioLabel(dimensions.w, dimensions.h)}. The card is 25:34, so it will be ${slide.isEditorial ? "letterboxed on its ground color" : "cropped to fill"}. Recommended size is ${CARD_SIZE_LABEL}.`}
        </div>}
      </div>
      <label className="block text-sm font-medium">Image URL or path<Input className={inputClass} value={src} onChange={(event) => set("src", event.target.value)} placeholder="/images/... or https://…" /></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">Caption title<Input className={inputClass} value={String(slide.title ?? "")} onChange={(event) => set("title", event.target.value)} placeholder="e.g. Cobalt Visor" /></label>
        <label className="block text-sm font-medium">Caption tag<Input className={inputClass} value={String(slide.tag ?? "")} onChange={(event) => set("tag", event.target.value)} placeholder="e.g. 01 · Optical Portrait" /></label>
        <label className="block text-sm font-medium sm:col-span-2">Card description<textarea className={`${inputClass} min-h-20 resize-y`} value={String(slide.description ?? "")} onChange={(event) => set("description", event.target.value)} placeholder="Describe this card" /></label>
        <label className="block text-sm font-medium sm:col-span-2">Explore more link<Input className={inputClass} value={String(slide.href ?? "")} onChange={(event) => set("href", event.target.value)} placeholder="/projects" /></label>
        <label className="block text-sm font-medium">Image alt text<Input className={inputClass} value={String(slide.alt ?? "")} onChange={(event) => set("alt", event.target.value)} placeholder="Describe the image for accessibility" /></label>
        <label className="block text-sm font-medium">Study kind<select className={inputClass} value={String(slide.kind ?? "Generated Study")} onChange={(event) => set("kind", event.target.value)}><option value="Generated Study">Generated Study</option><option value="Editorial Graphic">Editorial Graphic</option></select></label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <ColorField label="Ground color" value={String(slide.ground ?? "#e5e5e1")} onChange={(value) => set("ground", value)} />
        <ColorField label="Accent color" value={String(slide.accent ?? "#244bff")} onChange={(value) => set("accent", value)} />
      </div>
      <label className="flex items-center justify-between gap-4 rounded-lg border border-border px-3 py-2.5 text-sm"><span>Show full image<span className="mt-0.5 block text-xs font-normal text-muted-foreground">Fits the whole image inside the card and fills the rest with the ground color, instead of filling the card. Use it for artwork with text near the edges; a 25:34 image fills the card either way.</span></span><input type="checkbox" className="size-4 shrink-0 accent-primary" checked={Boolean(slide.isEditorial)} onChange={(event) => set("isEditorial", event.target.checked)} /></label>
    </div>
  </details>;
}

function PortfolioCarouselEditor({ value, demoCards, path, onChange, onImageDeleted }: { value: JsonValue; demoCards: PortfolioCard[]; path: (string | number)[]; onChange: (path: (string | number)[], value: JsonValue) => void; onImageDeleted: (src: string) => void }) {
  const data = isObject(value) ? value : {};
  const rawSlides = Array.isArray(data.cards) && !isLegacyPortfolioDemo(data.cards) ? data.cards : demoCards;
  const slides = rawSlides.map((slide) => isObject(slide) ? slide : { src: "", title: "", tag: "", kind: "Generated Study", ground: "#e5e5e1", accent: "#244bff", isEditorial: false, alt: "" });
  const listRef = useRef<HTMLDivElement>(null);
  const update = (key: string, nextValue: JsonValue) => onChange([...path, key], nextValue);
  const updateSlide = (index: number, patch: { [key: string]: JsonValue }) => update("cards", slides.map((slide, slideIndex) => slideIndex === index ? { ...slide, ...patch } : slide));
  const moveSlide = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= slides.length) return;
    const next = [...slides];
    [next[index], next[target]] = [next[target], next[index]];
    update("cards", next);
  };
  const deleteSlide = (index: number) => {
    if (!window.confirm(`Delete slide ${index + 1} (“${String(slides[index]?.title ?? "Untitled slide")}”)? Save changes to publish the deletion.`)) return;
    update("cards", slides.filter((_, slideIndex) => slideIndex !== index));
  };
  const addSlide = () => update("cards", [...slides, { src: "", title: "New card", description: "", href: "/projects", tag: "", kind: "Generated Study", ground: "#252525", accent: "#ff3c00", isEditorial: false, alt: "" }]);

  return <div className="space-y-8">
    <section className="space-y-4 rounded-lg border border-border p-4 md:p-5">
      <div><h3 className="font-semibold">Section text</h3><p className="mt-1 text-xs text-muted-foreground">Shown above the carousel on the homepage.</p></div>
      <div className="grid gap-4">
        <label className="block text-sm font-medium">Heading<Input className={inputClass} value={String(data.heading ?? "")} onChange={(event) => update("heading", event.target.value)} /></label>
        <label className="block text-sm font-medium">Description<textarea className={`${inputClass} min-h-20 resize-y`} value={String(data.description ?? "")} onChange={(event) => update("description", event.target.value)} /></label>
      </div>
    </section>

    <section className="space-y-4">
      <div className="rounded-lg border border-primary/25 bg-primary/[0.04] p-4">
        <h3 className="text-sm font-semibold">Image size guide for this carousel</h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <div className="rounded-md bg-background px-3 py-2.5 text-xs leading-5"><span className="block text-sm font-semibold">1,000 × 1,360 px</span>Recommended upload — portrait 25:34, the exact card shape, so nothing is cropped or letterboxed. Sharp on large screens.</div>
          <div className="rounded-md bg-background px-3 py-2.5 text-xs leading-5"><span className="block text-sm font-semibold">500 × 680 px</span>Minimum for a crisp card (same 25:34 ratio). Bigger is fine; the site stores and serves your file.</div>
          <div className="rounded-md bg-background px-3 py-2.5 text-xs leading-5"><span className="block text-sm font-semibold">Any other ratio</span>Still displays, but the card crops it, or letterboxes it when Show full image is on. 25:34 keeps the full card shape.</div>
        </div>
        <p className="mt-3 text-xs leading-5 text-muted-foreground">When you choose a file, its exact width × height appears right away under the upload button, and each slide shows a ✓ when its image matches the 25:34 card or a ⚠ when it will be cropped or letterboxed. JPG, PNG or WebP.</p>
      </div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h3 className="font-semibold">Carousel slides ({slides.length})</h3><p className="mt-1 text-xs text-muted-foreground">Order here is the order on the homepage. Upload, replace or paste a path for each card, then edit its caption and colors.</p></div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => listRef.current?.querySelectorAll<HTMLDetailsElement>("details[data-admin-slide]").forEach((item) => { item.open = true; })} className="rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-accent">Expand all</button>
          <button type="button" onClick={() => listRef.current?.querySelectorAll<HTMLDetailsElement>("details[data-admin-slide]").forEach((item) => { item.open = false; })} className="rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-accent">Collapse all</button>
          <button type="button" onClick={addSlide} className="rounded-md bg-primary px-3.5 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90">Add slide</button>
        </div>
      </div>
      <div ref={listRef} className="space-y-4">
        {slides.map((slide, index) => <PortfolioSlideCard key={index} slide={slide} index={index} total={slides.length} onChange={(patch) => updateSlide(index, patch)} onMove={(delta) => moveSlide(index, delta)} onDelete={() => deleteSlide(index)} onImageDeleted={onImageDeleted} />)}
      </div>
      {!slides.length && <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">No slides yet. Add a slide and upload its image (1,000 × 1,360 px portrait recommended).</div>}
      <p className="text-xs leading-5 text-muted-foreground">Deleting a slide removes it from the carousel when you save. To also delete an uploaded file from the server, use “Delete image” inside that slide first. Click “Save changes” at the top to publish everything.</p>
    </section>
  </div>;
}

const servicesImageGuidance = {
  hero: "Recommended upload: 1,920 px wide × 540 px high (about 3.5:1). The hero is 360 px tall on desktop and crops the sides on narrow screens, so keep the subject centered.",
  card: "Recommended upload: 1,600 px wide × 640 px high (about 2.5:1). The card image is 480 px tall on desktop (240 px on mobile) and fills the width.",
};

function ServicesImagesEditor({ value, path, onChange, onImageDeleted }: { value: JsonValue; path: (string | number)[]; onChange: (path: (string | number)[], value: JsonValue) => void; onImageDeleted: (src: string) => void }) {
  const data = isObject(value) ? value : {};
  const overview = isObject(data.overview) ? data.overview : {};
  const services = isObject(data.services) ? data.services : {};
  const items = Array.isArray(services.items) ? services.items : [];
  const removeOrClear = (imagePath: (string | number)[]) => (src: string, deleted: boolean) => {
    if (deleted) onImageDeleted(src);
    else onChange(imagePath, "");
  };

  return <div className="space-y-8">
    <div className="rounded-lg border border-primary/25 bg-primary/[0.04] p-4 text-xs leading-5 text-muted-foreground">
      Every image shown on the /services page, in one place. Upload a replacement, or remove one and save. The CTA collage and footer brand images live in their own CTA and Footer sections.
    </div>

    <section className="space-y-4 rounded-lg border border-border p-4 md:p-5">
      <div><h3 className="font-semibold">Hero image</h3><p className="mt-1 text-xs text-muted-foreground">The wide banner under the Services intro.</p></div>
      <ImageUpload
        src={String(overview.imageSrc ?? "")}
        guidance={servicesImageGuidance.hero}
        onUploaded={(src) => onChange([...path, "overview", "imageSrc"], src)}
        onDeleted={removeOrClear([...path, "overview", "imageSrc"])}
      />
      <label className="block text-sm font-medium">Hero image alt text<Input className={inputClass} value={String(overview.imageAlt ?? "")} onChange={(event) => onChange([...path, "overview", "imageAlt"], event.target.value)} placeholder="Describe the image for accessibility" /></label>
    </section>

    <section className="space-y-4">
      <div><h3 className="font-semibold">Service card images ({items.length})</h3><p className="mt-1 text-xs text-muted-foreground">Each image appears inside its service row when a visitor expands it. The service titles come from Service list.</p></div>
      {items.map((item, index) => {
        if (!isObject(item)) return null;
        const imagePath = [...path, "services", "items", index, "imageSrc"];
        return <div key={`${String(item.title ?? "service")}-${index}`} className="rounded-lg border border-border p-4">
          <p className="text-sm font-semibold">{String(index + 1).padStart(2, "0")} · {String(item.title ?? "Service")}</p>
          <ImageUpload src={String(item.imageSrc ?? "")} guidance={servicesImageGuidance.card} onUploaded={(src) => onChange(imagePath, src)} onDeleted={removeOrClear(imagePath)} />
          <label className="mt-3 block text-sm font-medium">Image alt text<Input className={inputClass} value={String(item.imageAlt ?? "")} onChange={(event) => onChange([...path, "services", "items", index, "imageAlt"], event.target.value)} placeholder="Describe the image for accessibility" /></label>
        </div>;
      })}
      {!items.length && <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">No services yet. Add them in the Service list section first.</div>}
    </section>
  </div>;
}

function ProjectOverviewEditor({ project, projectPath, onChange, onImageDeleted }: { project: { [key: string]: JsonValue }; projectPath: (string | number)[]; onChange: (path: (string | number)[], value: JsonValue) => void; onImageDeleted: (src: string) => void }) {
  const baseOverview = defaultProjectOverview as unknown as { [key: string]: JsonValue };
  const overview = prepareProjectStudio({ ...baseOverview, ...(isObject(project.overview) ? project.overview : {}) });
  const [preview, setPreview] = useState(false);
  const sections = resolveProjectSections(overview.sections as import("@/lib/project-sections").ProjectSection[] | undefined);
  async function uploadStudioImage(file: File, artwork: boolean) {
    const form = new FormData(); form.set("image", file);
    if (artwork) form.set("purpose", "project-artwork");
    const response = await fetch("/api/admin/image", { method: "POST", body: form });
    const result = await readApiPayload(response);
    if (!response.ok) throw new Error(payloadError(result, "Image upload failed."));
    return String(result.src ?? "");
  }
  const updateOverview = (patch: { [key: string]: JsonValue }) => onChange([...projectPath, "overview"], { ...overview, ...patch } as JsonValue);
  const setOverview = (key: string, nextValue: JsonValue) => updateOverview({ [key]: nextValue });
  const projectFaqs = projectFaqItems(project as unknown as OverviewProject);
  const updateProjectFaq = (index: number, key: "question" | "answer", value: string) => {
    setOverview("faqs", projectFaqs.map((item, i) => i === index ? { ...item, [key]: value } : item));
  };
  const toolNames = String(overview.tools ?? "").split(",").map((tool) => tool.trim()).filter(Boolean);
  const iconOverrides: ProjectToolIcon[] = (Array.isArray(overview.toolIcons) ? overview.toolIcons : []).filter(isObject).map((icon) => ({
    name: String(icon.name ?? ""),
    label: String(icon.label ?? ""),
    bg: String(icon.bg ?? ""),
    color: String(icon.color ?? ""),
    image: String(icon.image ?? ""),
  }));
  const colorValue = (value: string | undefined, fallback: string) => {
    const candidate = String(value ?? "").trim();
    if (/^#[0-9a-f]{6}$/i.test(candidate)) return candidate;
    return /^#[0-9a-f]{6}/i.test(fallback) ? fallback.slice(0, 7) : "#ffffff";
  };
  const setToolIcon = (name: string, patch: { [key: string]: string }) => {
    const existing = iconOverrides.find((icon) => icon.name.toLowerCase() === name.toLowerCase());
    const next = existing
      ? iconOverrides.map((icon) => icon === existing ? { ...icon, ...patch } : icon)
      : [...iconOverrides, { name, label: "", bg: "", color: "", image: "", ...patch }];
    setOverview("toolIcons", next);
  };
  const resetToolIcon = (name: string) => setOverview("toolIcons", iconOverrides.filter((icon) => icon.name.toLowerCase() !== name.toLowerCase()));
  const addTool = () => {
    const name = window.prompt("Tool name (for example: Figma)")?.trim();
    if (!name || toolNames.some((tool) => tool.toLowerCase() === name.toLowerCase())) return;
    setOverview("tools", [...toolNames, name].join(", "));
  };
  const removeTool = (name: string) => {
    // Update both keys at once: two separate setOverview calls would clobber each other.
    updateOverview({
      tools: toolNames.filter((tool) => tool.toLowerCase() !== name.toLowerCase()).join(", "),
      toolIcons: iconOverrides.filter((icon) => icon.name.toLowerCase() !== name.toLowerCase()),
    });
  };

  return <section className="space-y-5 rounded-xl border-2 border-primary/20 bg-primary/[0.025] p-4 md:p-5">
    <div className="space-y-3"><div className="flex flex-wrap items-center justify-between gap-3"><div><h4 className="font-semibold">Project Studio</h4><p className="text-xs text-muted-foreground">Edit the project canvas. Save changes in the admin to publish.</p></div>
      <button type="button" className="rounded-md border border-border px-3 py-2 text-sm" onClick={() => setPreview(true)}>Preview draft</button></div>
      <div className="tw workspace-theme"><ProjectStudioEditor teamMode={false} values={project} overview={overview} sections={sections}
        blocks={Array.isArray(overview.studioBlocks) ? overview.studioBlocks as StudioBlock[] : []}
        setField={(key, value) => onChange([...projectPath, key], value as JsonValue)}
        setOverview={patch => updateOverview(patch as { [key: string]: JsonValue })}
        uploadArtwork={file => uploadStudioImage(file, true)} uploadCover={file => uploadStudioImage(file, false)} /></div>
      {preview && <ProjectDraftPreview values={project} overview={overview} sections={sections} onClose={() => setPreview(false)} />}
    </div>
    <details className="space-y-5"><summary className="cursor-pointer font-semibold">Advanced project settings</summary>
    <div><h4 className="text-base font-semibold">Project Overview · Hero (Step 1)</h4><p className="mt-1 text-xs leading-5 text-muted-foreground">Manage the project hero shown at the top of each overview page. Title and description are edited above; this section controls preview links, client metadata, tools, and the cover image. Save changes to publish.</p></div>
    <div className="grid gap-4 sm:grid-cols-2">
      <label className="block text-sm font-medium">Page URL slug<Input className={inputClass} value={String(project.slug ?? project.id ?? "")} onChange={(event) => onChange([...projectPath, "slug"], event.target.value.trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-|-$/g, ""))} placeholder="my-project-case-study" /></label>
      <label className="block text-sm font-medium">Behance or live project URL<Input className={inputClass} type="url" value={String(overview.behanceUrl ?? "")} onChange={(event) => setOverview("behanceUrl", event.target.value)} placeholder="https://www.behance.net/gallery/…" /></label>
      <label className="block text-sm font-medium">Live preview URL<Input className={inputClass} type="url" value={String(overview.liveUrl ?? "")} onChange={(event) => setOverview("liveUrl", event.target.value)} placeholder="https://your-live-project.com" /></label>
      <label className="block text-sm font-medium">Client / project name<Input className={inputClass} value={String(overview.client ?? "")} onChange={(event) => setOverview("client", event.target.value)} /></label>
      <label className="block text-sm font-medium">Duration<Input className={inputClass} value={String(overview.duration ?? "")} onChange={(event) => setOverview("duration", event.target.value)} placeholder="12 weeks" /></label>
      <label className="block text-sm font-medium">Industry<Input className={inputClass} value={String(overview.industry ?? "")} onChange={(event) => setOverview("industry", event.target.value)} /></label>
      <label className="block text-sm font-medium">Project year<Input className={inputClass} value={String(overview.year ?? "")} onChange={(event) => setOverview("year", event.target.value)} placeholder="2026" /></label>
      <label className="block text-sm font-medium">Tools<Input className={inputClass} value={String(overview.tools ?? "")} onChange={(event) => setOverview("tools", event.target.value)} placeholder="Figma, FigJam, Illustrator" /></label>
    </div>
    <div className="space-y-3 rounded-lg border border-border bg-background p-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div><h5 className="text-sm font-semibold">Tools icons</h5><p className="mt-1 text-xs text-muted-foreground">Each tool gets a badge in the hero. Add or delete tools here, change the short label and colors, upload an icon image, or reset to the default brand style.</p></div>
        <button type="button" onClick={addTool} className="rounded-md border border-border px-3 py-1.5 text-xs font-medium hover:bg-accent">Add icon</button>
      </div>
      {toolNames.length ? toolNames.map((name) => {
        const custom = iconOverrides.find((icon) => icon.name.toLowerCase() === name.toLowerCase());
        const shown = toolIconFor(name, iconOverrides);
        return <div key={name} className="flex flex-wrap items-center gap-2 rounded-md border border-border/70 p-2">
          <span className="grid size-7 shrink-0 place-items-center rounded-md text-[11px] font-semibold" style={{ background: shown.bg, color: shown.color }}>{shown.label}</span>
          <span className="min-w-24 text-sm font-medium">{name}</span>
          <label className="flex items-center gap-1 text-xs text-muted-foreground">Label<input className="w-16 rounded-md border border-input bg-background px-2 py-1 text-sm text-foreground" value={String(custom?.label ?? "")} placeholder={shown.label} onChange={(event) => setToolIcon(name, { label: event.target.value })} /></label>
          <label className="flex items-center gap-1 text-xs text-muted-foreground">Background<input type="color" aria-label={`${name} icon background`} className="size-6 cursor-pointer rounded border border-input bg-transparent" value={colorValue(custom?.bg, shown.bg)} onChange={(event) => setToolIcon(name, { bg: event.target.value })} /></label>
          <label className="flex items-center gap-1 text-xs text-muted-foreground">Text<input type="color" aria-label={`${name} icon text color`} className="size-6 cursor-pointer rounded border border-input bg-transparent" value={colorValue(custom?.color, shown.color)} onChange={(event) => setToolIcon(name, { color: event.target.value })} /></label>
          <div className="ml-auto flex items-center gap-1.5">
            {custom && <button type="button" onClick={() => resetToolIcon(name)} className="rounded-md border border-border px-2 py-1 text-xs font-medium hover:bg-accent">Reset</button>}
            <button type="button" onClick={() => removeTool(name)} className="rounded-md border border-destructive/40 px-2 py-1 text-xs font-medium text-destructive hover:bg-destructive/10">Delete</button>
          </div>
          <div className="w-full border-t border-border/60 pt-2">
            <p className="mb-1.5 text-xs text-muted-foreground">Icon image - overrides the label and colors</p>
            <ImageUpload
              src={String(custom?.image ?? "")}
              guidance="Square icon recommended: 64 × 64 px (PNG, JPG or WebP). It is shown at 28 × 28 px in the hero, so keep the mark centered and simple."
              onUploaded={(src) => setToolIcon(name, { image: src })}
              onDeleted={() => setToolIcon(name, { image: "" })}
            />
          </div>
        </div>;
      }) : <p className="text-xs text-muted-foreground">Add tools in the field above to customize their icons.</p>}
    </div>
    <div className="space-y-3 rounded-lg border border-border bg-background p-3">
      <div><h5 className="text-sm font-semibold">Google Fonts</h5><p className="mt-1 text-xs text-muted-foreground">Choose a Google Font or enter another family name from fonts.google.com. The public overview loads the selected families.</p></div>
      {(["headingFont", "bodyFont"] as const).map((fontKey) => <label key={fontKey} className="block text-sm font-medium">{fontKey === "headingFont" ? "Heading font" : "Body font"}<input list={`project-google-fonts-${fontKey}`} className={inputClass} value={String(overview[fontKey] ?? "Inter Tight")} onChange={(event) => setOverview(fontKey, event.target.value)} placeholder="Type a Google Font name" /><datalist id={`project-google-fonts-${fontKey}`}>{projectOverviewFontOptions.map((font) => <option value={font} key={font} />)}</datalist></label>)}
    </div>
    <div className="space-y-3 rounded-lg border border-border bg-background p-3">
      <div><h5 className="text-sm font-semibold">Project FAQ</h5><p className="mt-1 text-xs text-muted-foreground">Use verified project details. The initial questions are generated from the project information until you edit them.</p></div>
      {projectFaqs.map((item, index) => <div key={index} className="space-y-2 rounded-md border border-border p-3">
        <label className="block text-sm font-medium">Question<Input className={inputClass} value={item.question} onChange={event => updateProjectFaq(index, "question", event.target.value)} /></label>
        <label className="block text-sm font-medium">Answer<Textarea className={inputClass} value={item.answer} onChange={event => updateProjectFaq(index, "answer", event.target.value)} /></label>
        <button type="button" className="text-xs text-destructive" onClick={() => setOverview("faqs", projectFaqs.filter((_, i) => i !== index))}>Remove question</button>
      </div>)}
      <button type="button" className="rounded-md border border-border px-3 py-2 text-xs" onClick={() => setOverview("faqs", [...projectFaqs, { question: "", answer: "" }])}>Add question</button>
    </div>
    </details>
  </section>;
}

function ProjectPageEditor({ value, path, onChange, onImageDeleted }: { value: JsonValue; path: (string | number)[]; onChange: (path: (string | number)[], value: JsonValue) => void; onImageDeleted: (src: string) => void }) {
  const data = isObject(value) ? value : {};
  const filters = Array.isArray(data.filters) ? data.filters.filter((item): item is string => typeof item === "string") : [];
  const projects = Array.isArray(data.items) ? data.items.filter(isObject) : [];
  const legacyCount = projects.filter(project => !isObject(project.overview) || !Array.isArray(project.overview.studioBlocks)).length;
  const convertLegacyProjects = () => {
    const next = projects.map(project => {
      if (isObject(project.overview) && Array.isArray(project.overview.studioBlocks)) return project;
      const overview = prepareProjectStudio({ ...defaultProjectOverview, ...(isObject(project.overview) ? project.overview : {}) });
      return { ...project, overview: overview as unknown as JsonValue };
    });
    onChange([...path, "items"], next);
  };
  const [newFilter, setNewFilter] = useState("");
  const [projectQuery, setProjectQuery] = useState("");
  const projectListRef = useRef<HTMLDivElement>(null);
  const visibleProjects = projects.map((project, index) => ({ project, index })).filter(({ project }) => `${String(project.title ?? "")} ${String(project.category ?? "")} ${String(project.overview && isObject(project.overview) ? project.overview.client ?? "" : "")} ${Array.isArray(project.tags) ? project.tags.join(" ") : ""}`.toLowerCase().includes(projectQuery.trim().toLowerCase()));

  const update = (key: string, nextValue: JsonValue) => onChange([...path, key], nextValue);
  const addFilter = (filter: string) => {
    const clean = filter.trim();
    if (!clean || filters.some((item) => item.toLowerCase() === clean.toLowerCase())) return;
    update("filters", [filters[0] ?? "All Projects", ...filters.slice(1), clean]);
    setNewFilter("");
  };
  const addProject = () => {
    const id = `project-${clientUuid()}`;
    update("items", [...projects, {
      id,
      slug: id,
      title: "New project",
      description: "<p>Write a project description. Select text and use the toolbar to format it.</p>",
      category: "UI/UX Design",
      tags: ["UI/UX Design"],
      image: "",
      imageAlt: "New project preview",
      overview: { ...createBlankProjectOverview(), studioBlocks: [] } as unknown as JsonValue,
    }]);
  };
  const moveProject = (index: number, delta: number) => {
    const nextIndex = index + delta;
    if (nextIndex < 0 || nextIndex >= projects.length) return;
    const nextProjects = [...projects];
    [nextProjects[index], nextProjects[nextIndex]] = [nextProjects[nextIndex], nextProjects[index]];
    update("items", nextProjects);
  };

  return <div className="space-y-8">
    <details className="group rounded-lg border border-border">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 [&::-webkit-details-marker]:hidden"><span><span className="block font-semibold">Page intro and controls</span><span className="mt-1 block text-xs text-muted-foreground">Edit the projects page heading, CTA, filters, and empty state.</span></span><span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full border border-border text-muted-foreground transition group-open:rotate-45">+</span></summary>
      <div className="space-y-4 border-t border-border p-4 md:p-5">
      <div className="grid gap-4 sm:grid-cols-2"><label className="block text-sm font-medium">SEO title<Input className={inputClass} value={String(data.metaTitle ?? "")} onChange={(event) => update("metaTitle", event.target.value)} /></label><label className="block text-sm font-medium">SEO description<Input className={inputClass} value={String(data.metaDescription ?? "")} onChange={(event) => update("metaDescription", event.target.value)} /></label></div>
      <label className="block text-sm font-medium">Heading<Input className={inputClass} value={String(data.heading ?? "")} onChange={(event) => update("heading", event.target.value)} /></label>
      <label className="block text-sm font-medium">Intro description<Textarea className="mt-1.5 min-h-24 resize-y" value={String(data.description ?? "")} onChange={(event) => update("description", event.target.value)} /></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium">Primary action label<Input className={inputClass} value={String(data.action ?? "")} onChange={(event) => update("action", event.target.value)} /></label>
          <label className="block text-sm font-medium">Primary action link<Input className={inputClass} value={String(data.actionHref ?? "")} onChange={(event) => update("actionHref", event.target.value)} placeholder="/home#contact" /></label>
        <label className="block text-sm font-medium">Show more label<Input className={inputClass} value={String(data.showMore ?? "")} onChange={(event) => update("showMore", event.target.value)} /></label>
        <label className="block text-sm font-medium">Statistic value<Input className={inputClass} value={String(data.statValue ?? "")} onChange={(event) => update("statValue", event.target.value)} /></label>
        <label className="block text-sm font-medium">Statistic label<Input className={inputClass} value={String(data.statLabel ?? "")} onChange={(event) => update("statLabel", event.target.value)} /></label>
      </div>
      <label className="block text-sm font-medium">Empty-filter message<Input className={inputClass} value={String(data.emptyMessage ?? "")} onChange={(event) => update("emptyMessage", event.target.value)} /></label>
      <div className="space-y-3">
        <div><h4 className="text-sm font-semibold">Project filters</h4><p className="mt-1 text-xs text-muted-foreground">These appear on the public page. A project appears under a filter only when it has that exact tag.</p></div>
        <label className="block text-sm font-medium">All projects filter label<Input className={inputClass} value={filters[0] ?? "All Projects"} onChange={(event) => update("filters", [event.target.value, ...filters.slice(1)])} /></label>
        <div className="flex flex-wrap gap-2">{filters.slice(1).map((filter, index) => { const filterIndex = index + 1; return <div key={`${filter}-${filterIndex}`} className="flex items-center gap-2 rounded-full border border-border bg-muted/25 py-1 pl-3 pr-1.5"><input aria-label={`Filter ${filterIndex + 1}`} className="w-36 bg-transparent text-sm outline-none" value={filter} onChange={(event) => update("filters", filters.map((item, i) => i === filterIndex ? event.target.value : item))} /><button type="button" className="rounded-full px-2 py-0.5 text-sm text-destructive hover:bg-destructive/10" aria-label={`Remove ${filter} filter`} onClick={() => update("filters", filters.filter((_, i) => i !== filterIndex))}>×</button></div>; })}</div>
        <div className="flex max-w-lg gap-2"><Input className={inputClass} value={newFilter} onChange={(event) => setNewFilter(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); addFilter(newFilter); } }} placeholder="Add a filter" /><button type="button" onClick={() => addFilter(newFilter)} className="mt-1.5 shrink-0 rounded-md border border-border px-3 text-sm font-medium hover:bg-accent">Add filter</button></div>
      </div>
      </div>
    </details>

    {legacyCount > 0 && <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 p-4">
      <div><p className="text-sm font-semibold">Move existing projects to Studio</p><p className="mt-1 text-xs text-muted-foreground">{legacyCount} legacy project{legacyCount === 1 ? "" : "s"}. Convert to editable blocks, review each draft, then save changes to publish.</p></div>
      <button type="button" onClick={convertLegacyProjects} className="rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-accent">Convert all to Studio</button>
    </div>}
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><h3 className="font-semibold">Projects ({projects.length})</h3><p className="mt-1 text-xs text-muted-foreground">Search for a project, then expand only the one you want to edit.</p></div><div className="flex flex-wrap items-center gap-2"><button type="button" onClick={() => projectListRef.current?.querySelectorAll<HTMLDetailsElement>("details[data-admin-project]").forEach((item) => { item.open = true; })} className="rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-accent">Expand all</button><button type="button" onClick={() => projectListRef.current?.querySelectorAll<HTMLDetailsElement>("details[data-admin-project]").forEach((item) => { item.open = false; })} className="rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-accent">Collapse all</button><button type="button" onClick={addProject} className="rounded-md bg-primary px-3.5 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90">Add project</button></div></div>
      <Input className={inputClass} value={projectQuery} onChange={(event) => setProjectQuery(event.target.value)} placeholder="Search title, category, client, or tag…" aria-label="Search projects" />
      <div ref={projectListRef} className="space-y-4">{visibleProjects.map(({ project, index }) => {
        const projectPath = [...path, "items", index];
        const tags = Array.isArray(project.tags) ? project.tags.filter((tag): tag is string => typeof tag === "string") : [];
        const setProject = (key: string, nextValue: JsonValue) => onChange([...projectPath, key], nextValue);
        const addTag = (tag: string) => { const clean = tag.trim(); if (clean && !tags.some((item) => item.toLowerCase() === clean.toLowerCase())) setProject("tags", [...tags, clean]); };
        const deleteProject = () => {
          if (!window.confirm(`Delete “${String(project.title ?? "this project")}”? Save changes to publish the deletion.`)) return;
          onChange([...path, "items"], projects.filter((_, projectIndex) => projectIndex !== index));
        };
        return <details data-admin-project key={String(project.id ?? index)} className="group rounded-xl border border-border bg-card shadow-sm">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-4 [&::-webkit-details-marker]:hidden md:px-5"><span className="flex min-w-0 items-center gap-3"><span className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-xs font-semibold">{String(index + 1).padStart(2, "0")}</span><span className="min-w-0"><span className="block truncate font-semibold">{String(project.title ?? "Untitled project")}</span><span className="mt-0.5 block truncate text-xs text-muted-foreground">{String(project.category ?? "Uncategorized")} · {tags.length} tags</span></span></span><span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full border border-border text-muted-foreground transition group-open:rotate-45">+</span></summary>
          <div className="space-y-5 border-t border-border p-4 md:p-5"><header className="flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-muted-foreground">Project details and overview content</p><div className="flex flex-wrap items-center gap-2"><a href={`/projects/${encodeURIComponent(String(project.slug || project.id))}`} target="_blank" rel="noreferrer" className="rounded-md border border-border px-3 py-1.5 text-sm font-medium hover:bg-accent">Preview overview ↗</a><button type="button" aria-label={`Move ${String(project.title ?? "project")} up`} disabled={index === 0} onClick={() => moveProject(index, -1)} className="rounded-md border border-border px-2.5 py-1.5 text-sm hover:bg-accent disabled:opacity-40">↑</button><button type="button" aria-label={`Move ${String(project.title ?? "project")} down`} disabled={index === projects.length - 1} onClick={() => moveProject(index, 1)} className="rounded-md border border-border px-2.5 py-1.5 text-sm hover:bg-accent disabled:opacity-40">↓</button><button type="button" onClick={deleteProject} className="rounded-md border border-destructive/40 px-3 py-1.5 text-sm font-medium text-destructive hover:bg-destructive/10">Delete project</button></div></header>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="block text-sm font-medium">Project title<Input className={inputClass} value={String(project.title ?? "")} onChange={(event) => setProject("title", event.target.value)} /></label>
            <label className="block text-sm font-medium">Category<Input className={inputClass} value={String(project.category ?? "")} onChange={(event) => setProject("category", event.target.value)} placeholder="e.g. UI/UX Design" /></label>
          </div>
          <label className="block text-sm font-medium">Project image alt text<Input className={inputClass} value={String(project.imageAlt ?? "")} onChange={(event) => setProject("imageAlt", event.target.value)} /></label>
          <div><p className="text-sm font-medium">Project image</p><ImageUpload src={String(project.image ?? "")} guidance={imageDimensionGuidance(["projectsPage", "items", "image"])} onUploaded={(src) => setProject("image", src)} onDeleted={(src, deleted) => { if (deleted) onImageDeleted(src); else setProject("image", ""); }} /></div>
          <div className="space-y-2"><div><p className="text-sm font-medium">Description</p><p className="mt-1 text-xs text-muted-foreground">Select any text to format it. Formatting is saved when you leave the editor, then click Save changes.</p></div><RichTextEditor key={String(project.id ?? index)} value={String(project.description ?? "")} onChange={(html) => setProject("description", html)} /></div>
          <div className="space-y-3 rounded-lg border border-border/70 p-3">
            <div><p className="text-sm font-medium">Tags</p><p className="mt-1 text-xs text-muted-foreground">Add preset tags or create your own. Tags also control which filter categories find this project.</p></div>
            <div className="flex flex-wrap gap-2">{tags.map((tag) => <span key={tag} className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs font-medium">{tag}<button type="button" onClick={() => setProject("tags", tags.filter((item) => item !== tag))} className="rounded-full px-1 text-base leading-none text-muted-foreground hover:text-destructive" aria-label={`Remove ${tag} tag`}>×</button></span>)}{!tags.length && <span className="text-xs text-muted-foreground">No tags added.</span>}</div>
            <div className="flex flex-wrap gap-2">
              <select aria-label="Choose a preset tag" defaultValue="" className="rounded-md border border-input bg-background px-3 py-2 text-sm" onChange={(event) => { if (event.target.value) addTag(event.target.value); event.target.value = ""; }}><option value="">Add preset tag…</option>{projectTagPresets.filter((tag) => !tags.some((current) => current.toLowerCase() === tag.toLowerCase())).map((tag) => <option value={tag} key={tag}>{tag}</option>)}</select>
              <CustomTagInput onAdd={addTag} />
            </div>
          </div>
          <ProjectOverviewEditor project={project} projectPath={projectPath} onChange={onChange} onImageDeleted={onImageDeleted} />
          </div>
        </details>;
      })}</div>
      {projects.length > 0 && !visibleProjects.length && <div className="rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">No projects match “{projectQuery}”.</div>}
      {!projects.length && <div className="rounded-lg border border-dashed border-border p-8 text-center text-sm text-muted-foreground">No project cards yet. Add a project to start building the gallery.</div>}
    </section>
  </div>;
}

function CustomTagInput({ onAdd }: { onAdd: (tag: string) => void }) {
  const [tag, setTag] = useState("");
  const submit = () => { if (!tag.trim()) return; onAdd(tag); setTag(""); };
  return <div className="flex gap-2"><input className="min-w-0 rounded-md border border-input bg-background px-3 py-2 text-sm" aria-label="Custom tag" placeholder="Custom tag" value={tag} onChange={(event) => setTag(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); submit(); } }} /><button type="button" onClick={submit} className="rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-accent">Add tag</button></div>;
}

type EmailSettingsForm = {
  host: string;
  port: string;
  username: string;
  fromAddress: string;
  configured: boolean;
  passwordConfigured: boolean;
};

function EmailSettingsEditor() {
  const [settings, setSettings] = useState<EmailSettingsForm>({ host: "mail.codesignforge.com", port: "465", username: "hello@codesignforge.com", fromAddress: "hello@codesignforge.com", configured: false, passwordConfigured: false });
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [passwordInputEnabled, setPasswordInputEnabled] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [feedbackIsError, setFeedbackIsError] = useState(false);
  const [savedValues, setSavedValues] = useState<Pick<EmailSettingsForm, "host" | "port" | "username" | "fromAddress"> | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/email-settings", { cache: "no-store" }).then(async (response) => {
      const data = await response.json();
      if (response.status === 401) { window.location.assign("/admin"); return; }
      if (!response.ok) throw new Error(data.error ?? "Could not load email settings.");
      if (active) {
        const loaded = { ...data.settings, port: String(data.settings.port) };
        setSettings(loaded);
        setSavedValues({ host: loaded.host, port: loaded.port, username: loaded.username, fromAddress: loaded.fromAddress });
      }
    }).catch((error: Error) => {
      if (active) { setFeedback(error.message); setFeedbackIsError(true); }
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const save = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true); setFeedback(""); setFeedbackIsError(false);
    try {
      const response = await fetch("/api/admin/email-settings", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...settings, port: Number(settings.port), password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not save email settings.");
      const saved = { ...data.settings, port: String(data.settings.port) };
      setSettings(saved);
      setSavedValues({ host: saved.host, port: saved.port, username: saved.username, fromAddress: saved.fromAddress });
      setPassword("");
      setFeedback("Email settings saved securely.");
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Could not save email settings.");
      setFeedbackIsError(true);
    } finally { setSaving(false); }
  };

  const sendTest = async () => {
    setTesting(true); setFeedback(""); setFeedbackIsError(false);
    try {
      const response = await fetch("/api/admin/email-settings/test", { method: "POST" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "SMTP test failed.");
      setFeedback(data.message ?? "Test email sent.");
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "SMTP test failed.");
      setFeedbackIsError(true);
    } finally { setTesting(false); }
  };

  const update = (key: keyof Omit<EmailSettingsForm, "configured" | "passwordConfigured">, value: string) => setSettings((current) => ({ ...current, [key]: value }));
  const fieldClass = `${inputClass} max-w-2xl`;
  const fieldLabelClass = "flex max-w-2xl flex-col text-sm font-medium";
  const hasUnsavedSettings = !savedValues || settings.host !== savedValues.host || settings.port !== savedValues.port || settings.username !== savedValues.username || settings.fromAddress !== savedValues.fromAddress || Boolean(password);

  if (loading) return <p className="text-sm text-muted-foreground">Loading email settings…</p>;

  return <div className="max-w-3xl space-y-6">
    <div className="rounded-lg border border-border bg-muted/35 p-4 text-sm leading-6 text-muted-foreground">
      SMTP password is encrypted before it is saved to the database. It is never sent back to this page. Leave the password field empty to keep the saved password.
    </div>
    <form onSubmit={save} className="space-y-5">
      <label className={fieldLabelClass}>SMTP host<input required className={fieldClass} value={settings.host} onChange={(event) => update("host", event.target.value)} placeholder="mail.codesignforge.com" autoComplete="off" /></label>
      <label className={fieldLabelClass}>SMTP port<input required type="number" min="1" max="65535" className={fieldClass} value={settings.port} onChange={(event) => update("port", event.target.value)} placeholder="465" /></label>
      <label className={fieldLabelClass}>SMTP username<input required type="email" className={fieldClass} value={settings.username} onChange={(event) => update("username", event.target.value)} autoComplete="username" /></label>
      <label className={fieldLabelClass}>Sender email<input required type="email" className={fieldClass} value={settings.fromAddress} onChange={(event) => update("fromAddress", event.target.value)} autoComplete="email" /></label>
      <label className={fieldLabelClass}>Mailbox password<input type="password" name="newSmtpSecret" className={fieldClass} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={settings.passwordConfigured ? "Saved securely — leave blank to keep it" : "Enter the mailbox password"} autoComplete="new-password" autoCorrect="off" spellCheck={false} readOnly={!passwordInputEnabled} onFocus={() => setPasswordInputEnabled(true)} /></label>
      <div className="flex flex-wrap items-center gap-3 pt-2">
        <button type="submit" disabled={saving || loading} className="rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm hover:opacity-90 disabled:cursor-wait disabled:opacity-60">{saving ? "Saving…" : "Save email settings"}</button>
        <button type="button" onClick={sendTest} disabled={!settings.configured || hasUnsavedSettings || testing || saving} className="rounded-md border border-border px-4 py-2.5 text-sm font-semibold hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50">{testing ? "Sending test…" : `Send test to ${settings.username || "mailbox"}`}</button>
        <span className={`text-sm ${settings.configured ? "text-emerald-700" : "text-muted-foreground"}`}>{settings.configured ? "SMTP is configured" : "Not configured"}</span>
      </div>
    </form>
    {feedback && <p role="status" className={`rounded-md border px-3 py-2 text-sm ${feedbackIsError ? "border-destructive/30 bg-destructive/10 text-destructive" : "border-emerald-500/30 bg-emerald-500/10 text-emerald-700"}`}>{feedback}</p>}
  </div>;
}

function FieldEditor({ value, path, onChange, allowImageUpload = true, onImageDeleted }: { value: JsonValue; path: (string | number)[]; onChange: (path: (string | number)[], value: JsonValue) => void; allowImageUpload?: boolean; onImageDeleted?: (src: string) => void }) {
  const key = String(path[path.length - 1] ?? "Content");
  if (Array.isArray(value)) {
    return <div className="space-y-3 rounded-lg border border-border/70 p-3">
      <div className="flex items-center justify-between gap-2"><span className="text-sm font-medium">{titleFor(key)} <span className="text-xs text-muted-foreground">({value.length})</span></span><button type="button" className="rounded-md border border-border px-2.5 py-1.5 text-xs font-medium hover:bg-accent" onClick={() => onChange(path, [...value, value.length ? structuredClone(value[value.length - 1]) : ""])}>Add item</button></div>
      {value.map((item, index) => <div className="admin-array-item" key={index}><div className="min-w-0"><FieldEditor value={item} path={[...path, index]} onChange={onChange} allowImageUpload={allowImageUpload} onImageDeleted={onImageDeleted} /></div><button type="button" disabled={value.length === 1} aria-label={`Delete ${titleFor(key)} item ${index + 1}`} className="admin-side-delete" onClick={() => onChange(path, value.filter((_, i) => i !== index))}><Trash2 size={16} /><span>Delete</span></button></div>)}
    </div>;
  }
  if (isObject(value)) return <fieldset className="space-y-3"><legend className="mb-2 text-sm font-semibold">{titleFor(key)}</legend><div className="space-y-3">{Object.entries(value).map(([childKey, childValue]) => <FieldEditor key={childKey} value={childValue} path={[...path, childKey]} onChange={onChange} allowImageUpload={allowImageUpload} onImageDeleted={onImageDeleted} />)}</div></fieldset>;
  const id = path.join("-");
  if (typeof value === "boolean") return <label htmlFor={id} className="flex items-center justify-between gap-4 rounded-lg border border-border px-3 py-2.5 text-sm"><span>{titleFor(key)}</span><input id={id} type="checkbox" checked={value} onChange={(event) => onChange(path, event.target.checked)} className="size-4 accent-primary" /></label>;
  const isVideoField = path.some((part) => String(part).toLowerCase() === "video");
  const imageField = allowImageUpload && !isVideoField && typeof value === "string" && (/(?:image(?:src|url)?|brandmark|wordmark|poster|iconsrc|iconurl)$/i.test(key) || /^(?:icon|src)$/i.test(key) || path.includes("artPieces"));
  return <div className="block text-sm font-medium"><label htmlFor={id}>{titleFor(key)}</label>
    {typeof value === "number" ? <input id={id} className={inputClass} type="number" value={value} onChange={(event) => onChange(path, Number(event.target.value))} /> :
      key === "description" || key === "quote" || key === "heading" || key === "headline" || key === "text" || key === "answer" || (typeof value === "string" && (value.length > 160 || value.includes("\n"))) ? <textarea id={id} className={`${inputClass} min-h-24 resize-y`} value={value ?? ""} onChange={(event) => onChange(path, event.target.value)} /> :
        <input id={id} className={inputClass} type="text" value={value ?? ""} onChange={(event) => onChange(path, event.target.value)} />}
    {imageField && <ImageUpload src={value} guidance={imageDimensionGuidance(path)} onUploaded={(src) => onChange(path, src)} onDeleted={(src, deleted) => {
      if (deleted && onImageDeleted) onImageDeleted(src);
      else onChange(path, "");
    }} />}
  </div>;
}

function HeroLinesEditor({ label, guidance, value, onChange }: { label: string; guidance: string; value: string; onChange: (value: string) => void }) {
  const lines = value.split(/\r?\n/);
  const updateLine = (index: number, value: string) => onChange(lines.map((line, lineIndex) => lineIndex === index ? value : line).join("\n"));
  const moveLine = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= lines.length) return;
    const next = [...lines];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next.join("\n"));
  };
  const removeLine = (index: number) => onChange(lines.length === 1 ? "" : lines.filter((_, lineIndex) => lineIndex !== index).join("\n"));

  return <section className="space-y-3 rounded-lg border border-border/70 bg-muted/15 p-3">
    <div className="flex flex-wrap items-end justify-between gap-2">
      <div><h3 className="text-sm font-semibold">{label}</h3><p className="mt-1 text-xs leading-5 text-muted-foreground">{guidance}</p></div>
      <button type="button" className="rounded-md border border-border px-3 py-1.5 text-xs font-medium hover:bg-accent" onClick={() => onChange([...lines, ""].join("\n"))}>Add line</button>
    </div>
    <div className="space-y-2">{lines.map((line, index) => <div key={index} className="flex min-w-0 items-center gap-2 rounded-md border border-border/70 bg-background p-2">
      <span className="w-12 shrink-0 text-xs font-medium text-muted-foreground">Line {index + 1}</span>
      <Input className="min-w-0 flex-1" aria-label={`Hero heading line ${index + 1}`} value={line} onChange={(event) => updateLine(index, event.target.value)} placeholder="Write this line" />
      <div className="flex shrink-0 gap-1">
        <button type="button" aria-label={`Move line ${index + 1} up`} title="Move up" disabled={index === 0} onClick={() => moveLine(index, -1)} className="grid size-8 place-items-center rounded-md border border-border text-sm hover:bg-accent disabled:opacity-40">↑</button>
        <button type="button" aria-label={`Move line ${index + 1} down`} title="Move down" disabled={index === lines.length - 1} onClick={() => moveLine(index, 1)} className="grid size-8 place-items-center rounded-md border border-border text-sm hover:bg-accent disabled:opacity-40">↓</button>
        <button type="button" aria-label={`Remove line ${index + 1}`} title="Remove line" disabled={lines.length === 1} onClick={() => removeLine(index)} className="grid size-8 place-items-center rounded-md border border-destructive/30 text-destructive hover:bg-destructive/10 disabled:opacity-40">×</button>
      </div>
    </div>)}</div>
  </section>;
}

function ServiceDetailsEditor({ value, services, path, onChange }: { value: JsonValue; services: ServiceRecord[]; path: (string | number)[]; onChange: (path: (string | number)[], value: JsonValue) => void }) {
  const options = services.filter((service, index) => services.findIndex((candidate) => serviceSlug(candidate.title) === serviceSlug(service.title)) === index);
  const [selectedSlug, setSelectedSlug] = useState(() => serviceSlug(options[0]?.title ?? ""));
  const service = options.find((item) => serviceSlug(item.title) === selectedSlug) ?? options[0];
  if (!service) return <p className="rounded-lg border border-dashed border-border p-6 text-sm text-muted-foreground">Add a service in Services → Service list to create its detail page content.</p>;

  const overrides = isObject(value) && isObject(value.overrides) ? value.overrides : {};
  const storedOverride = isObject(overrides[selectedSlug]) ? overrides[selectedSlug] : {};
  const copy = getServiceDetailCopy(service, storedOverride as Partial<ServiceDetailCopy>);
  const detailPath = [...path, "overrides", selectedSlug];

  return <div className="space-y-5">
    <section className="space-y-4 rounded-lg border border-border p-4 md:p-5">
      <div><h3 className="font-semibold">Individual service detail pages</h3><p className="mt-1 text-xs leading-5 text-muted-foreground">Choose a service, then edit its hero, about content, design offerings, and process timeline. Unedited fields keep their built-in copy.</p></div>
      <label className="block max-w-xl text-sm font-medium">Service<select className={inputClass} value={serviceSlug(service.title)} onChange={(event) => setSelectedSlug(event.target.value)}>{options.map((item) => <option value={serviceSlug(item.title)} key={serviceSlug(item.title)}>{item.title}</option>)}</select></label>
      <button type="button" onClick={() => onChange(detailPath, {})} className="rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-accent">Reset this service to default copy</button>
    </section>
    <FieldEditor value={copy as unknown as JsonValue} path={detailPath} onChange={onChange} allowImageUpload onImageDeleted={(src) => {
      const walk = (item: JsonValue): JsonValue => {
        if (item === src) return "";
        if (Array.isArray(item)) return item.map(walk);
        if (isObject(item)) return Object.fromEntries(Object.entries(item).map(([key, child]) => [key, walk(child)]));
        return item;
      };
      onChange(path, walk(value));
    }} />
  </div>;
}

export function AdminEditor({ initialContent }: { initialContent: SiteContent }) {
  const router = useRouter();
  const [content, setContent] = useState(initialContent as unknown as JsonValue);
  const savedContent = useRef(initialContent as unknown as JsonValue);
  const [active, setActive] = useState("hero");
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [contentLoaded, setContentLoaded] = useState(false);
  const activeSection = editorSections.find((section) => section.id === active) ?? editorSections[0];

  useEffect(() => {
    fetch("/api/admin/content", { cache: "no-store" }).then(async (response) => {
      if (response.status === 401) { window.location.assign("/admin"); return; }
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      const loadedContent = {
        ...data.content,
        privacyPolicy: data.content.privacyPolicy ?? (initialContent as SiteContent & { privacyPolicy?: string }).privacyPolicy,
        termsConditions: data.content.termsConditions ?? (initialContent as SiteContent & { termsConditions?: string }).termsConditions,
        privacyPolicyBackground: data.content.privacyPolicyBackground ?? (initialContent as SiteContent & { privacyPolicyBackground?: string }).privacyPolicyBackground ?? "",
      };
      setContent(loadedContent);
      savedContent.current = loadedContent;
      setSavedAt(data.updatedAt);
      setContentLoaded(true);
    }).catch((error: Error) => setStatus(error.message));
  }, []);

  const updateAtPath = (path: (string | number)[], nextValue: JsonValue) => {
    setContent((current) => {
      const root = structuredClone(current) as JsonValue;
      let node = root as Record<string | number, JsonValue>;
      for (let index = 0; index < path.length - 1; index += 1) {
        const part = path[index];
        const nextPart = path[index + 1];
        if (node[part] === undefined || node[part] === null) node[part] = typeof nextPart === "number" ? [] : {};
        node = node[part] as Record<string | number, JsonValue>;
      }
      node[path[path.length - 1]] = nextValue;
      return root;
    });
    setStatus("Unsaved changes");
  };

  const clearDeletedImageReferences = (src: string) => {
    const clear = (value: JsonValue): JsonValue => {
      if (value === src) return "";
      if (typeof value === "string" && value.includes(src)) {
        const escapedSrc = src.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        return value.replace(new RegExp(`<img\\b(?=[^>]*\\bsrc\\s*=\\s*(?:\\"${escapedSrc}\\"|'${escapedSrc}'))[^>]*>`, "gi"), "");
      }
      if (Array.isArray(value)) return value.map(clear);
      if (isObject(value)) return Object.fromEntries(Object.entries(value).map(([key, child]) => [key, clear(child)]));
      return value;
    };
    setContent((current) => clear(current));
    savedContent.current = clear(savedContent.current);
    setStatus("Image deleted. Save any remaining edits when ready.");
  };

  const save = async () => {
    if (!contentLoaded) { setStatus("Reload the editor before saving."); return; }
    setSaving(true); setStatus("");
    try {
      const response = await fetch("/api/admin/content", { method: "PUT", headers: { "content-type": "application/json", "if-match": savedAt ?? "none" }, body: JSON.stringify(content) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not save changes.");
      const oldVideo = isObject(savedContent.current) && isObject(savedContent.current.video) ? savedContent.current.video.src : null;
      const newVideo = isObject(content) && isObject(content.video) ? content.video.src : null;
      savedContent.current = structuredClone(content);
      setSavedAt(result.updatedAt); setStatus("Changes saved");
      router.refresh();
      if (typeof oldVideo === "string" && oldVideo !== newVideo) {
        const match = /^\/api\/media\/videos\/([0-9a-f-]{36})$/i.exec(oldVideo);
        if (match) await fetch(`/api/admin/video/${match[1]}`, { method: "DELETE" });
      }
    } catch (error) { setStatus(error instanceof Error ? error.message : "Could not save changes."); }
    finally { setSaving(false); }
  };

  const activeValue = activeSection.path.reduce<JsonValue | undefined>((value, part) => isObject(value as JsonValue) ? (value as { [key: string]: JsonValue })[part] : undefined, content);
  // Form fields are edited once in Global components. Keep the surrounding
  // page-specific contact copy available in its original sections.
  const sectionEditorValue = ["aboutPage.contact", "servicePage.contact"].includes(activeSection.id) && activeValue && isObject(activeValue)
    ? Object.fromEntries(Object.entries(activeValue).filter(([key]) => key !== "form"))
    : activeValue;
  const featuredProjects = isObject(content) && isObject(content.projectsPage) && Array.isArray(content.projectsPage.items)
    ? content.projectsPage.items.filter(isObject).map(p => ({ id: String(p.id ?? ""), title: String(p.title ?? "Untitled project"), category: String(p.category ?? ""), hasImage: Boolean(p.image || (isObject(p.overview) && p.overview.heroImage)) })).filter(p => p.id) : [];
  const serviceItems = isObject(content) && isObject(content.servicePage) && isObject(content.servicePage.services) && Array.isArray(content.servicePage.services.items)
    ? content.servicePage.services.items.filter(isObject).map((item) => ({ title: String(item.title ?? ""), description: String(item.description ?? ""), bullets: Array.isArray(item.bullets) ? item.bullets.filter((bullet): bullet is string => typeof bullet === "string") : [], imageSrc: String(item.imageSrc ?? ""), imageAlt: String(item.imageAlt ?? "") }))
    : [];
  const servicePreviewSlug = serviceItems[0] ? serviceSlug(serviceItems[0].title) : "";
  const previewHref = activeSection.id === "portfolio" ? "/#projects" : activeSection.id === "termsConditions" ? "/terms-and-conditions" : activeSection.id === "bookingUrl" ? "/booking" : activeSection.group === "legal" ? "/privacy-policy" : activeSection.group === "serviceDetails" && servicePreviewSlug ? `/services/${servicePreviewSlug}` : activeSection.group === "servicesPage" ? "/services" : activeSection.group === "projectsPage" ? "/projects" : activeSection.group === "aboutPage" ? "/about" : "/";

  return <AdminShell title={activeSection.label} groups={sectionGroups} active={active} onSelect={setActive} previewHref={previewHref}>
    <main className="admin-editor-content min-w-0">
      <div className="admin-page-heading"><div><p className="text-sm font-medium text-muted-foreground">{sectionGroups.find((group) => group.id === activeSection.group)?.label} / Content editor</p><h1 className="mt-2">{activeSection.label}</h1><p className="mt-2 text-sm text-muted-foreground">Manage the content published on your website.</p></div>
        {activeSection.id !== "emailSettings" && <Button type="button" size="lg" disabled={saving || !contentLoaded} onClick={save}>{saving ? "Saving…" : "Save changes"}</Button>}
      </div>
        {status && <div role="status" className={`mb-4 rounded-lg border px-4 py-3 text-sm ${status.includes("saved") || status.includes("deleted") ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700" : status.includes("Unsaved") ? "border-amber-500/30 bg-amber-500/10 text-amber-700" : "border-destructive/30 bg-destructive/10 text-destructive"}`}>{status}</div>}
        {activeSection.id === "emailSettings" ? <Card className="gap-0 rounded-xl py-0 p-4 md:p-6"><div className="mb-5 border-b border-border pb-4"><h2 className="text-base font-semibold">Mailbox SMTP configuration</h2><p className="mt-1 text-sm text-muted-foreground">These settings are used by every contact form on the site.</p></div><EmailSettingsEditor /></Card> : <Card className="gap-0 rounded-xl py-0 p-4 md:p-6"><div className="mb-5 flex items-center justify-between border-b border-border pb-4"><div><h2 className="text-base font-semibold">{activeSection.label}</h2><p className="mt-1 text-sm text-muted-foreground">Update this section’s published content.</p></div><Badge variant="secondary">Live content</Badge></div>
          {activeSection.id === "video" && isObject(content) && <VideoUpload src={String((content.video as Record<string, JsonValue>)?.src ?? "")} onUploaded={(src) => updateAtPath(["video", "src"], src)} onDeleted={() => updateAtPath(["video", "src"], "")} />}
          {activeSection.id === "brandColors" && <div className="max-w-xl space-y-4">
            <p className="text-sm text-muted-foreground">Set the primary color for buttons, links, gradients and brand illustrations across the website. Save changes to publish.</p>
            <label className="block text-sm font-medium">Primary color
              <div className="mt-2 flex items-center gap-3">
                <input type="color" aria-label="Choose primary color" className="h-10 w-14 cursor-pointer rounded border border-border bg-background" value={normalizeBrandPrimary((activeValue && isObject(activeValue)) ? activeValue.primary : undefined)} onChange={(event) => updateAtPath(["brandColors", "primary"], event.target.value)} />
                <Input className={inputClass} aria-label="Primary color hex" value={String((activeValue && isObject(activeValue)) ? activeValue.primary ?? "" : DEFAULT_BRAND_PRIMARY)} onChange={(event) => updateAtPath(["brandColors", "primary"], event.target.value)} placeholder="#ff3c00" maxLength={7} />
              </div>
            </label>
            <div className="rounded-lg border border-border p-4">
              <p className="mb-3 text-xs text-muted-foreground">Color preview</p>
              <div className="h-16 rounded-md" style={{ background: `linear-gradient(110deg, #0b0b0b, ${normalizeBrandPrimary((activeValue && isObject(activeValue)) ? activeValue.primary : undefined)})` }} />
            </div>
            <button type="button" className="rounded-md border border-border px-3 py-2 text-sm" onClick={() => updateAtPath(["brandColors", "primary"], DEFAULT_BRAND_PRIMARY)}>Reset to default</button>
          </div>}
          {activeSection.id === "bookingUrl" && <div className="max-w-3xl space-y-4">
            <div><label htmlFor="admin-booking-url" className="text-sm font-medium">Cal.com booking URL</label><p className="mt-1 text-xs leading-5 text-muted-foreground">This link is used by the site’s booking buttons and the /booking route. Paste your full HTTPS Cal.com event link.</p><input id="admin-booking-url" type="url" required className={inputClass} value={String(activeValue ?? "")} onChange={(event) => updateAtPath(["bookingUrl"], event.target.value)} placeholder="https://cal.com/codesignforge/30min" /></div>
            <p className="rounded-md border border-border bg-muted/30 px-3 py-2 text-xs leading-5 text-muted-foreground">Only secure Cal.com links are accepted. Save changes to publish the new destination.</p>
          </div>}
          {activeSection.id === "privacyPolicy" && <div className="space-y-5">
            <section className="rounded-lg border border-border bg-muted/15 p-4">
              <h3 className="text-sm font-semibold">Hero background image</h3>
              <p className="mt-1 text-xs leading-5 text-muted-foreground">The image appears behind the hero’s existing gradient and glass lines. Leave it empty to keep the original gradient background.</p>
              <ImageUpload src={String(isObject(content) ? content.privacyPolicyBackground ?? "" : "")} guidance={imageDimensionGuidance(["privacyPolicyBackground"])} onUploaded={(src) => updateAtPath(["privacyPolicyBackground"], src)} onDeleted={(src, deleted) => { if (deleted) clearDeletedImageReferences(src); else updateAtPath(["privacyPolicyBackground"], ""); }} />
            </section>
            <div className="space-y-3"><div><p className="text-sm font-medium">Privacy Policy content</p><p className="mt-1 text-xs leading-5 text-muted-foreground">The editor displays the same heading, paragraph, list, and spacing hierarchy used on the published page. Select text to format it, or place the cursor in a block and choose a block style.</p></div><div className="flex flex-wrap gap-2 text-xs"><span className="rounded-md border border-border bg-muted/40 px-2 py-1"><b>H2</b> Section heading</span><span className="rounded-md border border-border bg-muted/40 px-2 py-1"><b>H3</b> Subheading</span><span className="rounded-md border border-border bg-muted/40 px-2 py-1"><b>Paragraph</b> Body text</span><span className="rounded-md border border-border bg-muted/40 px-2 py-1"><b>• List</b> Bullet points</span></div><RichTextEditor variant="policy" label="Privacy Policy rich text editor" value={String(activeValue ?? "")} onChange={(html) => updateAtPath(["privacyPolicy"], html)} /></div>
          </div>}
          {activeSection.id === "termsConditions" && <div className="space-y-3">
            <div><p className="text-sm font-medium">Terms & Conditions content</p><p className="mt-1 text-xs leading-5 text-muted-foreground">Use the rich text controls to edit section headings, subheadings, paragraphs, and lists. The published page follows the same layout as Privacy Policy.</p></div>
            <div className="flex flex-wrap gap-2 text-xs"><span className="rounded-md border border-border bg-muted/40 px-2 py-1"><b>H2</b> Section heading</span><span className="rounded-md border border-border bg-muted/40 px-2 py-1"><b>H3</b> Subheading</span><span className="rounded-md border border-border bg-muted/40 px-2 py-1"><b>Paragraph</b> Body text</span><span className="rounded-md border border-border bg-muted/40 px-2 py-1"><b>• List</b> Bullet points</span></div>
            <RichTextEditor variant="policy" label="Terms and Conditions rich text editor" value={String(activeValue ?? "")} onChange={(html) => updateAtPath(["termsConditions"], html)} />
          </div>}
          <div className="space-y-5">{activeSection.id === "globalContact" && <p className="rounded-md border border-border bg-muted/30 p-3 text-xs text-muted-foreground">The homepage contact section and shared form settings are managed here. Form labels, options and buttons update across all pages after saving.</p>}{["aboutPage.contact", "servicePage.contact"].includes(activeSection.id) && <p className="rounded-md border border-border bg-muted/30 p-3 text-xs text-muted-foreground">Edit shared form fields under Global components → Contact form.</p>}{activeSection.id === "faq.pricing" && <p className="rounded-md border border-border bg-muted/30 p-3 text-xs text-muted-foreground">Use {"{{starterPrice}}"}, {"{{professionalPrice}}"} and {"{{businessPrice}}"} to insert the current monthly prices automatically.</p>}
          {activeSection.id === "hero" && isObject(activeValue as JsonValue) && activeValue ? <>
            <HeroLinesEditor label="Heading lines" guidance="Each field is one line in the hero. Long lines wrap naturally on mobile. Use Heading Emphasis below to style selected words." value={String((activeValue as Record<string, JsonValue>).heading ?? "")} onChange={(heading) => updateAtPath(["hero", "heading"], heading)} />
            <HeroLinesEditor label="Description lines" guidance="Each field is one line in the hero description. Long lines wrap naturally on smaller screens." value={String((activeValue as Record<string, JsonValue>).description ?? "")} onChange={(description) => updateAtPath(["hero", "description"], description)} />
            <FieldEditor value={Object.fromEntries(Object.entries(activeValue as Record<string, JsonValue>).filter(([key]) => key !== "heading" && key !== "description"))} path={activeSection.path} onChange={updateAtPath} allowImageUpload onImageDeleted={clearDeletedImageReferences} />
          </> : (activeSection.id === "caseStudies" || activeSection.id === "servicePage.caseStudies") && isObject(activeValue as JsonValue) && activeValue ? <>
            <FeaturedProjectPicker projects={featuredProjects} records={(isObject(content) && isObject(content.projectsPage) && Array.isArray(content.projectsPage.items) ? content.projectsPage.items.filter(isObject) : []) as unknown as OverviewProject[]} value={Array.isArray((activeValue as Record<string, JsonValue>).featuredProjectIds) ? featuredIds((activeValue as Record<string, JsonValue>).featuredProjectIds) : null} onChange={ids => updateAtPath([...activeSection.path, "featuredProjectIds"], ids)} />
            <FieldEditor value={Object.fromEntries(Object.entries(activeValue as Record<string, JsonValue>).filter(([key]) => key !== "items" && key !== "featuredProjectIds"))} path={activeSection.path} onChange={updateAtPath} />
          </> : activeSection.id === "projectsPage.gallery"
            ? <ProjectPageEditor value={activeValue ?? {}} path={activeSection.path} onChange={updateAtPath} onImageDeleted={clearDeletedImageReferences} />
            : activeSection.id === "portfolio"
              ? <PortfolioCarouselEditor value={activeValue ?? {}} demoCards={portfolioCards({}, isObject(content) ? content.caseStudies : null)} path={activeSection.path} onChange={updateAtPath} onImageDeleted={clearDeletedImageReferences} />
              : activeSection.id === "servicePage.images"
                ? <ServicesImagesEditor value={activeValue ?? {}} path={activeSection.path} onChange={updateAtPath} onImageDeleted={clearDeletedImageReferences} />
                : activeSection.id === "servicePage.details"
              ? <ServiceDetailsEditor value={activeValue ?? {}} services={serviceItems} path={activeSection.path} onChange={updateAtPath} />
              : activeSection.id !== "privacyPolicy" && activeSection.id !== "termsConditions" && activeSection.id !== "bookingUrl" && activeSection.id !== "brandColors" && sectionEditorValue !== undefined && <FieldEditor value={sectionEditorValue} path={activeSection.path} onChange={updateAtPath} allowImageUpload onImageDeleted={clearDeletedImageReferences} />}</div>
        </Card>}
        <p className="mt-4 text-xs text-muted-foreground">{savedAt ? `Last saved ${new Date(savedAt).toLocaleString()}` : "Content will be saved to the website database."}</p>
    </main>
  </AdminShell>;
}
