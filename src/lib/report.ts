import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { type Report, buildReport } from "./analyze";

export const SOLANA_ADDRESS = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export const PERIODS = [7, 30, 90] as const;
export type Period = (typeof PERIODS)[number];
export const DEFAULT_PERIOD: Period = 90;

export function parsePeriod(raw: string | string[] | undefined): Period {
  const n = Number(Array.isArray(raw) ? raw[0] : raw);
  return PERIODS.find((p) => p === n) ?? DEFAULT_PERIOD;
}

export type ReportResult =
  | { ok: true; report: Report }
  | { ok: false; reason: "invalid-address" | "no-trades" | "upstream"; message: string };

/**
 * Cached per wallet and period for 10 minutes. It throws on upstream failure,
 * so a rate limit or outage is never cached; only real reports are.
 */
export async function cachedReport(wallet: string, periodDays: Period): Promise<Report> {
  "use cache";
  cacheTag(`wallet-${wallet}-${periodDays}`);
  cacheLife({ stale: 300, revalidate: 600, expire: 3600 });
  return buildReport({ wallet, periodDays });
}

export async function getReport(wallet: string, periodDays: Period): Promise<ReportResult> {
  if (!SOLANA_ADDRESS.test(wallet)) {
    return { ok: false, reason: "invalid-address", message: "That isn't a valid Solana wallet address." };
  }
  let report: Report;
  try {
    report = await cachedReport(wallet, periodDays);
  } catch (err) {
    // Errors crossing a cache boundary lose their class, so read the message.
    const msg = err instanceof Error ? err.message : "";
    console.error("report failed", { wallet, periodDays, msg });
    const status = /CoinGecko (\d{3})/.exec(msg)?.[1];
    return {
      ok: false,
      reason: "upstream",
      message:
        status === "429"
          ? "CoinGecko is rate limiting us right now. Wait a minute and reload."
          : status
            ? `CoinGecko returned ${status}. Try again in a minute.`
            : "Something went wrong while reading this wallet.",
    };
  }
  if (report.positions.length === 0) {
    return { ok: false, reason: "no-trades", message: `No token buys found for this wallet in the last ${periodDays} days.` };
  }
  return { ok: true, report };
}
