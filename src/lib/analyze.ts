import "server-only";
import {
  type Candle,
  type RawTrade,
  type TokenInfo,
  tokenHourlyCandles,
  poolsCreatedAt,
  tokensMulti,
  walletTradesPage,
} from "./cg";
import { duration, fmtX, pct, usd } from "./format";

// Tokens that are money, not positions. Swaps between these are ignored.
const QUOTE_TOKENS = new Set([
  "So11111111111111111111111111111111111111112", // wSOL
  "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v", // USDC
  "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB", // USDT
]);

const HOUR = 3_600_000;
const MAX_PAGES_PER_WINDOW = 4; // 300 trades per page
const MAX_TRADES = 3000;
const MAX_PRICED_POSITIONS = 80;
const CHASE_THRESHOLD = 0.5; // +50% in the hour before a buy
const REVENGE_WINDOW_MS = 15 * 60_000;
const CLOSED_RATIO = 0.9; // sold at least 90% of what was bought

type Fill = {
  token: string;
  pool: string;
  kind: "buy" | "sell";
  at: number;
  amount: number;
  usd: number;
  price: number;
  tx: string;
};

export type PositionStatus = "closed" | "open";

export type Position = {
  token: string;
  symbol: string;
  name: string;
  imageUrl: string | null;
  pool: string;
  status: PositionStatus;
  firstBuyAt: number;
  lastSellAt: number | null;
  buys: number;
  sells: number;
  buyUsd: number;
  sellUsd: number;
  avgBuy: number;
  avgSell: number | null;
  /** Sell value minus cost of the tokens sold. */
  realizedPnl: number;
  /** Current value of what's still held minus its cost. Only for open positions. */
  unrealizedPnl: number | null;
  exitMultiple: number | null;
  holdMinutes: number | null;
  tokenAgeMinutesAtBuy: number | null;
  /** Price change in the hour before the first buy, e.g. 0.8 = +80%. */
  pumpBeforeBuy: number | null;
  /** Close price 24h after the last sell. */
  priceAfter24h: number | null;
  /** Highest price within 48h after the last sell. */
  peakAfter48h: number | null;
  /** Extra USD you'd have made holding 24h longer (0 if it fell). */
  leftOnTable: number;
  afterLoss: boolean;
};

export type Leak = {
  id: "sold-early" | "chasing" | "revenge" | "sizing" | "holding-losers" | "bags";
  title: string;
  costUsd: number;
  headline: string;
  detail: string;
  stat: { label: string; value: string }[];
  evidence: string[]; // token addresses
};

export type Bucket = { label: string; count: number; winRate: number; pnl: number };

export type Edge = { title: string; detail: string; pnl: number; winRate: number; count: number };

export type Report = {
  wallet: string;
  periodDays: number;
  generatedAt: number;
  tradeCount: number;
  truncated: boolean;
  summary: {
    realizedPnl: number;
    unrealizedPnl: number;
    winRate: number;
    closedCount: number;
    openCount: number;
    tokensTraded: number;
    volumeUsd: number;
    medianHoldMinutes: number | null;
    medianExitMultiple: number | null;
    leftOnTable: number;
  };
  leaks: Leak[];
  edges: Edge[];
  buckets: { tokenAge: Bucket[]; timeOfDay: Bucket[]; holdTime: Bucket[] };
  positions: Position[];
  wrapped: {
    bestTrade: Position | null;
    worstTrade: Position | null;
    biggestFumble: Position | null;
    favoriteHour: string | null;
  };
};

// ---------------------------------------------------------------------------

export async function buildReport({
  wallet,
  periodDays,
}: {
  wallet: string;
  periodDays: number;
}): Promise<Report> {
  const { trades, truncated } = await fetchTrades({ wallet, periodDays });
  const fills = trades.flatMap(toFill);
  const grouped = groupBy(fills, (f) => f.token);

  const tokenAddrs = [...grouped.keys()];
  const tokens = await tokensMulti(tokenAddrs);
  // Dead tokens have no top pools left; date them by the pool the wallet first traded instead.
  const undated = tokenAddrs.filter((t) => tokens.get(t)?.launchedAt == null).map((t) => grouped.get(t)![0].pool);
  const poolAges = await poolsCreatedAt([...new Set(undated)]);

  let positions = [...grouped.entries()]
    .map(([token, fs]) => toPosition({ token, fills: fs, info: tokens.get(token), poolAges }))
    .filter((p): p is Position => p !== null);

  positions = await priceHistory(positions);
  markAfterLoss(positions);

  return summarize({ wallet, periodDays, positions, tradeCount: trades.length, truncated });
}

