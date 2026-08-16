"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpDown, Sparkles } from "lucide-react";
import type { TopMoverRow } from "@/types";
import clsx from "clsx";

type SortKey = "rank" | "price" | "changePercent" | "volume" | "marketCap";

export function TopMoversTable() {
  const router = useRouter();
  const [limit, setLimit] = useState<10 | 100>(10);
  const [rows, setRows] = useState<TopMoverRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortKey, setSortKey] = useState<SortKey>("changePercent");
  const [sortAsc, setSortAsc] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetch(`/api/top-gainers?limit=${limit}`)
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) setRows(data.gainers ?? []);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [limit]);

  const sorted = useMemo(() => {
    const copy = [...rows];
    copy.sort((a, b) => {
      const diff = a[sortKey] - b[sortKey];
      return sortAsc ? diff : -diff;
    });
    return copy;
  }, [rows, sortKey, sortAsc]);

  function toggleSort(key: SortKey) {
    if (key === sortKey) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortAsc(false);
    }
  }

  const columns: { key: SortKey; label: string }[] = [
    { key: "rank", label: "#" },
    { key: "price", label: "Price" },
    { key: "changePercent", label: "Change %" },
    { key: "volume", label: "Volume" },
    { key: "marketCap", label: "Mkt Cap" },
  ];

  return (
    <div className="rounded-xl border border-base-800 bg-base-900">
      <div className="flex items-center justify-between border-b border-base-800 p-4">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-zinc-100">Top Gainers</h2>
          <span className="rounded-full bg-signal-gain/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-signal-gain">
            Free
          </span>
        </div>
        <div className="flex rounded-md bg-base-800 p-0.5 text-xs">
          {([10, 100] as const).map((n) => (
            <button
              key={n}
              onClick={() => setLimit(n)}
              className={clsx(
                "rounded px-3 py-1 font-medium transition",
                limit === n ? "bg-signal-gain text-base-950" : "text-zinc-400 hover:text-zinc-100"
              )}
            >
              Top {n}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-base-800 text-left text-zinc-500">
              <th className="px-4 py-2.5 font-medium">Symbol</th>
              {columns.map((col) => (
                <th key={col.key} className="px-4 py-2.5 text-right font-medium">
                  <button
                    onClick={() => toggleSort(col.key)}
                    className="ml-auto flex items-center gap-1 transition hover:text-zinc-200"
                  >
                    {col.label}
                    <ArrowUpDown
                      className={clsx(
                        "h-3 w-3",
                        sortKey === col.key ? "text-signal-gain" : "text-zinc-700"
                      )}
                    />
                  </button>
                </th>
              ))}
              <th className="px-4 py-2.5 text-right font-medium">Why</th>
            </tr>
          </thead>
          <tbody>
            {loading &&
              Array.from({ length: 8 }).map((_, i) => (
                <tr key={i} className="border-b border-base-800/60">
                  <td colSpan={7} className="px-4 py-3">
                    <div className="h-4 w-full animate-pulse rounded bg-base-800" />
                  </td>
                </tr>
              ))}

            {!loading &&
              sorted.map((row) => (
                <tr
                  key={row.symbol}
                  onClick={() => router.push(`/stock/${row.symbol}`)}
                  className="cursor-pointer border-b border-base-800/60 transition hover:bg-base-800/40"
                >
                  <td className="px-4 py-3">
                    <div className="num font-semibold text-zinc-100">{row.symbol}</div>
                    <div className="max-w-[160px] truncate text-xs text-zinc-500">
                      {row.name}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right text-zinc-500">{row.rank}</td>
                  <td className="num px-4 py-3 text-right text-zinc-200">
                    ${row.price.toFixed(2)}
                  </td>
                  <td className="num px-4 py-3 text-right font-semibold text-signal-gain">
                    +{row.changePercent.toFixed(2)}%
                  </td>
                  <td className="num px-4 py-3 text-right text-zinc-400">
                    {row.volume.toLocaleString()}
                  </td>
                  <td className="num px-4 py-3 text-right text-zinc-400">
                    ${(row.marketCap / 1e9).toFixed(1)}B
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span
                      title="Analyst consensus & AI summary — subscription required"
                      className="inline-flex items-center gap-1 text-xs text-zinc-600"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                    </span>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
