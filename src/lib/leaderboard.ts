import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { type TrendingToken, topTraders, trendingSolanaTokens } from "./cg";

export type LeaderRow = {
  wallet: string;
  label: string | null;
  realizedPnl: number;
  unrealizedPnl: number;
  tokens: number;
  wins: number;
  invested: number;
  trades: number;
  likelyBot: boolean;
  /** Sold far more than it ever bought: tokens arrived by transfer (dev, team or insider wallet). */
  insider: boolean;
  best: { symbol: string; imageUrl: string | null; pnl: number };
  traded: Array<{ symbol: string; imageUrl: string | null }>;
};

export type Leaderboard = { generatedAt: number; scanned: TrendingToken[]; rows: LeaderRow[] };

/** Top traders across today's trending Solana tokens, merged per wallet. Cached 15 minutes. */
export async function getLeaderboard(): Promise<Leaderboard> {
  "use cache";
  cacheTag("leaderboard");
  cacheLife({ stale: 300, revalidate: 900, expire: 3600 });

  const scanned = (await trendingSolanaTokens()).slice(0, 15);
  const perToken = await Promise.all(
    scanned.map(async (t) => ({ t, traders: await topTraders(t.token).catch(() => []) })),
  );

  const byWallet = new Map<string, LeaderRow>();
  for (const { t, traders } of perToken) {
    for (const tr of traders) {
      const realized = tr.realized_pnl_usd ?? 0;
      const trades = (tr.total_buy_count ?? 0) + (tr.total_sell_count ?? 0);
      const row =
        byWallet.get(tr.address) ??
        ({
          wallet: tr.address,
          label: tr.label ?? null,
          realizedPnl: 0,
          unrealizedPnl: 0,
          tokens: 0,
          wins: 0,
          invested: 0,
          trades: 0,
          likelyBot: false,
          insider: false,
          best: { symbol: t.symbol, imageUrl: t.imageUrl, pnl: -Infinity },
          traded: [],
        } satisfies LeaderRow);
      row.realizedPnl += realized;
      row.unrealizedPnl += tr.unrealized_pnl_usd ?? 0;
      row.tokens += 1;
      row.wins += realized > 0 ? 1 : 0;
      row.invested += tr.total_buy_usd ?? 0;
      row.trades += trades;
      // Hundreds of fills on one token is market-maker or bot behaviour, not a person.
      if (trades > 400 || /bot|mev|market maker/i.test(`${tr.type ?? ""} ${tr.label ?? ""}`)) row.likelyBot = true;
      if (realized > row.best.pnl) row.best = { symbol: t.symbol, imageUrl: t.imageUrl, pnl: realized };
      row.traded.push({ symbol: t.symbol, imageUrl: t.imageUrl });
      byWallet.set(tr.address, row);
    }
  }

  for (const r of byWallet.values()) r.insider = r.invested < 100 || r.realizedPnl > r.invested * 50;
  const rows = [...byWallet.values()].filter((r) => r.realizedPnl > 0).sort((a, b) => b.realizedPnl - a.realizedPnl).slice(0, 150);
  return { generatedAt: Date.now(), scanned, rows };
}
