"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import "../admin-theme.css";

export default function VerifyPage() {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Verification failed.");
      window.location.assign("/admin");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Verification failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="admin-theme admin-auth">
      <Card className="admin-auth-card"><form onSubmit={submit}>
        <div className="mb-6 grid size-10 place-items-center rounded-lg bg-primary text-sm font-bold text-primary-foreground">CF</div>
        <h1 className="text-xl font-semibold tracking-tight">Two-step verification</h1>
        <p className="mt-1 text-sm text-muted-foreground">Enter the 6-digit code from your authenticator app, or a recovery code.</p>
        <label className="mt-6 block text-sm font-medium" htmlFor="admin-2fa-code">
          Verification code
          <Input
            id="admin-2fa-code"
            className="mt-2 h-10 w-full rounded-md border border-input bg-background px-3 text-center text-lg tracking-[0.3em] outline-none focus-visible:ring-2 focus-visible:ring-ring"
            inputMode="text"
            autoComplete="one-time-code"
            required
            value={code}
            onChange={(event) => setCode(event.target.value)}
          />
        </label>
        {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
        <Button disabled={loading} className="mt-5 h-10 w-full">
          {loading ? "Verifying…" : "Verify and sign in"}
        </Button>
        <p className="mt-4 text-center text-xs text-muted-foreground">
          <a className="underline" href="/admin">Back to sign in</a>
        </p>
      </form></Card>
    </main>
  );
}
