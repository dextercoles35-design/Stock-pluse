import Link from "next/link";
import { Activity, TrendingUp } from "lucide-react";
import { SignedIn, SignedOut, UserButton } from "@clerk/nextjs";
import { StockSearch } from "@/components/search/StockSearch";

export function TopNav() {
  return (
    <header className="sticky top-0 z-50 border-b border-base-800 bg-base-950/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center gap-6 px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-signal-gain/10 ring-1 ring-signal-gain/30">
            <Activity className="h-4 w-4 text-signal-gain" strokeWidth={2.5} />
          </div>
          <span className="text-sm font-semibold tracking-tight text-zinc-100">
            Stock Pulse
          </span>
        </Link>

        <div className="hidden flex-1 md:block">
          <StockSearch variant="compact" />
        </div>

        <nav className="ml-auto flex items-center gap-5">
          <Link
            href="/top-movers"
            className="flex items-center gap-1.5 text-sm font-medium text-zinc-400 transition hover:text-zinc-100"
          >
            <TrendingUp className="h-4 w-4" />
            <span className="hidden sm:inline">Top Gainers</span>
          </Link>

          <SignedIn>
            <UserButton
              appearance={{
                elements: { avatarBox: "h-8 w-8 ring-1 ring-base-700" },
              }}
            />
          </SignedIn>
          <SignedOut>
            <div className="flex items-center gap-2">
              <Link
                href="/sign-in"
                className="hidden text-sm font-medium text-zinc-400 transition hover:text-zinc-100 sm:inline"
              >
                Sign in
              </Link>
              <Link
                href="/sign-up"
                className="rounded-md bg-zinc-100 px-3.5 py-1.5 text-sm font-semibold text-base-950 transition hover:bg-white"
              >
                Sign up free
              </Link>
            </div>
          </SignedOut>
        </nav>
      </div>
    </header>
  );
}
