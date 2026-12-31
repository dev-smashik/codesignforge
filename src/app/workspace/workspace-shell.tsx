"use client";

import { useState, type ReactNode } from "react";
import { Activity, BookOpen, ChevronDown, ClipboardCheck, FolderKanban, History, LayoutDashboard, Menu, Settings2, Users, UserRound, BriefcaseBusiness, ExternalLink, LogOut, ArrowLeftRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { PresenceBadge } from "./workspace-presence";
import type { Presence } from "@/lib/workspace-presence";

const entries: Record<string, { label: string; icon: typeof Activity; description: string }> = {
  overview: { label: "Overview", icon: LayoutDashboard, description: "Your workspace at a glance." },
  projects: { label: "Projects", icon: FolderKanban, description: "Manage project content and submit updates for review." },
  blogs: { label: "Blog posts", icon: BookOpen, description: "Manage articles and their editorial workflow." },
  services: { label: "Services", icon: BriefcaseBusiness, description: "Manage service pages and proposed changes." },
  reviews: { label: "Review queue", icon: ClipboardCheck, description: "Compare proposals before publishing." },
  history: { label: "Revision history", icon: History, description: "Track drafts, submissions and review feedback." },
  team: { label: "Team & roles", icon: Users, description: "Manage invitations, members and permissions." },
  activity: { label: "Activity log", icon: Activity, description: "Inspect workspace actions and content history." },
  profile: { label: "My profile", icon: UserRound, description: "Manage your profile and account security." },
};
const groups = [
  { label: "Workspace", items: ["overview", "projects", "blogs", "services"] },
  { label: "Workflow", items: ["reviews", "history"] },
  { label: "Account", items: ["team", "activity", "profile"] },
];

export function WorkspaceShell({ tab, tabs, navigate, reviewCount, name, avatar, presence, presenceAvailable, owner, logout, switchAccount, editing, children }: {
  tab: string; tabs: string[]; navigate: (tab: string) => void; reviewCount: number; name: string; avatar?: string;
  owner: boolean; logout: () => void; switchAccount: () => void; editing: boolean; children: ReactNode;
  presence?: Presence; presenceAvailable: boolean;
}) {
  const current = entries[tab] || entries.overview;
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigation = (close?: () => void) => <>
    <div className="ws-brand"><span className="ws-brand-mark"><img src="/assets/codesign-forge-admin-logo.png" alt="" /></span><div><strong>Codesign Forge</strong><small>Team workspace</small></div></div>
    <nav aria-label="Workspace navigation" className="ws-nav">
      {groups.map(group => {
        const items = group.items.filter(item => tabs.includes(item));
        return items.length > 0 && <div className="ws-nav-group" key={group.label}><div className="ws-nav-label">{group.label}</div>
          {items.map(item => { const { label, icon: Icon } = entries[item]; return <button type="button" key={item}
            aria-current={tab === item ? "page" : undefined} className={tab === item ? "ws-nav-active" : ""}
            onClick={() => { navigate(item); close?.(); }}><Icon size={18} strokeWidth={1.8} /><span>{label}</span>
            {item === "reviews" && reviewCount > 0 && <span className="ws-count">{reviewCount}</span>}</button>; })}
        </div>;
      })}
    </nav>
    <div className="ws-sidebar-footer"><span className="ws-online-dot" /> Codesign Forge workspace</div>
  </>;
  return <main className="tw workspace-theme">
    <aside className="ws-sidebar">{navigation()}</aside>
    <div className="ws-body">
      <header className="ws-topbar">
        <div className="ws-crumb">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}><SheetTrigger asChild><Button variant="outline" size="icon" className="ws-mobile-trigger" aria-label="Open workspace navigation"><Menu /></Button></SheetTrigger>
            <SheetContent side="left" className="workspace-theme ws-sheet"><SheetHeader className="sr-only"><SheetTitle>Workspace navigation</SheetTitle></SheetHeader>
              {navigation(() => setMobileOpen(false))}</SheetContent>
          </Sheet>
          <span>Workspace</span><span aria-hidden="true" className="ws-crumb-divider">/</span><strong>{editing ? "Content editor" : current.label}</strong>
        </div>
        <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" className="ws-account" aria-label="Account menu">
          <span className="ws-account-avatar"><Avatar><AvatarImage src={avatar || undefined} alt="" /><AvatarFallback>{name.trim().slice(0, 2).toUpperCase()}</AvatarFallback></Avatar><span className={`ws-presence-dot ws-presence-dot--${presenceAvailable ? presence?.status || "offline" : "unknown"}`} /></span>
          <span>{name}</span><ChevronDown size={16} /></Button></DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="workspace-theme ws-menu"><DropdownMenuLabel>{name} <PresenceBadge value={presence} available={presenceAvailable} /></DropdownMenuLabel><DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => navigate("profile")}><Settings2 /> Profile & security</DropdownMenuItem>
            {owner && <><DropdownMenuItem onSelect={logout}><ExternalLink /> Main admin</DropdownMenuItem>
              <DropdownMenuItem onSelect={switchAccount}><ArrowLeftRight /> Switch account</DropdownMenuItem></>}
            {!owner && <DropdownMenuItem onSelect={logout}><LogOut /> Sign out</DropdownMenuItem>}
          </DropdownMenuContent>
        </DropdownMenu>
      </header>
      <div className="ws-content">
        <div className="ws-page-heading"><div className="ws-heading-icon"><current.icon size={22} /></div>
          <div><h1>{editing ? "Content editor" : current.label}</h1><p>{editing ? "Edit content and save or submit your changes." : current.description}</p></div></div>
        {children}
      </div>
    </div>
  </main>;
}
