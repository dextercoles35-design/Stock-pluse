"use client";

import { useState } from "react";
import Link from "next/link";
import { Lock } from "lucide-react";

export function PaywallOverlay({
  symbol,
  isSignedIn,
}: {
  symbol: string;
  isSignedIn: boolean;
}) {
  const [loading, setLoading] = useState(false);

  async function startCheckout() {
    setLoading(true);
    try {
      const res = await fetch("/api/checkout", { method: "POST" });
      const { url } = await res.json();
      if (url) window.location.href = url;
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative overflow-hidden rounded-xl border border-base-800">
      {/* blurred preview content behind the gate */}
      <div className="pointer-events-none select-none blur-md">
        <div className="space-y-4 p-6">
          <div className="h-8 w-40 rounded bg-base-800" />
          <div className="h-10 w-64 rounded bg-base-800" />
          <div className="grid grid-cols-2 gap-4">
            <div className="h-40 rounded bg-base-800" />
            <div className="h-40 rounded bg-base-800" />
          </div>
        </div>
      </div>

      <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-base-950/70 p-6 text-center backdrop-blur-sm">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-signal-gain/10 ring-1 ring-signal-gain/30">
          <Lock className="h-5 w-5 text-signal-gain" />
        </div>
        <div>
          <h3 className="text-lg font-semibold text-zinc-100">
            Unlock the full {symbol} dashboard
          </h3>
          <p className="mt-1 max-w-sm text-sm text-zinc-400">
            Get analyst consensus, price targets, and AI-generated move summaries
            for every ticker. Today&rsquo;s top gainers list is always free —
            no account needed.
          </p>
        </div>

        {isSignedIn ? (
          <button
            onClick={startCheckout}
            disabled={loading}
            className="rounded-lg bg-signal-gain px-5 py-2.5 text-sm font-semibold text-base-950 shadow-glow-green transition hover:brightness-110 disabled:opacity-60"
          >
            {loading ? "Redirecting..." : "Subscribe — $30 NZD/month"}
          </button>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <Link
              href="/sign-up"
              className="rounded-lg bg-signal-gain px-5 py-2.5 text-sm font-semibold text-base-950 shadow-glow-green transition hover:brightness-110"
            >
              Sign up free to subscribe
            </Link>
            <Link
              href="/sign-in"
              className="text-xs text-zinc-500 underline-offset-2 hover:text-zinc-300 hover:underline"
            >
              Already have an account? Sign in
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
