import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { tokenFiveMinCandles, tokenHourlyCandles } from "@/lib/cg";
import { RATE_LIMITED, allowRequest } from "@/lib/ratelimit";

const MIN = 60_000;
const HOUR = 60 * MIN;
/** 5-minute candles cover up to 1000 bars (~83h); longer trades fall back to hourly. */
const FIVE_MIN_SPAN = 80 * HOUR;

const Query = z.object({
  token: z.string().regex(/^[1-9A-HJ-NP-Za-km-z]{32,44}$/),
  from: z.coerce.number().int().positive(),
  to: z.coerce.number().int().positive(),
});

/** OHLC candles for one token between two timestamps (ms), for the trade replay chart. */
export async function GET(req: NextRequest) {
  if (!(await allowRequest("light", req.headers))) return NextResponse.json({ error: RATE_LIMITED }, { status: 429 });
  const parsed = Query.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  if (!parsed.success) return NextResponse.json({ error: "bad query" }, { status: 400 });
  const { token, from } = parsed.data;
  const to = Math.min(Date.now(), parsed.data.to);
  const fine = to - from <= FIVE_MIN_SPAN;
  const step = fine ? 5 * MIN : HOUR;
  const limit = Math.min(1000, Math.ceil((to - from) / step) + 2);

  try {
    const candles = fine
      ? await tokenFiveMinCandles({ token, beforeSec: to / 1000, limit })
      : await tokenHourlyCandles({ token, beforeSec: to / 1000, limit });
    return NextResponse.json({ interval: fine ? "5m" : "1h", candles: candles.filter((c) => c.t >= from - step) });
  } catch {
    return NextResponse.json({ interval: fine ? "5m" : "1h", candles: [] });
  }
}
