import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const constructEventMock = vi.fn();
vi.mock("@/lib/stripe", () => ({
  stripe: { webhooks: { constructEvent: constructEventMock } },
  clearSubscriptionMetadata: vi.fn(),
}));

const updateUserMetadataMock = vi.fn();
vi.mock("@clerk/nextjs/server", () => ({
  clerkClient: vi.fn().mockResolvedValue({
    users: { updateUserMetadata: updateUserMetadataMock },
  }),
}));

import { POST } from "@/app/api/webhooks/stripe/route";
import { clearSubscriptionMetadata } from "@/lib/stripe";

function makeRequest() {
  return new NextRequest("http://localhost/api/webhooks/stripe", {
    method: "POST",
    headers: { "stripe-signature": "test-sig" },
    body: "{}",
  });
}

describe("POST /api/webhooks/stripe", () => {
  beforeEach(() => {
    constructEventMock.mockReset();
    (clearSubscriptionMetadata as any).mockReset();
  });

  it("rejects requests with no stripe-signature header", async () => {
    const req = new NextRequest("http://localhost/api/webhooks/stripe", {
      method: "POST",
      body: "{}",
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it("rejects requests that fail signature verification", async () => {
    constructEventMock.mockImplementation(() => {
      throw new Error("bad signature");
    });
    const res = await POST(makeRequest());
    expect(res.status).toBe(400);
  });

  it("clears Clerk metadata when a tagged subscription is deleted", async () => {
    constructEventMock.mockReturnValue({
      type: "customer.subscription.deleted",
      data: {
        object: {
          id: "sub_123",
          metadata: { clerkUserId: "user_abc" },
        },
      },
    });

    const res = await POST(makeRequest());

    expect(res.status).toBe(200);
    expect(clearSubscriptionMetadata).toHaveBeenCalledWith("user_abc");
  });

  it("does not throw when a deleted subscription has no clerkUserId tag (older subscriptions predating the tag)", async () => {
    constructEventMock.mockReturnValue({
      type: "customer.subscription.deleted",
      data: { object: { id: "sub_untagged", metadata: {} } },
    });

    const res = await POST(makeRequest());

    expect(res.status).toBe(200);
    expect(clearSubscriptionMetadata).not.toHaveBeenCalled();
  });
});
