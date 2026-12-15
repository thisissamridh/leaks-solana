import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import type { Position } from "./analyze";
import { type Candle, tokenFiveMinCandles } from "./cg";
import { type Period, cachedReport } from "./report";

const MIN = 60_000;
const HOUR = 60 * MIN;
const WINDOW_AFTER = 72 * HOUR; // simulate up to 72h after entry
const MAX_TRADES = 120;

/** One of the wallet's real trades, with the price path after it bought. */
export type SimTrade = {
  token: string;
  symbol: string;
  imageUrl: string | null;
  entryAt: number;
  entry: number;
  size: number;
  actualPnl: number;
  tokenAgeMin: number | null;
  pump1h: number | null;
  afterLoss: boolean;
  /** [t, high, low, close] from entry onward. */
  path: Array<[number, number, number, number]>;
};

export type Universe = { wallet: string; periodDays: number; trades: SimTrade[]; skippedNoData: number };

/** Cached per wallet+period. Throws on upstream failure so errors are never cached. */
export async function loadUniverse(wallet: string, periodDays: Period): Promise<Universe> {
  "use cache";
  cacheTag(`backtest-${wallet}-${periodDays}`);
  cacheLife({ stale: 600, revalidate: 1800, expire: 7200 });

  const report = await cachedReport(wallet, periodDays);
  const picked = report.positions
    .filter((p) => p.buyUsd >= 10)
    .sort((a, b) => b.buyUsd - a.buyUsd)
    .slice(0, MAX_TRADES);

  const trades = await Promise.all(picked.map((p) => toSimTrade(p, report.generatedAt)));
  const ok = trades.filter((t): t is SimTrade => t !== null);
  return { wallet, periodDays, trades: ok, skippedNoData: picked.length - ok.length };
}

async function toSimTrade(p: Position, now: number): Promise<SimTrade | null> {
  const start = p.firstBuyAt - HOUR;
  const end = Math.min(now, p.firstBuyAt + WINDOW_AFTER);
  let candles: Candle[];
  try {
    candles = await tokenFiveMinCandles({ token: p.token, beforeSec: end / 1000, limit: Math.ceil((end - start) / (5 * MIN)) + 2 });
  } catch {
    return null;
  }
  // Only candles that open after the buy: the candle containing the buy also holds prices from before it.
  const after = candles.filter((c) => c.t >= p.firstBuyAt);
  if (after.length < 2) return null;
  const hourBefore = candles.find((c) => c.t >= p.firstBuyAt - HOUR);
  const pump1h = hourBefore && hourBefore.t < p.firstBuyAt - 30 * MIN && hourBefore.o > 0 ? p.avgBuy / hourBefore.o - 1 : null;
  const actualPnl = p.status === "open" ? (p.unrealizedPnl ?? p.realizedPnl) : p.realizedPnl;

  return {
    token: p.token,
    symbol: p.symbol,
    imageUrl: p.imageUrl,
    entryAt: p.firstBuyAt,
    entry: p.avgBuy,
    size: p.buyUsd,
    actualPnl,
    tokenAgeMin: p.tokenAgeMinutesAtBuy,
    pump1h,
    afterLoss: p.afterLoss,
    path: after.map((c) => [c.t, c.h, c.l, c.c]),
  };
}

// ---------------------------------------------------------------------------
// Rules and simulation (pure)
// ---------------------------------------------------------------------------

export const RuleSchema = z.object({
  takeProfit: z.coerce.number().min(1.05).max(100).nullable(), // exit multiple, e.g. 2 = 2x
  stopLoss: z.coerce.number().min(0.05).max(0.95).nullable(), // fraction lost, e.g. 0.3 = -30%
  maxHoldMin: z.coerce.number().min(5).max(72 * 60),
  skipYoungerThanMin: z.coerce.number().min(0).max(7 * 24 * 60),
  skipPumpAbove: z.coerce.number().min(0).max(100).nullable(), // skip if up more than this in the prior hour
  skipAfterLoss: z.boolean(),
  costPct: z.coerce.number().min(0).max(10), // fees + slippage per side, in %
});
export type Rule = z.infer<typeof RuleSchema>;

export type TradeResult = {
  token: string;
  symbol: string;
  imageUrl: string | null;
  entryAt: number;
  size: number;
  actualPnl: number;
  rulePnl: number | null; // null = skipped by an entry filter
  exitReason: "take-profit" | "stop-loss" | "max-hold" | "end-of-data" | "skipped";
  exitAt: number | null;
  exitMultiple: number | null;
};

