import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const authMock = vi.fn();
vi.mock("@clerk/nextjs/server", () => ({
  auth: authMock,
}));

const hasActiveSubscriptionMock = vi.fn();
vi.mock("@/lib/stripe", () => ({
  hasActiveSubscription: hasActiveSubscriptionMock,
}));

const getQuoteMock = vi.fn();
const getConsensusMock = vi.fn();
vi.mock("@/lib/fmp", () => ({
  getQuote: getQuoteMock,
  getConsensus: getConsensusMock,
}));

import { GET } from "@/app/api/stock/[ticker]/route";

function makeRequest(ticker: string) {
  return new NextRequest(`http://localhost/api/stock/${ticker}`);
}

describe("GET /api/stock/[ticker] — paywall enforcement", () => {
  beforeEach(() => {
    authMock.mockReset();
    hasActiveSubscriptionMock.mockReset();
    getQuoteMock.mockReset();
    getConsensusMock.mockReset();
  });

  it("blocks signed-out requests with 401 before ever touching FMP or the subscription check", async () => {
    authMock.mockResolvedValue({ userId: null });

    const res = await GET(makeRequest("AAPL"), { params: { ticker: "AAPL" } });

    expect(res.status).toBe(401);
    expect(hasActiveSubscriptionMock).not.toHaveBeenCalled();
    expect(getQuoteMock).not.toHaveBeenCalled();
  });

  it("blocks signed-in, non-subscribed users with 402 and never returns quote/consensus data", async () => {
    authMock.mockResolvedValue({ userId: "user_free" });
    hasActiveSubscriptionMock.mockResolvedValue(false);

    const res = await GET(makeRequest("AAPL"), { params: { ticker: "AAPL" } });
    const body = await res.json();

    expect(res.status).toBe(402);
    expect(body.code).toBe("PAYWALL");
    expect(getQuoteMock).not.toHaveBeenCalled();
    expect(getConsensusMock).not.toHaveBeenCalled();
  });

  it("returns quote and consensus data for subscribed users", async () => {
    authMock.mockResolvedValue({ userId: "user_pro" });
    hasActiveSubscriptionMock.mockResolvedValue(true);
    getQuoteMock.mockResolvedValue({ symbol: "AAPL", price: 200 });
    getConsensusMock.mockResolvedValue({ symbol: "AAPL", score: 82 });

    const res = await GET(makeRequest("AAPL"), { params: { ticker: "AAPL" } });
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.quote.symbol).toBe("AAPL");
    expect(body.consensus.score).toBe(82);
  });

  it("never leaks paid data on a downstream FMP error — returns 502, not partial data", async () => {
    authMock.mockResolvedValue({ userId: "user_pro" });
    hasActiveSubscriptionMock.mockResolvedValue(true);
    getQuoteMock.mockRejectedValue(new Error("FMP timeout"));
    getConsensusMock.mockResolvedValue({ symbol: "AAPL", score: 82 });

    const res = await GET(makeRequest("AAPL"), { params: { ticker: "AAPL" } });

    expect(res.status).toBe(502);
  });
});
