"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight, BookOpen, ChevronDown, ChevronRight, ExternalLink, Layers3, LayoutDashboard, LogOut, Menu, Search, Settings2, ShieldCheck, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import "./admin-theme.css";

type NavigationGroup = { id: string; label: string; sections: { id: string; label: string }[] };

export function AdminShell({ children, title, groups, active, onSelect, previewHref = "/" }: {
  children: ReactNode; title: string; groups?: NavigationGroup[]; active?: string;
  onSelect?: (id: string) => void; previewHref?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const activeGroup = groups?.find(group => group.sections.some(section => section.id === active))?.id;
  const [expanded, setExpanded] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  async function logout() {
    setSigningOut(true);
    try { await fetch("/api/admin/logout", { method: "POST" }); window.location.assign("/admin"); }
    finally { setSigningOut(false); }
  }
  const navigation = (close?: () => void) => <>
    <Link href="/admin" className="admin-brand" onClick={close}><span className="admin-brand-mark"><Layers3 size={21} /></span><span><strong>Codesign Forge</strong><small>Admin console</small></span></Link>
    <nav className="admin-navigation" aria-label="Admin navigation">
      <div className="admin-nav-caption">Workspace</div>
      <Link href="/admin" className={`admin-nav-link ${groups ? "is-current" : ""}`} onClick={close}><LayoutDashboard size={18} /> Content editor</Link>
      <Link href="/admin/blog" className={`admin-nav-link ${title === "Blog manager" ? "is-current" : ""}`} onClick={close}><BookOpen size={18} /> Blog manager</Link>
      <Link href="/workspace" className="admin-nav-link" onClick={close}><Users size={18} /> Team workspace <ArrowUpRight className="admin-nav-external" size={14} /></Link>
      <Link href="/admin/security" className={`admin-nav-link ${title === "Security" ? "is-current" : ""}`} onClick={close}><ShieldCheck size={18} /> Security</Link>
      {groups && <><div className="admin-nav-caption admin-nav-caption-spaced">Website sections</div>
        <div className="admin-nav-search"><Search size={16} /><Input aria-label="Find a section" placeholder="Find a section…" value={query} onChange={event => setQuery(event.target.value)} /></div>
        {groups.map(group => {
          const sections = group.sections.filter(section => `${group.label} ${section.label}`.toLowerCase().includes(query.toLowerCase()));
          if (!sections.length) return null;
          const isOpen = Boolean(query) || (expanded ?? activeGroup) === group.id;
          return <div className="admin-nav-group" key={group.id}>
            <button type="button" className="admin-group-trigger" aria-expanded={isOpen} onClick={() => setExpanded(isOpen ? "" : group.id)}><span>{group.label}</span>{isOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}</button>
            {isOpen && <div className="admin-section-links">{sections.map(section => <button type="button" key={section.id} aria-current={active === section.id ? "page" : undefined} className={active === section.id ? "is-current" : ""} onClick={() => { onSelect?.(section.id); setExpanded(group.id); close?.(); }}>{section.label}</button>)}</div>}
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
        <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" className="admin-account" aria-label="Admin account menu"><span className="admin-avatar">CF</span><ChevronDown /></Button></DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="admin-theme"><DropdownMenuLabel>Administrator</DropdownMenuLabel><DropdownMenuSeparator />
            <DropdownMenuItem asChild><Link href="/admin/security"><Settings2 /> Security settings</Link></DropdownMenuItem>
            <DropdownMenuItem disabled={signingOut} onSelect={() => { void logout(); }}><LogOut /> Sign out</DropdownMenuItem>
          </DropdownMenuContent></DropdownMenu></div>
    </header><div className="admin-content">{children}</div></div>
  </div>;
}
