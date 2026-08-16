import type {
  StockQuote,
  AnalystConsensus,
  TickerSearchResult,
  TopMoverRow,
  ConsensusRating,
} from "@/types";

/** Thrown by fmpFetch so callers can distinguish "plan doesn't cover this
 * endpoint" (402/403) from a real outage (5xx) or an unknown symbol (404). */
export class FmpApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
    this.name = "FmpApiError";
  }
}

const FMP_BASE = "https://financialmodelingprep.com/api/v3";
const FMP_STABLE = "https://financialmodelingprep.com/stable";

function apiKey(): string {
  const key = process.env.FMP_API_KEY;
  if (!key) throw new Error("FMP_API_KEY is not set");
  return key;
}

/**
 * Every fetch here uses Next's built-in fetch cache with a tag so we can
 * revalidate per-symbol without wiping the whole cache (see lib/cache.ts).
 * 60s for quotes (they move fast), 15min for consensus (moves slowly).
 */
async function fmpFetch<T>(
  path: string,
  params: Record<string, string> = {},
  revalidateSeconds: number,
  tags: string[] = []
): Promise<T> {
  const url = new URL(path);
  url.searchParams.set("apikey", apiKey());
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);

  const res = await fetch(url.toString(), {
    next: { revalidate: revalidateSeconds, tags },
  });

  if (!res.ok) {
    throw new FmpApiError(res.status, `FMP request failed (${res.status}): ${path}`);
  }
  return res.json() as Promise<T>;
}

export async function getQuote(symbol: string): Promise<StockQuote> {
  const [data] = await fmpFetch<any[]>(
    `${FMP_BASE}/quote/${encodeURIComponent(symbol)}`,
    {},
    60,
    [`quote:${symbol}`]
  );
  if (!data) throw new Error(`No quote found for ${symbol}`);

  return {
    symbol: data.symbol,
    name: data.name,
    price: data.price,
    changePercent: data.changesPercentage,
    change: data.change,
    volume: data.volume,
    marketCap: data.marketCap,
    dayHigh: data.dayHigh,
    dayLow: data.dayLow,
  };
}

export async function searchTickers(
  query: string
): Promise<TickerSearchResult[]> {
  if (query.trim().length < 1) return [];
  const data = await fmpFetch<any[]>(
    `${FMP_BASE}/search`,
    { query, limit: "8" },
    300 // ticker lists barely change — cache 5min
  );
  return data.map((d) => ({
    symbol: d.symbol,
    name: d.name,
    exchange: d.exchangeShortName,
  }));
}

/**
 * FMP's grades-consensus endpoint returns raw analyst counts. We normalize
 * that into a 0-100 score for the gauge needle position, weighting each
 * tier from strong sell (0) to strong buy (100).
 */
const UNAVAILABLE_CONSENSUS_BASE = {
  rating: "hold" as ConsensusRating,
  score: 50,
  numAnalysts: 0,
  breakdown: { strongBuy: 0, buy: 0, hold: 0, sell: 0, strongSell: 0 },
  priceTarget: { low: 0, average: 0, high: 0 },
  unavailable: true as const,
};

export async function getConsensus(
  symbol: string
): Promise<AnalystConsensus> {
  let data: any;
  try {
    [data] = await fmpFetch<any[]>(
      `${FMP_STABLE}/grades-consensus`,
      { symbol },
      900,
      [`consensus:${symbol}`]
    );
  } catch (err) {
    // 402/403 means the connected FMP account's plan doesn't cover this
    // endpoint — degrade to an "unavailable" state instead of taking down
    // the whole stock page. Anything else (5xx, network error) still
    // propagates, since that's a real outage worth surfacing as an error.
    if (err instanceof FmpApiError && (err.status === 402 || err.status === 403)) {
      return { symbol, ...UNAVAILABLE_CONSENSUS_BASE };
    }
    throw err;
  }

  const breakdown = {
    strongBuy: data?.strongBuy ?? 0,
    buy: data?.buy ?? 0,
    hold: data?.hold ?? 0,
    sell: data?.sell ?? 0,
    strongSell: data?.strongSell ?? 0,
  };

  const numAnalysts =
    breakdown.strongBuy +
    breakdown.buy +
    breakdown.hold +
    breakdown.sell +
    breakdown.strongSell;

  const weightedSum =
    breakdown.strongBuy * 100 +
    breakdown.buy * 75 +
    breakdown.hold * 50 +
    breakdown.sell * 25 +
    breakdown.strongSell * 0;

  const score = numAnalysts > 0 ? Math.round(weightedSum / numAnalysts) : 50;

  const rating: ConsensusRating =
    score >= 85
      ? "strong_buy"
      : score >= 65
      ? "buy"
      : score >= 40
      ? "hold"
      : score >= 20
      ? "sell"
      : "strong_sell";

  // Price target endpoint is a separate FMP call; fetched alongside.
  const [targetData] = await fmpFetch<any[]>(
    `${FMP_BASE}/price-target-summary`,
    { symbol },
    900
  ).catch(() => [null]);

  return {
    symbol,
    rating,
    score,
    numAnalysts,
    breakdown,
    priceTarget: {
      low: targetData?.lastMonthPriceTarget ?? 0,
      average: targetData?.lastQuarterPriceTargetAvg ?? 0,
      high: targetData?.lastYearPriceTargetHigh ?? 0,
    },
  };
}

export async function getTopGainers(limit = 100): Promise<TopMoverRow[]> {
  const data = await fmpFetch<any[]>(
    `${FMP_BASE}/stock_market/gainers`,
    {},
    60,
    ["top-gainers"]
  );

  return data.slice(0, limit).map((d, i) => ({
    rank: i + 1,
    symbol: d.symbol,
    name: d.name,
    price: d.price,
    changePercent: d.changesPercentage,
    change: d.change,
    volume: d.volume ?? 0,
    marketCap: d.marketCap ?? 0,
    dayHigh: d.dayHigh ?? d.price,
    dayLow: d.dayLow ?? d.price,
  }));
}

export async function getMajorIndices() {
  // ^GSPC = S&P 500, ^IXIC = Nasdaq, ^DJI = Dow Jones
  const symbols = ["%5EGSPC", "%5EIXIC", "%5EDJI"];
  const labels = ["S&P 500", "Nasdaq", "Dow Jones"];
  const data = await fmpFetch<any[]>(
    `${FMP_BASE}/quote/${symbols.join(",")}`,
    {},
    60,
    ["indices"]
  );
  return data.map((d, i) => ({
    symbol: d.symbol,
    label: labels[i] ?? d.symbol,
    price: d.price,
    changePercent: d.changesPercentage,
  }));
}

/** Recent headlines for a symbol, used as grounding context for the AI summary. */
export async function getRecentNews(symbol: string): Promise<string[]> {
  const data = await fmpFetch<any[]>(
    `${FMP_BASE}/stock_news`,
    { tickers: symbol, limit: "8" },
    900,
    [`news:${symbol}`]
  );
  return data.map((d) => `${d.title} — ${d.text?.slice(0, 200) ?? ""}`);
}
