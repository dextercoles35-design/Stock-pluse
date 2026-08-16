import { TrendingUp, Gauge, Sparkles } from "lucide-react";
import { StockSearch } from "@/components/search/StockSearch";
import Link from "next/link";

export default function HomePage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col items-center py-16 text-center">
      <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-base-800 bg-base-900 px-3 py-1 text-xs text-zinc-500">
        <span className="h-1.5 w-1.5 rounded-full bg-signal-gain shadow-glow-green" />
        Markets updating live
      </div>

      <h1 className="text-4xl font-bold tracking-tight text-zinc-100 sm:text-5xl">
        Know why a stock moved{" "}
        <span className="text-signal-gain">before you trade it</span>
      </h1>
      <p className="mt-4 max-w-xl text-zinc-400">
        Aggregated Wall Street ratings, live gainers, and AI summaries — all
        in one search.
      </p>

      <div className="mt-8 w-full">
        <StockSearch variant="hero" />
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs text-zinc-600">
        <span>Try:</span>
        {["AAPL", "NVDA", "TSLA", "MSFT"].map((s) => (
          <Link
            key={s}
            href={`/stock/${s}`}
            className="num rounded-md border border-base-800 px-2 py-1 text-zinc-400 transition hover:border-signal-gain/40 hover:text-signal-gain"
          >
            {s}
          </Link>
        ))}
      </div>

      <div className="mt-16 grid w-full gap-4 sm:grid-cols-3">
        <FeatureCard
          icon={<Gauge className="h-4 w-4" />}
          title="Analyst consensus"
          body="See where Wall Street stands, from strong buy to strong sell, at a glance."
        />
        <FeatureCard
          icon={<Sparkles className="h-4 w-4" />}
          title="AI move summaries"
          body="Three bullet points on why a stock moved, grounded in today's headlines."
        />
        <FeatureCard
          icon={<TrendingUp className="h-4 w-4" />}
          title="Top gainers, live"
          body="Track the day's biggest movers across the whole market, sortable."
        />
      </div>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  body,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
}) {
  return (
    <div className="rounded-xl border border-base-800 bg-base-900 p-5 text-left">
      <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-md bg-signal-gain/10 text-signal-gain">
        {icon}
      </div>
      <h3 className="text-sm font-semibold text-zinc-100">{title}</h3>
      <p className="mt-1 text-sm text-zinc-500">{body}</p>
    </div>
  );
}
