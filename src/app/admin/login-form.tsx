"use client";

import { useState } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import "./admin-theme.css";

export function LoginForm() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setLoading(true); setError("");
    try {
      const response = await fetch("/api/admin/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ password }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Sign in failed.");
      window.location.assign(result.requiresTotp ? "/admin/verify" : "/admin");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Sign in failed."); }
    finally { setLoading(false); }
  };
  return <main className="admin-theme admin-auth"><Card className="admin-auth-card"><form onSubmit={submit}>
    <div className="mb-6 size-10 overflow-hidden rounded-lg"><Image src="/assets/codesign-forge-admin-logo.png" alt="" width={40} height={40} /></div><h1 className="text-xl font-semibold tracking-tight">Website admin</h1><p className="mt-1 text-sm text-muted-foreground">Sign in to manage your site content.</p>
    <label className="mt-6 block text-sm font-medium" htmlFor="admin-password">Admin password<Input id="admin-password" className="mt-2 h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} /></label>
    {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}<Button disabled={loading} className="mt-5 h-10 w-full">{loading ? "Signing in…" : "Sign in"}</Button>
  </form></Card></main>;
}
