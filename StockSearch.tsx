"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Loader2 } from "lucide-react";
import type { TickerSearchResult } from "@/types";
import clsx from "clsx";

export function StockSearch({
  variant = "hero",
}: {
  variant?: "hero" | "compact";
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<TickerSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (query.trim().length === 0) {
      setResults([]);
      setOpen(false);
      return;
    }
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
        const data = await res.json();
        setResults(data.results ?? []);
        setOpen(true);
        setActiveIndex(-1);
      } finally {
        setLoading(false);
      }
    }, 250); // debounce
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function selectResult(symbol: string) {
    setOpen(false);
    setQuery("");
    router.push(`/stock/${symbol}`);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (!open || results.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && activeIndex >= 0) {
      selectResult(results[activeIndex].symbol);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  const isHero = variant === "hero";

  return (
    <div ref={containerRef} className="relative w-full">
      <div
        className={clsx(
          "flex items-center gap-3 rounded-lg border bg-base-900 transition",
          isHero
            ? "border-base-700 px-5 py-4 focus-within:border-signal-gain/60 focus-within:shadow-glow-green"
            : "border-base-800 px-3 py-1.5 focus-within:border-signal-gain/50"
        )}
      >
        {loading ? (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-zinc-500" />
        ) : (
          <Search className="h-4 w-4 shrink-0 text-zinc-500" />
        )}
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => results.length > 0 && setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={
            isHero ? "Search a ticker or company — AAPL, Tesla, Nvidia..." : "Search ticker..."
          }
          aria-label="Search stocks"
          aria-expanded={open}
          role="combobox"
          className={clsx(
            "w-full bg-transparent text-zinc-100 placeholder:text-zinc-600 focus:outline-none",
            isHero ? "text-base" : "text-sm"
          )}
        />
      </div>

      {open && results.length > 0 && (
        <ul
          role="listbox"
          className="absolute z-20 mt-2 w-full overflow-hidden rounded-lg border border-base-800 bg-base-900 shadow-2xl"
        >
          {results.map((r, i) => (
            <li key={r.symbol} role="option" aria-selected={i === activeIndex}>
              <button
                onClick={() => selectResult(r.symbol)}
                onMouseEnter={() => setActiveIndex(i)}
                className={clsx(
                  "flex w-full items-center justify-between px-4 py-2.5 text-left transition",
                  i === activeIndex ? "bg-base-800" : "hover:bg-base-800/60"
                )}
              >
                <div className="flex items-center gap-3">
                  <span className="num text-sm font-semibold text-zinc-100">
                    {r.symbol}
                  </span>
                  <span className="truncate text-sm text-zinc-400">{r.name}</span>
                </div>
                <span className="shrink-0 text-xs text-zinc-600">{r.exchange}</span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {open && !loading && results.length === 0 && query.trim().length > 0 && (
        <div className="absolute z-20 mt-2 w-full rounded-lg border border-base-800 bg-base-900 px-4 py-3 text-sm text-zinc-500">
          No matches for &ldquo;{query}&rdquo;
        </div>
      )}
    </div>
  );
}
