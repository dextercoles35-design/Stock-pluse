import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock the Stripe SDK so `new Stripe(...)` in lib/stripe.ts returns an
// object whose subscriptions.list we control per test.
const listMock = vi.fn();
vi.mock("stripe", () => {
  return {
    default: vi.fn().mockImplementation(() => ({
      subscriptions: { list: listMock },
      checkout: { sessions: { create: vi.fn() } },
      webhooks: { constructEvent: vi.fn() },
    })),
  };
});

// Mock Clerk's backend client so we control what publicMetadata a "user"
// has without touching a real Clerk instance.
const getUserMock = vi.fn();
vi.mock("@clerk/nextjs/server", () => ({
  clerkClient: vi.fn().mockResolvedValue({
    users: { getUser: getUserMock },
  }),
}));

import { hasActiveSubscription, getSubscriptionStatus } from "@/lib/stripe";

describe("paywall gate — subscription status", () => {
  beforeEach(() => {
    listMock.mockReset();
    getUserMock.mockReset();
  });

  it("denies access when the user has no Stripe customer ID on file (never subscribed)", async () => {
    getUserMock.mockResolvedValue({ publicMetadata: {} });

    const active = await hasActiveSubscription("user_no_stripe_id");

    expect(active).toBe(false);
    expect(listMock).not.toHaveBeenCalled(); // no point calling Stripe with no customer ID
  });

  it("denies access when Stripe has no active subscription for the customer (lapsed/cancelled)", async () => {
    getUserMock.mockResolvedValue({
      publicMetadata: { stripeCustomerId: "cus_123" },
    });
    listMock.mockResolvedValue({ data: [] });

    const active = await hasActiveSubscription("user_lapsed");

    expect(active).toBe(false);
    expect(listMock).toHaveBeenCalledWith(
      expect.objectContaining({ customer: "cus_123", status: "active" })
    );
  });

  it("grants access when Stripe confirms an active subscription", async () => {
    getUserMock.mockResolvedValue({
      publicMetadata: { stripeCustomerId: "cus_456" },
    });
    listMock.mockResolvedValue({
      data: [{ current_period_end: 1_893_456_000 }],
    });

    const active = await hasActiveSubscription("user_active");
    const status = await getSubscriptionStatus("user_active");

    expect(active).toBe(true);
    expect(status.plan).toBe("pro");
    expect(status.renewsAt).toBeDefined();
  });

  it("checks Stripe live rather than trusting a stale customer ID — a deleted subscription reads as inactive even though metadata still has the ID", async () => {
    // Regression guard for the exact gap called out in the webhook review:
    // even if publicMetadata.stripeCustomerId is stale, we never trust it
    // by itself — status always comes from a live Stripe lookup.
    getUserMock.mockResolvedValue({
      publicMetadata: { stripeCustomerId: "cus_cancelled" },
    });
    listMock.mockResolvedValue({ data: [] });

    const active = await hasActiveSubscription("user_stale_metadata");
    expect(active).toBe(false);
  });
});
