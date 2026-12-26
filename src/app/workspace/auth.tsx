"use client";
import { WorkspaceButton, WorkspaceInput, WorkspaceLabel } from "./workspace-ui";
import { Card } from "@/components/ui/card";
import { Layers3 } from "lucide-react";

import { useState, type FormEvent } from "react";
import { api } from "./shared";

export function WorkspaceAuth({ mode: initialMode, token, onLogin }: { mode?: "activate" | "reset"; token?: string; onLogin: () => void }) {
  const [mode, setMode] = useState<string>(initialMode || "login");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [requiresTotp, setRequiresTotp] = useState(false);
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setMessage("");
    try {
      const result = await api<{ message?: string; requiresTotp?: boolean }>("auth", { action: mode, email, name, password, token, code });
      if (result.requiresTotp) { setRequiresTotp(true); return; }
      if (mode === "forgot") { setMessage(result.message || "Check your email."); return; }
      window.history.replaceState(null, "", "/workspace");
      if (mode === "reset") { setMode("login"); setPassword(""); setMessage("Password updated. You can now sign in."); }
      else onLogin();
    } catch (err) { setMessage(err instanceof Error ? err.message : "Request failed."); }
    finally { setBusy(false); }
  }
  return <div className="tw-auth"><Card className="tw-card tw-auth-card">
    <div className="ws-auth-brand"><span className="ws-brand-mark"><Layers3 size={21} /></span><div><strong>Codesign Forge</strong><small>Team workspace</small></div></div>
    <h1>{mode === "activate" ? "Accept invitation" : mode === "reset" ? "Set a new password" : mode === "forgot" ? "Reset password" : "Team sign in"}</h1>
    <p>{mode === "activate" ? "Complete your invited account to join the workspace." : "Manage your assigned content and review requests."}</p>
    <form onSubmit={submit} className="tw-form">
      {mode === "activate" && <WorkspaceLabel>Full name<WorkspaceInput required value={name} onChange={e => setName(e.target.value)} maxLength={100} /></WorkspaceLabel>}
      {(mode === "login" || mode === "forgot") && <WorkspaceLabel>Email<WorkspaceInput type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} /></WorkspaceLabel>}
      {mode !== "forgot" && <WorkspaceLabel>Password<WorkspaceInput type="password" required minLength={mode === "login" ? 1 : 12} maxLength={128} autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={e => setPassword(e.target.value)} /></WorkspaceLabel>}
      {mode === "login" && requiresTotp && <WorkspaceLabel>Authenticator code<WorkspaceInput required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={code} onChange={e => setCode(e.target.value)} /></WorkspaceLabel>}
      {mode !== "login" && mode !== "forgot" && !token && <p className="tw-error">This link is missing its token. Request a new link.</p>}
      {message && <p role="status">{message}</p>}
      <WorkspaceButton disabled={busy || ((mode === "activate" || mode === "reset") && !token)}>{busy ? "Please wait…" : mode === "login" ? "Sign in" : mode === "forgot" ? "Send reset link" : "Set password"}</WorkspaceButton>
    </form>
    {mode === "login" ? <><WorkspaceButton className="tw-link" onClick={() => { setMode("forgot"); setMessage(""); }}>Forgot password?</WorkspaceButton><a className="tw-link" href="/admin">Main admin sign in</a></> :
      <WorkspaceButton className="tw-link" onClick={() => { window.history.replaceState(null, "", "/workspace"); setMode("login"); setMessage(""); }}>Back to sign in</WorkspaceButton>}
  </Card></div>;
}
