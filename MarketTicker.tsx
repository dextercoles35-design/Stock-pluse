"use client";

import { useEffect, useState } from "react";
import type { MarketIndexQuote } from "@/types";
import clsx from "clsx";

export function MarketTicker() {
  const [indices, setIndices] = useState<MarketIndexQuote[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch("/api/indices");
        const data = await res.json();
        if (!cancelled) setIndices(data.indices);
      } catch {
        if (!cancelled) setIndices([]);
      }
    }
    load();
    const interval = setInterval(load, 60_000); // matches 60s FMP quote cache
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, []);

  return (
    <div className="border-b border-base-800 bg-base-900/50">
      <div className="mx-auto flex max-w-7xl items-center gap-8 overflow-x-auto px-4 py-2 sm:px-6 lg:px-8">
        {!indices &&
          Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-4 w-32 animate-pulse rounded bg-base-800" />
          ))}

        {indices?.map((idx) => {
          const positive = idx.changePercent >= 0;
          return (
            <div key={idx.symbol} className="flex shrink-0 items-baseline gap-2 text-xs">
              <span className="font-medium text-zinc-500">{idx.label}</span>
              <span className="num font-semibold text-zinc-200">
                {idx.price.toLocaleString(undefined, { maximumFractionDigits: 2 })}
              </span>
              <span
                className={clsx(
                  "num font-medium",
                  positive ? "text-signal-gain" : "text-signal-loss"
                )}
              >
                {positive ? "+" : ""}
                {idx.changePercent.toFixed(2)}%
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
