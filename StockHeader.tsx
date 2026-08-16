import { ArrowUpRight, ArrowDownRight } from "lucide-react";
import type { StockQuote } from "@/types";
import clsx from "clsx";

export function StockHeader({ quote }: { quote: StockQuote }) {
  const positive = quote.changePercent >= 0;

  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-b border-base-800 pb-6">
      <div>
        <div className="flex items-baseline gap-3">
          <h1 className="num text-3xl font-bold text-zinc-100">{quote.symbol}</h1>
          <span className="text-sm text-zinc-500">{quote.name}</span>
        </div>
        <div className="mt-2 flex items-baseline gap-3">
          <span className="num text-4xl font-bold text-zinc-100">
            ${quote.price.toFixed(2)}
          </span>
          <span
            className={clsx(
              "num flex items-center gap-1 rounded-md px-2 py-0.5 text-sm font-semibold",
              positive
                ? "bg-signal-gain/10 text-signal-gain"
                : "bg-signal-loss/10 text-signal-loss"
            )}
          >
            {positive ? (
              <ArrowUpRight className="h-3.5 w-3.5" />
            ) : (
              <ArrowDownRight className="h-3.5 w-3.5" />
            )}
            {positive ? "+" : ""}
            {quote.change.toFixed(2)} ({positive ? "+" : ""}
            {quote.changePercent.toFixed(2)}%)
          </span>
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-x-8 gap-y-1 text-right sm:grid-cols-4">
        <div>
          <dt className="text-[10px] uppercase tracking-wide text-zinc-600">Day High</dt>
          <dd className="num text-sm text-zinc-300">${quote.dayHigh.toFixed(2)}</dd>
        </div>
        <div>
          <dt className="text-[10px] uppercase tracking-wide text-zinc-600">Day Low</dt>
          <dd className="num text-sm text-zinc-300">${quote.dayLow.toFixed(2)}</dd>
        </div>
        <div>
          <dt className="text-[10px] uppercase tracking-wide text-zinc-600">Volume</dt>
          <dd className="num text-sm text-zinc-300">{quote.volume.toLocaleString()}</dd>
        </div>
        <div>
          <dt className="text-[10px] uppercase tracking-wide text-zinc-600">Mkt Cap</dt>
          <dd className="num text-sm text-zinc-300">
            ${(quote.marketCap / 1e9).toFixed(1)}B
          </dd>
        </div>
      </dl>
    </div>
  );
}
