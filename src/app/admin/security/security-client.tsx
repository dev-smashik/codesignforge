"use client";

import { useCallback, useEffect, useState } from "react";

type Status = { enabled: boolean; setupPending: boolean; recoveryCodesRemaining: number };
type Setup = { secret: string; otpauthUrl: string; qrCodeDataUrl: string };

async function postAction(action: string, code?: string) {
  const res = await fetch("/api/admin/2fa", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action, code }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Request failed.");
  return data;
}

export function SecurityClient() {
  const [status, setStatus] = useState<Status | null>(null);
  const [setup, setSetup] = useState<Setup | null>(null);
  const [code, setCode] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/2fa");
    if (res.ok) setStatus(await res.json());
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function act(fn: () => Promise<void>) {
    setBusy(true); setError(""); setMessage("");
    try { await fn(); } catch (e) { setError(e instanceof Error ? e.message : "Request failed."); }
    finally { setBusy(false); }
  }

  const startSetup = () => act(async () => {
    const data = await postAction("setup");
    setSetup(data);
    setRecoveryCodes([]);
  });

  const confirmSetup = () => act(async () => {
    const data = await postAction("confirm", code);
    setSetup(null); setCode("");
    setRecoveryCodes(data.recoveryCodes ?? []);
    setMessage("Two-factor authentication is enabled. Save your recovery codes somewhere safe — each works once.");
    await load();
  });

  const regenRecovery = () => act(async () => {
    const data = await postAction("regen-recovery");
    setRecoveryCodes(data.recoveryCodes ?? []);
    setMessage("New recovery codes generated. Previous unused codes no longer work.");
    await load();
  });

  const disable = () => act(async () => {
    await postAction("disable", code);
    setCode(""); setRecoveryCodes([]);
    setMessage("Two-factor authentication disabled.");
    await load();
  });

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border bg-background/90 px-4 backdrop-blur md:px-8">
        <div className="flex items-center gap-3">
          <div className="grid size-9 place-items-center rounded-lg bg-primary font-bold text-primary-foreground">CF</div>
          <div><p className="text-sm font-semibold">Security settings</p><p className="text-xs text-muted-foreground">Two-factor authentication for admin sign-in</p></div>
        </div>
        <a className="rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-accent" href="/admin">← Content editor</a>
      </header>

      <main className="mx-auto max-w-2xl space-y-6 p-4 md:p-8">
        {error && <p role="alert" className="rounded-md bg-red-100 px-3 py-2 text-sm text-red-900">{error}</p>}
        {message && <p role="status" className="rounded-md bg-green-100 px-3 py-2 text-sm text-green-900">{message}</p>}

        {!status && <p className="text-sm text-muted-foreground">Loading…</p>}

        {status && !status.enabled && !setup && (
          <section className="rounded-xl border border-border bg-card p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h1 className="text-base font-semibold">Two-factor authentication</h1>
              <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">Off</span>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              After your password, sign-in will require a 6-digit code from an authenticator app (Google Authenticator, Authy, 1Password…). This protects the admin even if the password leaks.
            </p>
            {status.setupPending && <p className="mt-2 text-sm text-amber-700">A setup is in progress but not confirmed. Starting again generates a new secret.</p>}
            <button disabled={busy} onClick={startSetup} className="mt-4 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60">
              {busy ? "Preparing…" : "Enable two-factor authentication"}
            </button>
          </section>
        )}

        {setup && (
          <section className="rounded-xl border border-border bg-card p-6 shadow-sm">
            <h1 className="text-base font-semibold">Scan to set up your authenticator</h1>
            <div className="mt-4 flex flex-col items-start gap-4 sm:flex-row">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={setup.qrCodeDataUrl} alt="QR code for two-factor setup" className="size-52 rounded-lg border border-border bg-white p-2" />
              <div className="min-w-0 text-sm">
                <p className="text-muted-foreground">Scan with your authenticator app, or enter this key manually:</p>
                <p className="mt-2 break-all rounded-md bg-muted px-3 py-2 font-mono text-xs">{setup.secret}</p>
                <p className="mt-3 text-muted-foreground">Then enter the current 6-digit code below to confirm.</p>
              </div>
            </div>
            <div className="mt-5 flex gap-2">
              <input
                className="w-44 rounded-md border border-input bg-background px-3 py-2 text-center text-lg tracking-[0.25em] outline-none focus-visible:ring-2 focus-visible:ring-ring"
                inputMode="text"
                autoComplete="one-time-code"
                placeholder="000000"
                aria-label="Authenticator code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
              <button disabled={busy || code.trim().length === 0} onClick={confirmSetup} className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-60">
                {busy ? "Confirming…" : "Confirm and enable"}
              </button>
              <button disabled={busy} onClick={() => { setSetup(null); setCode(""); }} className="rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-accent">Cancel</button>
            </div>
          </section>
        )}

        {status?.enabled && (
          <section className="space-y-4">
            <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
              <div className="flex items-center justify-between">
                <h1 className="text-base font-semibold">Two-factor authentication</h1>
                <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">Enabled</span>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                Sign-in requires your password plus a current authenticator (or recovery) code. {status.recoveryCodesRemaining} unused recovery code{status.recoveryCodesRemaining === 1 ? "" : "s"} remaining.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button disabled={busy} onClick={regenRecovery} className="rounded-md border border-border px-3 py-2 text-sm font-medium hover:bg-accent disabled:opacity-60">
                  Generate new recovery codes
                </button>
              </div>
              <div className="mt-5 border-t border-border pt-4">
                <label className="block text-xs font-semibold uppercase tracking-wide text-muted-foreground" htmlFor="disable-code">Disable 2FA (current code required)</label>
                <div className="mt-2 flex gap-2">
                  <input id="disable-code" className="w-44 rounded-md border border-input bg-background px-3 py-2 text-center text-lg tracking-[0.25em] outline-none focus-visible:ring-2 focus-visible:ring-ring" inputMode="text" placeholder="000000" value={code} onChange={(e) => setCode(e.target.value)} />
                  <button disabled={busy || code.trim().length === 0} onClick={disable} className="rounded-md border border-destructive/40 px-3 py-2 text-sm font-medium text-destructive hover:bg-destructive/10 disabled:opacity-60">Disable</button>
                </div>
              </div>
            </div>
          </section>
        )}

        {recoveryCodes.length > 0 && (
          <section className="rounded-xl border border-amber-300 bg-amber-50 p-6 text-amber-950">
            <h2 className="font-semibold">Save these recovery codes now</h2>
            <p className="mt-1 text-sm">Each code works once, only if you lose access to your authenticator. They will not be shown again.</p>
            <div className="mt-3 grid grid-cols-2 gap-2 font-mono text-sm sm:grid-cols-3">
              {recoveryCodes.map((c) => <span key={c} className="rounded-md bg-white px-3 py-2 text-center">{c}</span>)}
            </div>
            <button
              type="button"
              className="mt-4 rounded-md border border-amber-400 px-3 py-2 text-sm font-medium hover:bg-amber-100"
              onClick={() => navigator.clipboard?.writeText(recoveryCodes.join("\n"))}
            >
              Copy all codes
            </button>
          </section>
        )}
      </main>
    </div>
  );
}
