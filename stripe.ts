import Stripe from "stripe";
import type { SubscriptionStatus } from "@/types";

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY ?? "", {
  apiVersion: "2024-09-30.acacia",
});

// $30 NZD/month — set this Price ID up in the Stripe dashboard as a
// recurring monthly price in NZD, then drop the ID in env.
export const PRICE_ID = process.env.STRIPE_PRICE_ID_MONTHLY_NZD ?? "";

/**
 * Looks up the Clerk user's stored Stripe customer ID (set via Clerk's
 * user.publicMetadata during checkout completion — see the webhook route)
 * and checks for an active subscription.
 */
export async function hasActiveSubscription(userId: string): Promise<boolean> {
  const status = await getSubscriptionStatus(userId);
  return status.active;
}

export async function getSubscriptionStatus(
  userId: string
): Promise<SubscriptionStatus> {
  const { clerkClient } = await import("@clerk/nextjs/server");
  const client = await clerkClient();
  const user = await client.users.getUser(userId);
  const stripeCustomerId = user.publicMetadata.stripeCustomerId as
    | string
    | undefined;

  if (!stripeCustomerId) {
    return { active: false, plan: "free" };
  }

  const subs = await stripe.subscriptions.list({
    customer: stripeCustomerId,
    status: "active",
    limit: 1,
  });

  const sub = subs.data[0];
  if (!sub) return { active: false, plan: "free" };

  return {
    active: true,
    plan: "pro",
    renewsAt: new Date(sub.current_period_end * 1000).toISOString(),
  };
}

export async function createCheckoutSession(
  userId: string,
  userEmail: string
) {
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    payment_method_types: ["card"],
    line_items: [{ price: PRICE_ID, quantity: 1 }],
    customer_email: userEmail,
    client_reference_id: userId,
    // Tagging the subscription itself (not just the session) means the
    // `customer.subscription.deleted` webhook — which only receives the
    // Subscription object, not the original Checkout Session — can read
    // metadata.clerkUserId directly instead of needing a reverse lookup
    // from Stripe customer ID back to Clerk user.
    subscription_data: {
      metadata: { clerkUserId: userId },
    },
    success_url: `${process.env.NEXT_PUBLIC_APP_URL}/top-movers?checkout=success`,
    cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/?checkout=cancelled`,
  });
  return session;
}

/**
 * Clears the cached Stripe customer ID from Clerk metadata after a
 * subscription is deleted. Not load-bearing for access control —
 * hasActiveSubscription() always checks Stripe live — this just avoids a
 * stale-looking stripeCustomerId sitting in publicMetadata after a user
 * cancels, which is confusing to see in the Clerk dashboard.
 */
export async function clearSubscriptionMetadata(clerkUserId: string) {
  const { clerkClient } = await import("@clerk/nextjs/server");
  const client = await clerkClient();
  await client.users.updateUserMetadata(clerkUserId, {
    publicMetadata: {
      stripeCustomerId: null,
      subscriptionCanceledAt: new Date().toISOString(),
    },
  });
}
