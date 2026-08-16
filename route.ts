import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { getQuote, getConsensus } from "@/lib/fmp";
import { hasActiveSubscription } from "@/lib/stripe";

export async function GET(
  _req: NextRequest,
  { params }: { params: { ticker: string } }
) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const isSubscribed = await hasActiveSubscription(userId);
  if (!isSubscribed) {
    return NextResponse.json(
      { error: "Subscription required", code: "PAYWALL" },
      { status: 402 }
    );
  }

  const symbol = params.ticker.toUpperCase();

  try {
    const [quote, consensus] = await Promise.all([
      getQuote(symbol),
      getConsensus(symbol),
    ]);
    return NextResponse.json({ quote, consensus });
  } catch (err) {
    console.error(`[stock/${symbol}]`, err);
    return NextResponse.json(
      { error: `Could not fetch data for ${symbol}` },
      { status: 502 }
    );
  }
}
