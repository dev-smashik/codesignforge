"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight, BookOpen, ChevronDown, ChevronRight, ExternalLink, LayoutDashboard, LogOut, Menu, Search, Settings2, ShieldCheck, Users, House, BriefcaseBusiness, PanelsTopLeft, FolderKanban, Newspaper, SlidersHorizontal, Scale, Palette, Cog, FileText, UserRound, Boxes, Mail, type LucideIcon } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import "./admin-theme.css";

type NavigationGroup = { id: string; label: string; sections: { id: string; label: string }[] };
const groupIcons: Record<string, LucideIcon> = { globalComponents: Boxes, home: House, aboutPage: Users, servicesPage: BriefcaseBusiness, serviceDetails: PanelsTopLeft, projectsPage: FolderKanban, blogPage: Newspaper, other: SlidersHorizontal, legal: Scale, appearance: Palette, settings: Cog };
function sectionIcon(label: string): LucideIcon {
  if (/contact form/i.test(label)) return Mail;
  if (/hero/i.test(label)) return PanelsTopLeft;
  if (/seo/i.test(label)) return Search;
  if (/color|appearance/i.test(label)) return Palette;
  if (/team|about|trusted/i.test(label)) return Users;
  if (/settings|email/i.test(label)) return Settings2;
  if (/project|portfolio|carousel/i.test(label)) return FolderKanban;
  if (/service/i.test(label)) return BriefcaseBusiness;
  if (/legal|policy|terms/i.test(label)) return Scale;
  return FileText;
}

export function AdminShell({ children, title, groups, active, onSelect, previewHref = "/" }: {
  children: ReactNode; title: string; groups?: NavigationGroup[]; active?: string;
  onSelect?: (id: string) => void; previewHref?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const activeGroup = groups?.find(group => group.sections.some(section => section.id === active))?.id;
  const [expanded, setExpanded] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [profile, setProfile] = useState({ name: "Main Admin", avatar: "" });
  useEffect(() => {
    let live = true;
    const load = () => { void fetch("/api/admin/profile", { cache: "no-store" }).then(r => r.ok ? r.json() : null).then(p => { if (live && p) setProfile(p); }).catch(() => {}); };
    load(); window.addEventListener("admin-profile-updated", load);
    return () => { live = false; window.removeEventListener("admin-profile-updated", load); };
  }, []);
  async function logout() {
    setSigningOut(true);
    try { await fetch("/api/admin/logout", { method: "POST" }); window.location.assign("/admin"); }
    finally { setSigningOut(false); }
  }
  const navigation = (close?: () => void) => <>
    <Link href="/admin" className="admin-brand" onClick={close}><span className="admin-brand-mark"><Image src="/assets/codesign-forge-admin-logo.png" alt="" width={40} height={40} /></span><span><strong>Codesign Forge</strong><small>Admin console</small></span></Link>
    <nav className="admin-navigation" aria-label="Admin navigation">
      <div className="admin-nav-caption">Workspace</div>
      <Link href="/admin" className={`admin-nav-link ${groups ? "is-current" : ""}`} onClick={close}><LayoutDashboard size={18} /> Content editor</Link>
      <Link href="/admin/blog" className={`admin-nav-link ${title === "Blog manager" ? "is-current" : ""}`} onClick={close}><BookOpen size={18} /> Blog manager</Link>
      <Link href="/workspace" className="admin-nav-link" onClick={close}><Users size={18} /> Team workspace <ArrowUpRight className="admin-nav-external" size={14} /></Link>
      <Link href="/admin/security" className={`admin-nav-link ${title === "Security" ? "is-current" : ""}`} onClick={close}><ShieldCheck size={18} /> Security</Link>
      <Link href="/admin/profile" className={`admin-nav-link ${title === "My profile" ? "is-current" : ""}`} onClick={close}><UserRound size={18} /> My profile</Link>
      {groups && <><div className="admin-nav-caption admin-nav-caption-spaced">Website sections</div>
        <div className="admin-nav-search"><Search size={16} /><Input aria-label="Find a section" placeholder="Find a section…" value={query} onChange={event => setQuery(event.target.value)} /></div>
        {groups.map(group => {
          const sections = group.sections.filter(section => `${group.label} ${section.label}`.toLowerCase().includes(query.toLowerCase()));
          if (!sections.length) return null;
          const isOpen = Boolean(query) || (expanded ?? activeGroup) === group.id;
          const GroupIcon = groupIcons[group.id] ?? FileText;
          return <div className="admin-nav-group" key={group.id}>
            <button type="button" className="admin-group-trigger" aria-expanded={isOpen} onClick={() => setExpanded(isOpen ? "" : group.id)}><GroupIcon size={18} /><span>{group.label}</span>{isOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}</button>
            {isOpen && <div className="admin-section-links">{sections.map(section => { const Icon = sectionIcon(section.label); return <button type="button" key={section.id} aria-current={active === section.id ? "page" : undefined} className={active === section.id ? "is-current" : ""} onClick={() => { onSelect?.(section.id); setExpanded(group.id); close?.(); }}><Icon size={15} />{section.label}</button>; })}</div>}
          </div>;
        })}
        {query && !groups.some(group => group.sections.some(section => `${group.label} ${section.label}`.toLowerCase().includes(query.toLowerCase()))) && <p className="admin-nav-empty">No matching sections.</p>}
      </>}
    </nav>
    <div className="admin-sidebar-footer"><span className="admin-online-dot" /> Admin workspace</div>
  </>;
  return <div className="admin-theme admin-layout">
    <aside className="admin-sidebar">{navigation()}</aside>
    <div className="admin-body"><header className="admin-topbar">
      <div className="admin-breadcrumb"><Sheet open={open} onOpenChange={setOpen}><SheetTrigger asChild><Button variant="outline" size="icon" className="admin-menu-trigger" aria-label="Open admin navigation"><Menu /></Button></SheetTrigger>
        <SheetContent side="left" className="admin-theme admin-sheet"><SheetHeader className="sr-only"><SheetTitle>Admin navigation</SheetTitle></SheetHeader>{navigation(() => setOpen(false))}</SheetContent></Sheet>
        <span className="admin-crumb-root">Admin</span><ChevronRight size={14} className="admin-crumb-root" /><strong>{title}</strong></div>
      <div className="admin-top-actions"><Button variant="outline" asChild className="admin-preview"><a href={previewHref} target="_blank" rel="noreferrer"><ExternalLink /> Preview site</a></Button>
        <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" className="admin-account" aria-label="Admin account menu"><Avatar className="admin-avatar-image"><AvatarImage src={profile.avatar || undefined} alt="" /><AvatarFallback className="admin-avatar">{profile.name.slice(0, 2).toUpperCase()}</AvatarFallback></Avatar><ChevronDown /></Button></DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="admin-theme"><DropdownMenuLabel>{profile.name}</DropdownMenuLabel><DropdownMenuSeparator />
            <DropdownMenuItem asChild><Link href="/admin/profile"><UserRound /> My profile</Link></DropdownMenuItem>
            <DropdownMenuItem asChild><Link href="/admin/security"><Settings2 /> Security settings</Link></DropdownMenuItem>
            <DropdownMenuItem disabled={signingOut} onSelect={() => { void logout(); }}><LogOut /> Sign out</DropdownMenuItem>
          </DropdownMenuContent></DropdownMenu></div>
    </header><div className="admin-content">{children}</div></div>
  </div>;
}