async function fetchTrades({ wallet, periodDays }: { wallet: string; periodDays: number }) {
  // Round to 5 minutes so repeat reports hit the same cache entries.
  const nowSec = Math.floor(Date.now() / 300_000) * 300;
  const windows: Array<{ from: number; to: number }> = [];
  for (let end = nowSec; end > nowSec - periodDays * 86_400; end -= 30 * 86_400) {
    windows.push({ from: Math.max(end - 30 * 86_400 + 1, nowSec - periodDays * 86_400), to: end });
  }

  let truncated = false;
  const pages = await Promise.all(
    windows.map(async ({ from, to }) => {
      const out: RawTrade[] = [];
      let cursor: string | undefined;
      for (let i = 0; i < MAX_PAGES_PER_WINDOW; i++) {
        const page = await walletTradesPage({ wallet, from, to, cursor });
        out.push(...page.trades);
        if (!page.nextCursor) return out;
        cursor = page.nextCursor;
      }
      truncated = true;
      return out;
    }),
  );

  const seen = new Set<string>();
  const trades = pages
    .flat()
    .filter((t) => {
      const key = `${t.tx_hash}:${t.kind}:${t.from_token_address}:${t.to_token_address}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return !t.is_anomalous;
    })
    .sort((a, b) => Date.parse(a.block_timestamp) - Date.parse(b.block_timestamp));

  if (trades.length > MAX_TRADES) truncated = true;
  return { trades: trades.slice(-MAX_TRADES), truncated };
}

function toFill(t: RawTrade): Fill[] {
  const isBuy = t.kind === "buy";
  const token = isBuy ? t.to_token_address : t.from_token_address;
  if (QUOTE_TOKENS.has(token)) return [];
  const amount = isBuy ? t.to_token_amount : t.from_token_amount;
  const price = (isBuy ? t.price_to_in_usd : t.price_from_in_usd) ?? (amount > 0 ? t.volume_in_usd / amount : 0);
  if (!(amount > 0) || !(t.volume_in_usd > 0)) return [];
  return [
    {
      token,
      pool: t.pool_address,
      kind: t.kind,
      at: Date.parse(t.block_timestamp),
      amount,
      usd: t.volume_in_usd,
      price,
      tx: t.tx_hash,
    },
  ];
}

function toPosition({
  token,
  fills,
  info,
  poolAges,
}: {
  token: string;
  fills: Fill[];
  info: TokenInfo | undefined;
  poolAges: Map<string, number>;
}): Position | null {
  const buys = fills.filter((f) => f.kind === "buy");
  const sells = fills.filter((f) => f.kind === "sell");
  // Without a buy inside the window we don't know the cost basis.
  if (buys.length === 0) return null;

  const firstBuyAt = buys[0].at;
  const sellsAfterBuy = sells.filter((s) => s.at >= firstBuyAt);

  const boughtAmt = sum(buys.map((b) => b.amount));
  const buyUsd = sum(buys.map((b) => b.usd));
  const soldAmtRaw = sum(sellsAfterBuy.map((s) => s.amount));
  const sellUsdRaw = sum(sellsAfterBuy.map((s) => s.usd));
  // Tokens can arrive by transfer; only count sells up to what was bought.
  const soldAmt = Math.min(soldAmtRaw, boughtAmt);
  const sellUsd = soldAmtRaw > 0 ? sellUsdRaw * (soldAmt / soldAmtRaw) : 0;

  const avgBuy = buyUsd / boughtAmt;
  const avgSell = soldAmt > 0 ? sellUsd / soldAmt : null;
  const status: PositionStatus = soldAmt >= boughtAmt * CLOSED_RATIO ? "closed" : "open";
  const lastSellAt = sellsAfterBuy.length ? sellsAfterBuy[sellsAfterBuy.length - 1].at : null;

  const realizedPnl = sellUsd - soldAmt * avgBuy;
  const heldAmt = boughtAmt - soldAmt;
  const unrealizedPnl =
    status === "open" && info?.priceUsd != null ? heldAmt * info.priceUsd - heldAmt * avgBuy : null;

  const poolCreated = info?.launchedAt ?? poolAges.get(buys[0].pool) ?? null;

  return {
    token,
    symbol: info?.symbol ?? token.slice(0, 4),
    name: info?.name ?? "Unknown token",
    imageUrl: info?.imageUrl ?? null,
    pool: buys[0].pool,
    status,
    firstBuyAt,
    lastSellAt,
    buys: buys.length,
    sells: sellsAfterBuy.length,
    buyUsd,
    sellUsd,
    avgBuy,
    avgSell,
    realizedPnl,
    unrealizedPnl,
    exitMultiple: avgSell != null && avgBuy > 0 ? avgSell / avgBuy : null,
    holdMinutes: status === "closed" && lastSellAt ? (lastSellAt - firstBuyAt) / 60_000 : null,
    tokenAgeMinutesAtBuy: poolCreated != null ? Math.max(0, (firstBuyAt - poolCreated) / 60_000) : null,
    pumpBeforeBuy: null,
    priceAfter24h: null,
    peakAfter48h: null,
    leftOnTable: 0,
    afterLoss: false,
  };
}

/** Pull hourly candles for the biggest positions to see what happened before and after. */
async function priceHistory(positions: Position[]): Promise<Position[]> {
  // Winners first (they drive "sold too early"), then everything else by size.
  const winners = positions
    .filter((p) => p.status === "closed" && p.realizedPnl > 0)
    .sort((a, b) => b.sellUsd - a.sellUsd)
    .slice(0, MAX_PRICED_POSITIONS / 2);
  const rest = positions.filter((p) => !winners.includes(p)).sort((a, b) => b.buyUsd - a.buyUsd);
  const toPrice = new Set(
    [...winners, ...rest].slice(0, MAX_PRICED_POSITIONS).map((p) => p.token),
  );
  const now = Date.now();

  return Promise.all(
    positions.map(async (p) => {
      if (!toPrice.has(p.token)) return p;
      // Hour-aligned so the request (and its cache key) is stable between reports.
      const end = Math.ceil(Math.min(now, (p.lastSellAt ?? now) + 48 * HOUR) / HOUR) * HOUR;
      const start = p.firstBuyAt - 3 * HOUR;
      const limit = Math.ceil((end - start) / HOUR) + 2;
      let candles: Candle[];
      try {
        candles = await tokenHourlyCandles({ token: p.token, beforeSec: end / 1000, limit });
      } catch {
        // Some tokens have no chart data. The position still counts, just without timing insights.
        return p;
      }
      if (candles.length === 0) return p;
      return { ...p, ...timingFromCandles(p, candles, now) };
    }),
  );
}

function timingFromCandles(p: Position, candles: Candle[], now: number): Partial<Position> {
  const at = (t: number) => {
    // Last candle that opened at or before t.
    let found: Candle | undefined;
    for (const c of candles) {
      if (c.t <= t) found = c;
      else break;
    }
    return found;
  };

  const buyCandle = at(p.firstBuyAt);
  const hourBefore = at(p.firstBuyAt - HOUR);
  const pumpBeforeBuy =
    buyCandle && hourBefore && hourBefore.o > 0 && hourBefore !== buyCandle
      ? p.avgBuy / hourBefore.o - 1
      : null;

  let priceAfter24h: number | null = null;
  let peakAfter48h: number | null = null;
  let leftOnTable = 0;
  if (p.lastSellAt && p.avgSell) {
    const target = p.lastSellAt + 24 * HOUR;
    if (target <= now) priceAfter24h = at(target)?.c ?? null;
    const after = candles.filter((c) => c.t > p.lastSellAt! && c.t <= p.lastSellAt! + 48 * HOUR);
    peakAfter48h = after.length ? Math.max(...after.map((c) => c.h)) : null;
    if (priceAfter24h && priceAfter24h > p.avgSell) {
      const soldAmt = p.sellUsd / p.avgSell;
      leftOnTable = soldAmt * (priceAfter24h - p.avgSell);
    }
  }

  return { pumpBeforeBuy, priceAfter24h, peakAfter48h, leftOnTable };
}

/** A buy is "after a loss" if it came within 15 minutes of closing a losing position. */
function markAfterLoss(positions: Position[]) {
  const lossExits = positions
    .filter((p) => p.status === "closed" && p.realizedPnl < 0 && p.lastSellAt)
    .map((p) => ({ at: p.lastSellAt!, token: p.token }));
  for (const p of positions) {
    p.afterLoss = lossExits.some(
      (e) => e.token !== p.token && p.firstBuyAt >= e.at && p.firstBuyAt - e.at <= REVENGE_WINDOW_MS,
    );
  }
}

// ---------------------------------------------------------------------------

function summarize({
  wallet,
  periodDays,
  positions,
  tradeCount,
  truncated,
}: {
  wallet: string;
  periodDays: number;
  positions: Position[];
  tradeCount: number;
  truncated: boolean;
}): Report {
  const closed = positions.filter((p) => p.status === "closed");
  const open = positions.filter((p) => p.status === "open");
  const winners = closed.filter((p) => p.realizedPnl > 0);
  const losers = closed.filter((p) => p.realizedPnl <= 0);

  const leaks = [
    soldEarlyLeak(closed),
    chasingLeak(closed),
    revengeLeak(closed),
    sizingLeak(winners, losers),
    holdingLosersLeak(winners, losers),
    bagsLeak(open),
  ]
    // A habit that cost nothing isn't a leak, whatever its win rate says.
    .filter((l): l is Leak => l !== null && l.costUsd >= 1)
    .sort((a, b) => b.costUsd - a.costUsd);

  const tokenAge = bucketize(closed, (p) => {
    const m = p.tokenAgeMinutesAtBuy;
    if (m == null) return null;
    if (m < 60) return "Under 1h old";
    if (m < 24 * 60) return "1h to 1 day";
    if (m < 7 * 24 * 60) return "1 to 7 days";
    return "Over a week";
  }, ["Under 1h old", "1h to 1 day", "1 to 7 days", "Over a week"]);

  const timeOfDay = bucketize(closed, (p) => {
    const h = new Date(p.firstBuyAt).getUTCHours();
    return HOUR_BLOCKS[Math.floor(h / 4)];
  }, HOUR_BLOCKS);

  const holdTime = bucketize(closed, (p) => {
    const m = p.holdMinutes;
    if (m == null) return null;
    if (m < 5) return "Under 5 min";
    if (m < 60) return "5 to 60 min";
    if (m < 24 * 60) return "1 to 24 hours";
    return "Over a day";
  }, ["Under 5 min", "5 to 60 min", "1 to 24 hours", "Over a day"]);

  const edges = findEdges({ tokenAge, timeOfDay, holdTime });

  const fumbles = closed.filter((p) => p.leftOnTable > 0).sort((a, b) => b.leftOnTable - a.leftOnTable);
  const bestHour = [...timeOfDay].filter((b) => b.count >= 3).sort((a, b) => b.pnl - a.pnl)[0];

  return {
    wallet,
    periodDays,
    generatedAt: Date.now(),
    tradeCount,
    truncated,
    summary: {
      realizedPnl: sum(positions.map((p) => p.realizedPnl)),
      unrealizedPnl: sum(open.map((p) => p.unrealizedPnl ?? 0)),
      winRate: closed.length ? winners.length / closed.length : 0,
      closedCount: closed.length,
      openCount: open.length,
      tokensTraded: positions.length,
      volumeUsd: sum(positions.map((p) => p.buyUsd + p.sellUsd)),
      medianHoldMinutes: median(closed.map((p) => p.holdMinutes).filter(isNum)),
      medianExitMultiple: median(closed.map((p) => p.exitMultiple).filter(isNum)),
      leftOnTable: sum(fumbles.map((p) => p.leftOnTable)),
    },
    leaks,
    edges,
    buckets: { tokenAge, timeOfDay, holdTime },
    positions: positions.sort((a, b) => b.firstBuyAt - a.firstBuyAt),
    wrapped: {
      bestTrade: maxBy(closed, (p) => p.realizedPnl),
      worstTrade: maxBy(closed, (p) => -p.realizedPnl),
      biggestFumble: fumbles[0] ?? null,
      favoriteHour: bestHour && bestHour.pnl > 0 ? bestHour.label : null,
    },
  };
}

const HOUR_BLOCKS = ["00–04 UTC", "04–08 UTC", "08–12 UTC", "12–16 UTC", "16–20 UTC", "20–24 UTC"];

// ---------- Leaks ----------

function soldEarlyLeak(closed: Position[]): Leak | null {
  const winners = closed.filter((p) => p.exitMultiple != null && p.exitMultiple > 1);
  const measured = winners.filter((p) => p.priceAfter24h != null && p.avgSell);
  const early = measured.filter((p) => p.leftOnTable > 0);
  if (early.length < 2) return null;
  const cost = sum(early.map((p) => p.leftOnTable));
  const afterMultiples = early.map((p) => p.priceAfter24h! / p.avgBuy);
  return {
    id: "sold-early",
    title: "You sell winners too early",
    costUsd: cost,
    headline: `${early.length} of ${measured.length} winning exits kept running after you sold.`,
    detail: `Your median winning exit was ${fmtX(median(winners.map((p) => p.exitMultiple!).filter(isNum)))}. A day later those same tokens sat at a median ${fmtX(median(afterMultiples))} of your entry. Holding 24 hours longer would have added the amount above.`,
    stat: [
      { label: "Median exit", value: fmtX(median(winners.map((p) => p.exitMultiple!).filter(isNum))) },
      { label: "24h later", value: fmtX(median(afterMultiples)) },
    ],
    evidence: early.sort((a, b) => b.leftOnTable - a.leftOnTable).slice(0, 8).map((p) => p.token),
  };
}

function chasingLeak(closed: Position[]): Leak | null {
  const measured = closed.filter((p) => p.pumpBeforeBuy != null);
  const chased = measured.filter((p) => p.pumpBeforeBuy! >= CHASE_THRESHOLD);
  const rest = measured.filter((p) => p.pumpBeforeBuy! < CHASE_THRESHOLD);
  if (chased.length < 5 || rest.length < 5) return null;
  const chaseWin = winRate(chased);
  const restWin = winRate(rest);
  const chasePnl = sum(chased.map((p) => p.realizedPnl));
  if (chaseWin >= restWin && chasePnl >= 0) return null;
  return {
    id: "chasing",
    title: "You chase pumps",
    costUsd: Math.max(0, -chasePnl),
    headline: `Buys made after a +50% hour win ${pct(chaseWin)} of the time, against ${pct(restWin)} for your other buys.`,
    detail: `Of ${measured.length} trades we could chart, ${chased.length} came right after the price had already run more than 50% in an hour. Together they returned ${usd(chasePnl)}.`,
    stat: [
      { label: "Win rate after a pump", value: pct(chaseWin) },
      { label: "Win rate otherwise", value: pct(restWin) },
    ],
    evidence: chased.sort((a, b) => a.realizedPnl - b.realizedPnl).slice(0, 8).map((p) => p.token),
  };
}

function revengeLeak(closed: Position[]): Leak | null {
  const revenge = closed.filter((p) => p.afterLoss);
  const rest = closed.filter((p) => !p.afterLoss);
  if (revenge.length < 3) return null;
  const rWin = winRate(revenge);
  const oWin = winRate(rest);
  const rPnl = sum(revenge.map((p) => p.realizedPnl));
  if (rWin >= oWin && rPnl >= 0) return null;
  return {
    id: "revenge",
    title: "You revenge trade",
    costUsd: Math.max(0, -rPnl),
    headline: `Trades opened within 15 minutes of a loss win ${pct(rWin)} of the time, against ${pct(oWin)} otherwise.`,
    detail: `${revenge.length} times you jumped into a new token right after closing a loser. Those trades returned ${usd(rPnl)} in total.`,
    stat: [
      { label: "Right after a loss", value: pct(rWin) },
      { label: "Otherwise", value: pct(oWin) },
    ],
    evidence: revenge.sort((a, b) => a.realizedPnl - b.realizedPnl).slice(0, 8).map((p) => p.token),
  };
}

function sizingLeak(winners: Position[], losers: Position[]): Leak | null {
  if (winners.length < 3 || losers.length < 3) return null;
  const winSize = mean(winners.map((p) => p.buyUsd));
  const loseSize = mean(losers.map((p) => p.buyUsd));
  if (loseSize < winSize * 1.25) return null;
  const totalLoss = -sum(losers.map((p) => p.realizedPnl));
  // Loss you'd have avoided by sizing losers like winners.
  const cost = totalLoss * (1 - winSize / loseSize);
  return {
    id: "sizing",
    title: "You size up on your losers",
    costUsd: Math.max(0, cost),
    headline: `Your losing trades were ${fmtX(loseSize / winSize)} the size of your winners.`,
    detail: `Average position on a loser: ${usd(loseSize)}. On a winner: ${usd(winSize)}. You bet bigger when you're more convinced, and conviction isn't paying. Sizing losers like winners would have saved the amount above.`,
    stat: [
      { label: "Avg loser size", value: usd(loseSize) },
      { label: "Avg winner size", value: usd(winSize) },
    ],
    evidence: losers.sort((a, b) => b.buyUsd - a.buyUsd).slice(0, 8).map((p) => p.token),
  };
}

function holdingLosersLeak(winners: Position[], losers: Position[]): Leak | null {
  const wHold = median(winners.map((p) => p.holdMinutes).filter(isNum));
  const lHold = median(losers.map((p) => p.holdMinutes).filter(isNum));
  if (wHold == null || lHold == null || winners.length < 3 || losers.length < 3) return null;
  if (lHold < wHold * 2) return null;
  const long = losers.filter((p) => p.holdMinutes != null && p.holdMinutes > wHold * 2);
  return {
    id: "holding-losers",
    title: "You hold losers too long",
    costUsd: Math.max(0, -sum(long.map((p) => p.realizedPnl))),
    headline: `You hold losers ${fmtX(lHold / wHold)} longer than winners.`,
    detail: `Median hold on a winner: ${duration(wHold)}. On a loser: ${duration(lHold)}. The amount above is what the losers you held past twice your winning hold time ended up costing.`,
    stat: [
      { label: "Winner hold", value: duration(wHold) },
      { label: "Loser hold", value: duration(lHold) },
    ],
    evidence: long.sort((a, b) => a.realizedPnl - b.realizedPnl).slice(0, 8).map((p) => p.token),
  };
}

function bagsLeak(open: Position[]): Leak | null {
  const bags = open.filter((p) => p.unrealizedPnl != null && p.unrealizedPnl < 0 && p.buyUsd >= 20);
  if (bags.length < 2) return null;
  const cost = -sum(bags.map((p) => p.unrealizedPnl!));
  return {
    id: "bags",
    title: "You're carrying bags",
    costUsd: cost,
    headline: `${bags.length} positions you never closed are down ${usd(cost)} from what you paid.`,
    detail: `These are tokens you bought in this period and still hold most of. Marked at today's price, they're underwater.`,
    stat: [
      { label: "Open bags", value: String(bags.length) },
      { label: "Unrealized", value: usd(-cost) },
    ],
    evidence: bags.sort((a, b) => a.unrealizedPnl! - b.unrealizedPnl!).slice(0, 8).map((p) => p.token),
  };
}

// ---------- Edges ----------

function findEdges(groups: Record<"tokenAge" | "timeOfDay" | "holdTime", Bucket[]>): Edge[] {
  const labels: Record<keyof typeof groups, (b: Bucket) => string> = {
    tokenAge: (b) => `Tokens ${b.label.toLowerCase()} when you buy`,
    timeOfDay: (b) => `Trades opened ${b.label}`,
    holdTime: (b) => `Holds of ${b.label.toLowerCase()}`,
  };
  const out: Edge[] = [];
  for (const key of Object.keys(groups) as Array<keyof typeof groups>) {
    const best = groups[key].filter((b) => b.count >= 3 && b.pnl > 0).sort((a, b) => b.pnl - a.pnl)[0];
    if (!best) continue;
    out.push({
      title: labels[key](best),
      detail: `${best.count} trades, ${pct(best.winRate)} win rate, ${usd(best.pnl)} realized.`,
      pnl: best.pnl,
      winRate: best.winRate,
      count: best.count,
    });
  }
  return out.sort((a, b) => b.pnl - a.pnl);
}

function bucketize(
  positions: Position[],
  key: (p: Position) => string | null,
  order: string[],
): Bucket[] {
  const groups = groupBy(
    positions.filter((p) => key(p) != null),
    (p) => key(p)!,
  );
  return order.map((label) => {
    const ps = groups.get(label) ?? [];
    return { label, count: ps.length, winRate: winRate(ps), pnl: sum(ps.map((p) => p.realizedPnl)) };
  });
}

// ---------- helpers ----------

function groupBy<T>(items: T[], key: (t: T) => string): Map<string, T[]> {
  const m = new Map<string, T[]>();
  for (const it of items) {
    const k = key(it);
    const arr = m.get(k);
    if (arr) arr.push(it);
    else m.set(k, [it]);
  }
  return m;
}
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const mean = (xs: number[]) => (xs.length ? sum(xs) / xs.length : 0);
function median(xs: number[]): number | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}
const isNum = (x: number | null): x is number => x != null && Number.isFinite(x);
const winRate = (ps: Position[]) => (ps.length ? ps.filter((p) => p.realizedPnl > 0).length / ps.length : 0);
function maxBy<T>(xs: T[], f: (x: T) => number): T | null {
  let best: T | null = null;
  for (const x of xs) if (best === null || f(x) > f(best)) best = x;
  return best;
}
