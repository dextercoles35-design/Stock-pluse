export interface StockQuote {
  symbol: string;
  name: string;
  price: number;
  changePercent: number;
  change: number;
  volume: number;
  marketCap: number;
  dayHigh: number;
  dayLow: number;
}

export type ConsensusRating =
  | "strong_buy"
  | "buy"
  | "hold"
  | "sell"
  | "strong_sell";

export interface AnalystConsensus {
  symbol: string;
  rating: ConsensusRating;
  score: number; // normalized 0 (strong sell) to 100 (strong buy), drives the gauge needle
  numAnalysts: number;
  breakdown: {
    strongBuy: number;
    buy: number;
    hold: number;
    sell: number;
    strongSell: number;
  };
  priceTarget: {
    low: number;
    average: number;
    high: number;
  };
  /** True when the consensus/price-target endpoints returned 402/403 —
   * i.e. the connected FMP account's plan doesn't cover this data, as
   * opposed to a real outage. The UI shows an upgrade-plan message
   * instead of a broken gauge when this is set. */
  unavailable?: boolean;
}

export interface AISummary {
  symbol: string;
  bullets: [string, string, string];
  generatedAt: string; // ISO timestamp, used to show cache freshness in UI
  disclaimer: string;
}

export interface TickerSearchResult {
  symbol: string;
  name: string;
  exchange: string;
}

export interface MarketIndexQuote {
  symbol: string;
  label: string;
  price: number;
  changePercent: number;
}

export interface TopMoverRow extends StockQuote {
  rank: number;
}

export interface SubscriptionStatus {
  active: boolean;
  plan: "free" | "pro";
  renewsAt?: string;
}
