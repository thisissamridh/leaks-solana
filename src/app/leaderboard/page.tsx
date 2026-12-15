import type { Metadata } from "next";
import { headers } from "next/headers";
import { connection } from "next/server";
import { LeaderboardView } from "@/components/app/leaderboard-view";
import { getLeaderboard } from "@/lib/leaderboard";
import { RATE_LIMITED, allowRequest } from "@/lib/ratelimit";

export const metadata: Metadata = { title: "Leaderboard · Leaks" };
export const maxDuration = 60;

export default async function LeaderboardPage() {
  // Build at request time, not during `next build`.
  await connection();
  const allowed = await allowRequest("light", await headers());
  const data = allowed ? await getLeaderboard().catch(() => null) : null;
  if (!data) {
    return (
      <main className="grid min-h-dvh place-items-center p-6 text-center">
        <div>
          <div className="text-[15px] font-[600]">Leaderboard is unavailable</div>
          <p className="mt-1 text-[13px] text-fg-3">{allowed ? "CoinGecko didn't respond. Try again in a minute." : RATE_LIMITED}</p>
        </div>
      </main>
    );
  }
  return <LeaderboardView data={data} />;
}
