import { describe, it, expect, vi, beforeEach } from "vitest";
import { cached } from "@/lib/cache";

// No REDIS_URL is set in the test env, so lib/cache.ts falls back to its
// in-memory Map — exercising the same get-or-set contract Redis would.

describe("cached()", () => {
  beforeEach(() => {
    vi.useRealTimers();
  });

  it("calls the fetcher on a cold key", async () => {
    const fetcher = vi.fn().mockResolvedValue({ value: "first" });
    const result = await cached("test:cold-key", 60, fetcher);

    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(result.cached).toBe(false);
    expect(result.data).toEqual({ value: "first" });
  });

  it("does NOT call the fetcher again for a repeat request within the TTL — this is what stops duplicate OpenAI spend", async () => {
    const fetcher = vi.fn().mockResolvedValue({ value: "expensive-llm-call" });
    const key = "test:hot-key";

    const first = await cached(key, 60, fetcher);
    const second = await cached(key, 60, fetcher);
    const third = await cached(key, 60, fetcher);

    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(first.cached).toBe(false);
    expect(second.cached).toBe(true);
    expect(third.cached).toBe(true);
    expect(second.data).toEqual(first.data);
  });

  it("calls the fetcher independently for different keys (per-ticker isolation)", async () => {
    const fetcherA = vi.fn().mockResolvedValue({ symbol: "AAPL" });
    const fetcherB = vi.fn().mockResolvedValue({ symbol: "TSLA" });

    await cached("ai-summary:AAPL", 60, fetcherA);
    await cached("ai-summary:TSLA", 60, fetcherB);
    await cached("ai-summary:AAPL", 60, fetcherA);

    expect(fetcherA).toHaveBeenCalledTimes(1);
    expect(fetcherB).toHaveBeenCalledTimes(1);
  });

  it("re-calls the fetcher once the TTL has expired", async () => {
    vi.useFakeTimers();
    const fetcher = vi.fn().mockResolvedValue({ value: "v1" });
    const key = "test:expiring-key";

    await cached(key, 1, fetcher); // 1s TTL
    vi.advanceTimersByTime(1_500);
    await cached(key, 1, fetcher);

    expect(fetcher).toHaveBeenCalledTimes(2);
    vi.useRealTimers();
  });

  it("propagates fetcher errors without caching a bad result", async () => {
    const fetcher = vi
      .fn()
      .mockRejectedValueOnce(new Error("upstream failure"))
      .mockResolvedValueOnce({ value: "recovered" });
    const key = "test:error-key";

    await expect(cached(key, 60, fetcher)).rejects.toThrow("upstream failure");

    // A failed fetch must not poison the cache — the next call should retry.
    const retry = await cached(key, 60, fetcher);
    expect(retry.cached).toBe(false);
    expect(retry.data).toEqual({ value: "recovered" });
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
});
