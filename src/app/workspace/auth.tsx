"use client";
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
  return <div className="tw-auth"><div className="tw-card tw-auth-card">
    <div className="tw-eyebrow">Codesign Forge / Team workspace</div>
    <h1>{mode === "activate" ? "Accept invitation" : mode === "reset" ? "Set a new password" : mode === "forgot" ? "Reset password" : "Team sign in"}</h1>
    <p>{mode === "activate" ? "Complete your invited account to join the workspace." : "Manage your assigned content and review requests."}</p>
    <form onSubmit={submit} className="tw-form">
      {mode === "activate" && <label>Full name<input required value={name} onChange={e => setName(e.target.value)} maxLength={100} /></label>}
      {(mode === "login" || mode === "forgot") && <label>Email<input type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} /></label>}
      {mode !== "forgot" && <label>Password<input type="password" required minLength={mode === "login" ? 1 : 12} maxLength={128} autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={e => setPassword(e.target.value)} /></label>}
      {mode === "login" && requiresTotp && <label>Authenticator code<input required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={code} onChange={e => setCode(e.target.value)} /></label>}
      {mode !== "login" && mode !== "forgot" && !token && <p className="tw-error">This link is missing its token. Request a new link.</p>}
      {message && <p role="status">{message}</p>}
      <button disabled={busy || ((mode === "activate" || mode === "reset") && !token)}>{busy ? "Please wait…" : mode === "login" ? "Sign in" : mode === "forgot" ? "Send reset link" : "Set password"}</button>
    </form>
    {mode === "login" ? <><button className="tw-link" onClick={() => { setMode("forgot"); setMessage(""); }}>Forgot password?</button><a className="tw-link" href="/admin">Main admin sign in</a></> :
      <button className="tw-link" onClick={() => { window.history.replaceState(null, "", "/workspace"); setMode("login"); setMessage(""); }}>Back to sign in</button>}
  </div></div>;
}