export type BacktestResult = {
  rule: Rule;
  taken: number;
  skipped: number;
  actualPnl: number;
  rulePnl: number;
  ruleWinRate: number;
  actualWinRate: number;
  byReason: Record<TradeResult["exitReason"], number>;
  curve: Array<{ t: number; actual: number; rule: number }>;
  trades: TradeResult[];
};

export function simulate(universe: Universe, rule: Rule): BacktestResult {
  const cost = rule.costPct / 100;
  const trades: TradeResult[] = universe.trades.map((t) => {
    const base = { token: t.token, symbol: t.symbol, imageUrl: t.imageUrl, entryAt: t.entryAt, size: t.size, actualPnl: t.actualPnl };
    const skip =
      (rule.skipYoungerThanMin > 0 && t.tokenAgeMin != null && t.tokenAgeMin < rule.skipYoungerThanMin) ||
      (rule.skipPumpAbove != null && t.pump1h != null && t.pump1h > rule.skipPumpAbove) ||
      (rule.skipAfterLoss && t.afterLoss);
    if (skip) return { ...base, rulePnl: null, exitReason: "skipped", exitAt: null, exitMultiple: null };

    const tp = rule.takeProfit != null ? t.entry * rule.takeProfit : null;
    const sl = rule.stopLoss != null ? t.entry * (1 - rule.stopLoss) : null;
    const deadline = t.entryAt + rule.maxHoldMin * MIN;
    let exit: { price: number; at: number; reason: TradeResult["exitReason"] } | null = null;

    for (const [ts, high, low, close] of t.path) {
      // Same candle hits both: assume the stop fills first (conservative).
      if (sl != null && low <= sl) {
        exit = { price: sl, at: ts, reason: "stop-loss" };
        break;
      }
      if (tp != null && high >= tp) {
        exit = { price: tp, at: ts, reason: "take-profit" };
        break;
      }
      if (ts >= deadline) {
        exit = { price: close, at: ts, reason: "max-hold" };
        break;
      }
    }
    if (!exit) {
      const [ts, , , close] = t.path[t.path.length - 1];
      exit = { price: close, at: ts, reason: "end-of-data" };
    }
    const multiple = exit.price / t.entry;
    const pnl = t.size * multiple * (1 - cost) - t.size * (1 + cost);
    return { ...base, rulePnl: pnl, exitReason: exit.reason, exitAt: exit.at, exitMultiple: multiple };
  });

  const taken = trades.filter((t) => t.rulePnl != null);
  const byReason: BacktestResult["byReason"] = { "take-profit": 0, "stop-loss": 0, "max-hold": 0, "end-of-data": 0, skipped: 0 };
  for (const t of trades) byReason[t.exitReason]++;

  // Equity curves in entry order, so both lines share an x axis.
  const ordered = [...trades].sort((a, b) => a.entryAt - b.entryAt);
  let a = 0;
  let r = 0;
  const curve = ordered.map((t) => {
    a += t.actualPnl;
    r += t.rulePnl ?? 0;
    return { t: t.entryAt, actual: a, rule: r };
  });

  return {
    rule,
    taken: taken.length,
    skipped: trades.length - taken.length,
    actualPnl: a,
    rulePnl: r,
    ruleWinRate: taken.length ? taken.filter((t) => t.rulePnl! > 0).length / taken.length : 0,
    actualWinRate: trades.length ? trades.filter((t) => t.actualPnl > 0).length / trades.length : 0,
    byReason,
    curve,
    trades: ordered.reverse(),
  };
}

/** Grid search over exit rules, keeping the user's entry filters and cost. */
export function optimize(universe: Universe, base: Rule): Array<Pick<BacktestResult, "rule" | "rulePnl" | "ruleWinRate" | "taken">> {
  const tps = [null, 1.5, 2, 3, 5, 10];
  const sls = [null, 0.2, 0.35, 0.5];
  const holds = [30, 6 * 60, 24 * 60, 72 * 60];
  const out: Array<Pick<BacktestResult, "rule" | "rulePnl" | "ruleWinRate" | "taken">> = [];
  for (const takeProfit of tps)
    for (const stopLoss of sls)
      for (const maxHoldMin of holds) {
        const res = simulate(universe, { ...base, takeProfit, stopLoss, maxHoldMin });
        out.push({ rule: res.rule, rulePnl: res.rulePnl, ruleWinRate: res.ruleWinRate, taken: res.taken });
      }
  return out.sort((x, y) => y.rulePnl - x.rulePnl).slice(0, 5);
}
