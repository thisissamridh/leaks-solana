import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { RuleSchema, loadUniverse, optimize, simulate } from "@/lib/backtest";
import { RATE_LIMITED, allowRequest } from "@/lib/ratelimit";
import { PERIODS, SOLANA_ADDRESS } from "@/lib/report";

export const maxDuration = 120;

const Body = z.object({
  wallet: z.string().regex(SOLANA_ADDRESS),
  period: z.union([z.literal(PERIODS[0]), z.literal(PERIODS[1]), z.literal(PERIODS[2])]),
  rule: RuleSchema,
});

export async function POST(req: NextRequest) {
  if (!(await allowRequest("light", req.headers))) return NextResponse.json({ error: RATE_LIMITED }, { status: 429 });
  const json: unknown = await req.json().catch(() => null);
  const parsed = Body.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "Invalid backtest request." }, { status: 400 });
  const { wallet, period, rule } = parsed.data;

  try {
    const universe = await loadUniverse(wallet, period);
    if (universe.trades.length === 0) {
      return NextResponse.json({ error: "No trades with enough price history to backtest." }, { status: 422 });
    }
    return NextResponse.json({
      result: simulate(universe, rule),
      best: optimize(universe, rule),
      tradeCount: universe.trades.length,
      skippedNoData: universe.skippedNoData,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    const limited = msg.includes("CoinGecko 429");
    return NextResponse.json(
      { error: limited ? "CoinGecko is rate limiting us. Wait a minute and run it again." : "Couldn't load price history for this wallet." },
      { status: limited ? 429 : 502 },
    );
  }
}
