import type { AnalystConsensus } from "@/types";
import clsx from "clsx";

const RATING_LABEL: Record<AnalystConsensus["rating"], string> = {
  strong_buy: "Strong Buy",
  buy: "Buy",
  hold: "Hold",
  sell: "Sell",
  strong_sell: "Strong Sell",
};

const RATING_COLOR: Record<AnalystConsensus["rating"], string> = {
  strong_buy: "#00ffa3",
  buy: "#34d399",
  hold: "#d4a72c",
  sell: "#f2777a",
  strong_sell: "#e5484d",
};

/**
 * Semicircular gauge, 0-100 score mapped to -90deg..+90deg needle rotation.
 * Five colored zones give at-a-glance context even before reading the label.
 */
export function ConsensusGauge({ consensus }: { consensus: AnalystConsensus }) {
  if (consensus.unavailable) {
    return (
      <div className="flex flex-col items-center gap-2 py-8 text-center">
        <div className="h-10 w-10 rounded-full border border-signal-neutral/30 bg-signal-neutral/10" />
        <p className="text-sm font-medium text-zinc-300">
          Analyst consensus unavailable
        </p>
        <p className="max-w-[220px] text-xs text-zinc-500">
          This data requires a higher-tier market data plan. Price and AI
          summary are unaffected.
        </p>
      </div>
    );
  }

  const needleAngle = (consensus.score / 100) * 180 - 90;
  const color = RATING_COLOR[consensus.rating];

  // Arc segments for the 5 zones, each spanning 36deg of the 180deg semicircle.
  const zones = [
    { color: "#e5484d", from: 0, to: 20 },
    { color: "#f2777a", from: 20, to: 40 },
    { color: "#d4a72c", from: 40, to: 60 },
    { color: "#34d399", from: 60, to: 80 },
    { color: "#00ffa3", from: 80, to: 100 },
  ];

  const R = 90;
  const CX = 100;
  const CY = 100;

  function pointOnArc(pct: number) {
    const angle = (pct / 100) * Math.PI - Math.PI; // -180deg..0deg (left to right along top)
    return {
      x: CX + R * Math.cos(angle),
      y: CY + R * Math.sin(angle),
    };
  }

  function arcPath(from: number, to: number) {
    const start = pointOnArc(from);
    const end = pointOnArc(to);
    const largeArc = to - from > 50 ? 1 : 0;
    return `M ${start.x} ${start.y} A ${R} ${R} 0 ${largeArc} 1 ${end.x} ${end.y}`;
  }

  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 200 120" className="w-full max-w-[280px]">
        {/* track zones */}
        {zones.map((z) => (
          <path
            key={z.from}
            d={arcPath(z.from, z.to)}
            fill="none"
            stroke={z.color}
            strokeWidth="10"
            strokeLinecap="butt"
            opacity="0.35"
          />
        ))}

        {/* needle */}
        <g
          style={{
            transform: `rotate(${needleAngle}deg)`,
            transformOrigin: "100px 100px",
            transition: "transform 0.6s cubic-bezier(0.34, 1.56, 0.64, 1)",
          }}
        >
          <line
            x1="100"
            y1="100"
            x2="100"
            y2="24"
            stroke={color}
            strokeWidth="2.5"
            strokeLinecap="round"
            style={{ filter: `drop-shadow(0 0 6px ${color})` }}
          />
        </g>
        <circle cx="100" cy="100" r="5" fill={color} />

        {/* score label */}
        <text
          x="100"
          y="90"
          textAnchor="middle"
          className="num"
          fontSize="22"
          fontWeight="700"
          fill="#f4f4f5"
        >
          {consensus.score}
        </text>
      </svg>

      <div
        className="-mt-2 rounded-full px-4 py-1 text-sm font-semibold ring-1"
        style={{
          color,
          backgroundColor: `${color}1a`,
          boxShadow: `0 0 20px -6px ${color}`,
        }}
      >
        {RATING_LABEL[consensus.rating]}
      </div>

      <p className="mt-2 text-xs text-zinc-500">
        Based on <span className="num text-zinc-300">{consensus.numAnalysts}</span> analysts
      </p>

      <div className="mt-4 grid w-full grid-cols-3 gap-2 border-t border-base-800 pt-3 text-center">
        <div>
          <div className="text-[10px] uppercase tracking-wide text-zinc-600">Low</div>
          <div className="num text-sm text-zinc-300">
            ${consensus.priceTarget.low.toFixed(0)}
          </div>
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-wide text-zinc-600">Avg</div>
          <div className="num text-sm font-semibold text-zinc-100">
            ${consensus.priceTarget.average.toFixed(0)}
          </div>
        </div>
        <div>
          <div className="text-[10px] uppercase tracking-wide text-zinc-600">High</div>
          <div className="num text-sm text-zinc-300">
            ${consensus.priceTarget.high.toFixed(0)}
          </div>
        </div>
      </div>
    </div>
  );
}
