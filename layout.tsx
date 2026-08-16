import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { TopNav } from "@/components/layout/TopNav";
import { MarketTicker } from "@/components/layout/MarketTicker";
import "./globals.css";

export const metadata: Metadata = {
  title: "Stock Pulse — Real-time analyst consensus & AI market summaries",
  description:
    "Search any stock, see aggregated Wall Street ratings, track daily gainers, and read AI summaries of why a stock moved.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClerkProvider>
      <html lang="en" className="dark">
        <body className="min-h-screen bg-base-950 bg-grid-fade bg-grid">
          <div className="min-h-screen bg-gradient-to-b from-base-950 via-base-950/95 to-base-950">
            <TopNav />
            <MarketTicker />
            <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
              {children}
            </main>
          </div>
        </body>
      </html>
    </ClerkProvider>
  );
}
