# Stock Pulse

Dark-mode stock research app: search a ticker, see aggregated Wall Street
analyst consensus, read an AI-generated summary of why it moved, and browse
daily top gainers. Gated behind a $30 NZD/month Stripe subscription.

## Stack

- Next.js 15 (App Router) + TypeScript + Tailwind
- Clerk — auth
- Stripe — subscription billing ($30 NZD/mo)
- Financial Modeling Prep — quotes, consensus ratings, top gainers, news
- OpenAI (`gpt-4o-mini`) — AI move summaries
- Redis (`ioredis`) — 60-minute cache on AI summaries, keyed per ticker
  (falls back to an in-memory Map if `REDIS_URL` is unset, for local dev only)

## Setup

```bash
npm install
cp .env.example .env.local   # fill in the keys below
npm run dev
```

## Testing

```bash
npm test
```

Covers the two places a bug either leaks paid content or burns OpenAI
spend, called out below:

- `tests/api/stock.test.ts`, `tests/lib/stripe.test.ts` — the paywall gate.
  Asserts signed-out and non-subscribed requests never reach FMP, that
  subscription status is always resolved live against Stripe (never
  trusted from stale Clerk metadata alone), and that a downstream FMP
  failure returns a clean 502 instead of partial data.
- `tests/lib/cache.test.ts`, `tests/api/ai-summary.test.ts` — the AI
  summary cache-hit path. Asserts concurrent requests for the same ticker
  trigger exactly one `generateSummary` (i.e. one OpenAI) call, that
  different tickers don't share a cache entry, that a failed generation
  isn't cached, and exercises the route end-to-end with the real
  in-memory cache wired up (not mocked) so the dedup is proven at the
  route level, not just inside `cached()` in isolation.
- `tests/api/webhook.test.ts` — signature verification and the
  `customer.subscription.deleted` handler.

Required keys (see `.env.example`):

- **Clerk** — publishable + secret key from the Clerk dashboard.
- **Stripe** — secret key, webhook signing secret, and a recurring monthly
  Price ID created in NZD for $30. Point a webhook at
  `/api/webhooks/stripe` listening for **both**
  `checkout.session.completed` (grants access) and
  `customer.subscription.deleted` (clears the stale customer ID from
  Clerk metadata on cancellation — cosmetic only, access itself is always
  checked live against Stripe).
- **FMP** — API key from financialmodelingprep.com. The free tier is enough
  to test `/quote`, `/search`, and `/stock_market/gainers`; the
  grades-consensus and price-target endpoints used in `lib/fmp.ts` need a
  paid FMP plan.
- **OpenAI** — API key for `gpt-4o-mini`.
- **Redis** — optional locally; required in production so the AI summary
  cache is shared across serverless instances (an in-memory Map won't be,
  since each instance has its own).

## How the pieces fit together

```
app/
  page.tsx                    → hero search (home) — free, no account needed
  sign-in/[[...sign-in]]/     → Clerk sign-in, styled to match the theme
  sign-up/[[...sign-up]]/     → Clerk sign-up
  stock/[ticker]/page.tsx     → dashboard: paywall check → quote + consensus + AI panel
  top-movers/page.tsx         → sortable gainers table — free, no account needed
  api/
    stock/[ticker]/route.ts   → quote + consensus, subscription-gated
    ai-summary/route.ts       → Redis-cached AI summary, subscription-gated
    top-gainers/route.ts      → gainers list (public — used as a hook, no paywall)
    search/route.ts           → ticker autocomplete
    indices/route.ts          → S&P 500 / Nasdaq / Dow for the ticker bar
    checkout/route.ts         → creates Stripe Checkout session
    webhooks/stripe/route.ts  → confirms subscription, tags Clerk user metadata

lib/
  fmp.ts       → all Financial Modeling Prep calls, each with Next.js fetch
                 cache tags (60s quotes, 15min consensus, 5min news/search)
  ai.ts        → OpenAI call with the fixed system prompt, JSON-only output
  cache.ts     → Redis get-or-set wrapper used by the AI summary route
  stripe.ts    → checkout session creation + subscription status lookup

components/
  layout/      → TopNav, MarketTicker
  search/      → StockSearch (debounced autocomplete, keyboard nav)
  dashboard/   → StockHeader, ConsensusGauge, AISummaryPanel, PaywallOverlay
  movers/      → TopMoversTable (client-sorted, 10/100 toggle)
```

### Why two caching layers

FMP data (`lib/fmp.ts`) uses Next's built-in `fetch` cache with
`revalidate` + `tags` — cheap, per-endpoint, no extra infra. The AI summary
(`lib/cache.ts`) uses Redis explicitly instead, because it's the one call
worth protecting hardest: it's the most expensive request in the app (an
LLM call) and the one most likely to get hammered concurrently the moment a
ticker is trending — many users hitting the same symbol should trigger
exactly one OpenAI call per hour, not one per request.

### Free tier vs. subscription

The product boundary is deliberately simple:

| | Free (no account, or signed in but not subscribed) | Subscribed ($30 NZD/mo) |
|---|---|---|
| Top gainers list (Top 10 / Top 100) | ✅ full access | ✅ |
| Live quote, day change | ❌ | ✅ |
| Analyst consensus gauge + price targets | ❌ | ✅ |
| AI summary of why it moved | ❌ | ✅ |

`/top-movers` and its API (`/api/top-gainers`) are excluded from Clerk's
route matcher entirely, so they're reachable with no account at all — this
is the free hook. Every ticker row links to `/stock/[ticker]`, which is
where the gate sits: the page checks `hasActiveSubscription` server-side
before rendering anything real, and shows `PaywallOverlay` (a blurred
preview) otherwise. `PaywallOverlay` branches on sign-in state — signed-out
visitors see "Sign up free," already-signed-in free users see "Subscribe"
directly. The API routes (`/api/stock/*`, `/api/ai-summary`) enforce the
same subscription check independently, so the data can't be reached by
calling the API directly either — this is the exact path
`tests/api/stock.test.ts` and `tests/api/ai-summary.test.ts` cover.

## Remaining gap before launch

FMP's `stable/grades-consensus` and `price-target-summary` endpoints
require a paid FMP plan. `getConsensus()` now catches a 402/403 from FMP
specifically and returns `{ unavailable: true }` instead of throwing, and
`ConsensusGauge` renders a plain "unavailable" message instead of crashing
the page — so a plan gap degrades gracefully rather than breaking the
dashboard. Still worth confirming your FMP tier actually includes those
endpoints before launch, or swapping in Alpha Vantage's equivalent, since
right now every free-tier FMP key will show every stock as "unavailable."
