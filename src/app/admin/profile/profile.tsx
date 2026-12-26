"use client";

import { useState } from "react";
import { Camera } from "lucide-react";
import { AdminShell } from "../admin-shell";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type Profile = { name: string; bio: string; jobTitle: string; avatar: string };
export function AdminProfile({ initial }: { initial: Profile }) {
  const [profile, setProfile] = useState(initial);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  async function send(url: string, body: BodyInit, json = false) {
    setBusy(true); setStatus("");
    try {
      const response = await fetch(url, { method: "POST", body, ...(json ? { headers: { "Content-Type": "application/json" } } : {}) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Update failed.");
      if (result.avatar) setProfile(p => ({ ...p, avatar: result.avatar }));
      setStatus(result.avatar ? "Profile image updated." : "Profile saved.");
      window.dispatchEvent(new Event("admin-profile-updated"));
    } catch (error) { setStatus(error instanceof Error ? error.message : "Update failed."); }
    finally { setBusy(false); }
  }
  return <AdminShell title="My profile"><main className="admin-profile">
    <div className="admin-page-heading"><div><h1>My profile</h1><p className="mt-2 text-sm text-muted-foreground">Manage your administrator profile and picture.</p></div></div>
    <Card className="admin-profile-card"><div className="admin-profile-picture"><Avatar className="admin-profile-avatar"><AvatarImage src={profile.avatar || undefined} alt="" /><AvatarFallback>{profile.name.slice(0, 2).toUpperCase()}</AvatarFallback></Avatar>
      <div><strong>Profile picture</strong><p className="text-sm text-muted-foreground">JPEG, PNG or WebP, up to 3 MB.</p>
        <label className="admin-upload-button"><Camera size={16} /> Change picture<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={e => { const file = e.target.files?.[0]; if (file) { const form = new FormData(); form.set("image", file); void send("/api/team/avatar", form); } e.target.value = ""; }} /></label></div></div>
      <form className="admin-profile-form" onSubmit={e => { e.preventDefault(); void send("/api/team/auth", JSON.stringify({ action: "profile", name: profile.name, jobTitle: profile.jobTitle, bio: profile.bio }), true); }}>
        <div><Label htmlFor="profile-name">Name</Label><Input id="profile-name" required maxLength={100} value={profile.name} onChange={e => setProfile({ ...profile, name: e.target.value })} /></div>
        <div><Label htmlFor="profile-title">Job title</Label><Input id="profile-title" maxLength={100} value={profile.jobTitle} onChange={e => setProfile({ ...profile, jobTitle: e.target.value })} /></div>
        <div><Label htmlFor="profile-bio">Bio</Label><Textarea id="profile-bio" maxLength={1000} value={profile.bio} onChange={e => setProfile({ ...profile, bio: e.target.value })} /></div>
        <Button disabled={busy}>Save profile</Button>
      </form>{status && <p role="status" className="text-sm">{status}</p>}
    </Card>
  </main></AdminShell>;
}
