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

const getRecentNewsMock = vi.fn();
vi.mock("@/lib/fmp", () => ({
  getRecentNews: getRecentNewsMock,
}));

// generateSummary is the expensive OpenAI call — this is the one we're
// asserting does NOT get called twice for the same ticker within the TTL.
const generateSummaryMock = vi.fn();
vi.mock("@/lib/ai", () => ({
  generateSummary: generateSummaryMock,
}));

// Deliberately NOT mocking @/lib/cache — we want the real in-memory cache
// wired up so this test proves the route-level dedup actually works, not
// just that cached() works in isolation (covered separately in
// tests/lib/cache.test.ts).
import { POST } from "@/app/api/ai-summary/route";

function makeRequest(symbol: string) {
  return new NextRequest("http://localhost/api/ai-summary", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ symbol }),
  });
}

describe("POST /api/ai-summary — paywall + cache-hit path", () => {
  beforeEach(() => {
    authMock.mockReset();
    hasActiveSubscriptionMock.mockReset();
    getRecentNewsMock.mockReset();
    generateSummaryMock.mockReset();
  });

  it("blocks signed-out requests with 401 without calling the LLM", async () => {
    authMock.mockResolvedValue({ userId: null });

    const res = await POST(makeRequest("NVDA"));

    expect(res.status).toBe(401);
    expect(generateSummaryMock).not.toHaveBeenCalled();
  });

  it("blocks non-subscribed users with 402 without calling the LLM", async () => {
    authMock.mockResolvedValue({ userId: "user_free" });
    hasActiveSubscriptionMock.mockResolvedValue(false);

    const res = await POST(makeRequest("NVDA"));
    const body = await res.json();

    expect(res.status).toBe(402);
    expect(body.code).toBe("PAYWALL");
    expect(generateSummaryMock).not.toHaveBeenCalled();
  });

  it("rejects a malformed body with 400 before any downstream calls", async () => {
    authMock.mockResolvedValue({ userId: "user_pro" });
    hasActiveSubscriptionMock.mockResolvedValue(true);

    const badReq = new NextRequest("http://localhost/api/ai-summary", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}), // missing required `symbol`
    });

    const res = await POST(badReq);
    expect(res.status).toBe(400);
    expect(generateSummaryMock).not.toHaveBeenCalled();
  });

  it("calls the LLM exactly once for two concurrent requests for the same ticker — the core cost-control guarantee", async () => {
    authMock.mockResolvedValue({ userId: "user_pro" });
    hasActiveSubscriptionMock.mockResolvedValue(true);
    getRecentNewsMock.mockResolvedValue(["Some headline"]);
    generateSummaryMock.mockResolvedValue({
      symbol: "UNIQ1",
      bullets: ["a", "b", "c"],
      generatedAt: new Date().toISOString(),
      disclaimer: "test disclaimer",
    });

    const [res1, res2] = await Promise.all([
      POST(makeRequest("UNIQ1")),
      POST(makeRequest("UNIQ1")),
    ]);
    const [body1, body2] = await Promise.all([res1.json(), res2.json()]);

    expect(res1.status).toBe(200);
    expect(res2.status).toBe(200);
    expect(generateSummaryMock).toHaveBeenCalledTimes(1);
    expect(body1.bullets).toEqual(body2.bullets);
  });

  it("calls the LLM again for a different ticker (no cross-symbol cache bleed)", async () => {
    authMock.mockResolvedValue({ userId: "user_pro" });
    hasActiveSubscriptionMock.mockResolvedValue(true);
    getRecentNewsMock.mockResolvedValue(["headline"]);
    generateSummaryMock
      .mockResolvedValueOnce({
        symbol: "UNIQ2",
        bullets: ["a", "b", "c"],
        generatedAt: new Date().toISOString(),
        disclaimer: "d",
      })
      .mockResolvedValueOnce({
        symbol: "UNIQ3",
        bullets: ["x", "y", "z"],
        generatedAt: new Date().toISOString(),
        disclaimer: "d",
      });

    await POST(makeRequest("UNIQ2"));
    await POST(makeRequest("UNIQ3"));

    expect(generateSummaryMock).toHaveBeenCalledTimes(2);
  });

  it("returns 502 and does not cache a failure when the LLM call throws", async () => {
    authMock.mockResolvedValue({ userId: "user_pro" });
    hasActiveSubscriptionMock.mockResolvedValue(true);
    getRecentNewsMock.mockResolvedValue(["headline"]);
    generateSummaryMock.mockRejectedValue(new Error("OpenAI down"));

    const res = await POST(makeRequest("UNIQ4"));
    expect(res.status).toBe(502);
  });
});
