"use client";

import { useEffect } from "react";
import Link from "next/link";

// Global route error boundary: unexpected render/data errors show a generic
// page instead of framework internals. The digest (only) is logged so the
// matching server-side entry can be found in stderr.log.
export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    const digest =
      error && typeof error === "object" && "digest" in error
        ? String((error as { digest?: unknown }).digest)
        : "unknown";
    console.error(`[page-error] digest=${digest}`);
  }, [error]);

  return (
    <main
      style={{
        minHeight: "70vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 20,
        padding: "120px 24px 80px",
        background: "#0b0b0b",
        color: "#fff",
        textAlign: "center",
        fontFamily: "var(--font-inter-tight), sans-serif",
      }}
    >
      <h1 style={{ margin: 0, fontSize: 40, fontWeight: 500 }}>Something went wrong</h1>
      <p style={{ margin: 0, maxWidth: 480, color: "#a5a5ab", fontSize: 17, lineHeight: 1.6 }}>
        An unexpected error occurred while loading this page. Please try again, or return to the homepage.
      </p>
      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", justifyContent: "center" }}>
        <button
          type="button"
          onClick={() => retry()}
          style={{
            padding: "12px 26px",
            border: 0,
            borderRadius: 8,
            background: "var(--brand-primary, #ff3c00)",
            color: "#fff",
            fontSize: 16,
            fontWeight: 500,
            cursor: "pointer",
          }}
        >
          Try again
        </button>
        <Link
          href="/"
          style={{
            padding: "12px 26px",
            border: "1px solid rgba(255,255,255,.25)",
            borderRadius: 8,
            color: "#fff",
            fontSize: 16,
            fontWeight: 500,
            textDecoration: "none",
          }}
        >
          Go to homepage
        </Link>
      </div>
    </main>
  );
}
