"use client";

import { useEffect, useState } from "react";
import { Sparkles, ShieldAlert, Loader2 } from "lucide-react";
import type { AISummary } from "@/types";

export function AISummaryPanel({ symbol }: { symbol: string }) {
  const [summary, setSummary] = useState<AISummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(false);

    fetch("/api/ai-summary", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ symbol }),
    })
      .then((res) => {
        if (!res.ok) throw new Error("Failed");
        return res.json();
      })
      .then((data) => {
        if (!cancelled) setSummary(data);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [symbol]);

  return (
    <div className="rounded-xl border border-base-800 bg-base-900 p-5">
      <div className="mb-4 flex items-center gap-2">
        <div className="flex h-6 w-6 items-center justify-center rounded-md bg-signal-gain/10">
          <Sparkles className="h-3.5 w-3.5 text-signal-gain" />
        </div>
        <h2 className="text-sm font-semibold text-zinc-100">
          Why {symbol} moved today
        </h2>
      </div>

      {loading && (
        <div className="flex items-center gap-2 py-6 text-sm text-zinc-500">
          <Loader2 className="h-4 w-4 animate-spin" />
          Generating summary...
        </div>
      )}

      {error && !loading && (
        <p className="py-4 text-sm text-zinc-500">
          Couldn&rsquo;t generate a summary right now. Try again shortly.
        </p>
      )}

      {summary && !loading && !error && (
        <>
          <ul className="space-y-3">
            {summary.bullets.map((bullet, i) => (
              <li key={i} className="flex gap-3 text-sm leading-relaxed text-zinc-300">
                <span className="num mt-0.5 shrink-0 text-xs font-semibold text-signal-gain">
                  {String(i + 1).padStart(2, "0")}
                </span>
                {bullet}
              </li>
            ))}
          </ul>

          <div className="mt-5 flex gap-2 rounded-lg border border-signal-neutral/20 bg-signal-neutral/5 p-3">
            <ShieldAlert className="h-4 w-4 shrink-0 text-signal-neutral" />
            <p className="text-xs leading-relaxed text-zinc-500">{summary.disclaimer}</p>
          </div>
        </>
      )}
    </div>
  );
}
