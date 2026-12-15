import "server-only";
import { z } from "zod";

const BASE = "https://pro-api.coingecko.com/api/v3";
const NETWORK = "solana";

export class CoinGeckoError extends Error {
  constructor(
    readonly status: number,
    readonly path: string,
    message: string,
  ) {
    super(`CoinGecko ${status} on ${path}: ${message}`);
  }
}

function apiKey(): string {
  const key = process.env.COINGECKO_API_KEY;
  if (!key) throw new Error("COINGECKO_API_KEY is not set. Copy .env.example to .env.local.");
  return key;
}

// Small in-memory cache with in-flight de-duplication. Wallet reports reuse the
// same tokens and pools, so this saves a lot of calls within one server process.
type Entry = { expires: number; value: Promise<unknown> };
const cache = new Map<string, Entry>();
const MAX_ENTRIES = 5000;

/** Drop expired entries, then the oldest ones, so a long-running server stays bounded. */
function evict(now: number) {
  if (cache.size < MAX_ENTRIES) return;
  for (const [k, e] of cache) if (e.expires <= now) cache.delete(k);
  for (const k of cache.keys()) {
    if (cache.size < MAX_ENTRIES) break;
    cache.delete(k);
  }
}

// Simple concurrency gate so one report never bursts past the 500 req/min limit.
const MAX_CONCURRENT = 6;
let active = 0;
const waiting: Array<() => void> = [];
async function gate<T>(fn: () => Promise<T>): Promise<T> {
  if (active >= MAX_CONCURRENT) await new Promise<void>((resolve) => waiting.push(resolve));
  active++;
  try {
    return await fn();
  } finally {
    active--;
    waiting.shift()?.();
  }
}

async function request<S extends z.ZodType>({
  path,
  schema,
  ttlSeconds,
}: {
  path: string;
  schema: S;
  ttlSeconds: number;
}): Promise<z.infer<S>> {
  const now = Date.now();
  const hit = cache.get(path);
  if (hit && hit.expires > now) return hit.value as Promise<z.infer<S>>;

  const value = gate(async () => {
    for (let attempt = 0; ; attempt++) {
      const res = await fetch(`${BASE}${path}`, {
        headers: { "x-cg-pro-api-key": apiKey(), accept: "application/json" },
        cache: "no-store",
      });
      if (res.status === 429 && attempt < 5) {
        // Respect Retry-After when given, otherwise back off 2s, 4s, 8s, 16s, 30s.
        const retryAfter = Number(res.headers.get("retry-after"));
        const wait = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : Math.min(30_000, 2000 * 2 ** attempt);
        await new Promise((r) => setTimeout(r, wait));
        continue;
      }
      if (!res.ok) {
        const body = await res.text();
        throw new CoinGeckoError(res.status, path, body.slice(0, 200));
      }
      const json: unknown = await res.json();
      return schema.parse(json);
    }
  });

  evict(now);
  cache.set(path, { expires: now + ttlSeconds * 1000, value });
  // Retryable failures are forgotten at once. A 404 (token has no chart, pool gone) won't change soon, so it stays cached.
  value.catch((err: unknown) => {
    if (!(err instanceof CoinGeckoError && err.status === 404)) cache.delete(path);
  });
  return value;
}

// CoinGecko returns most numbers as long decimal strings.
const num = z.union([z.string(), z.number()]).transform((v) => Number(v));
const numOrNull = z
  .union([z.string(), z.number(), z.null()])
  .optional()
  .transform((v) => (v === null || v === undefined ? null : Number(v)));

// ---------- Wallet trades ----------

const TradeSchema = z.object({
  attributes: z.object({
    pool_address: z.string(),
    block_timestamp: z.string(),
    tx_hash: z.string(),
    kind: z.enum(["buy", "sell"]),
    from_token_address: z.string(),
    to_token_address: z.string(),
    from_token_amount: num,
    to_token_amount: num,
    price_from_in_usd: numOrNull,
    price_to_in_usd: numOrNull,
    volume_in_usd: num,
    is_anomalous: z.boolean().optional().default(false),
  }),
});

const TradesPageSchema = z.object({
  data: z.array(TradeSchema),
  meta: z.object({ next_cursor: z.string().nullable().optional() }).optional(),
});

export type RawTrade = z.infer<typeof TradeSchema>["attributes"];

export async function walletTradesPage({
  wallet,
  from,
  to,
  cursor,
}: {
  wallet: string;
  from: number;
  to: number;
  cursor?: string;
}): Promise<{ trades: RawTrade[]; nextCursor: string | null }> {
  const qs = new URLSearchParams({ per_page: "300", from: String(from), to: String(to) });
  if (cursor) qs.set("cursor", cursor);
  const page = await request({
    path: `/onchain/networks/${NETWORK}/wallets/${wallet}/trades?${qs}`,
    schema: TradesPageSchema,
    ttlSeconds: 600,
  });
  return { trades: page.data.map((t) => t.attributes), nextCursor: page.meta?.next_cursor ?? null };
}

// ---------- Tokens (metadata + current price) ----------

const TokenSchema = z.object({
  attributes: z.object({
    address: z.string(),
    name: z.string().nullable().optional(),
    symbol: z.string().nullable().optional(),
    image_url: z.string().nullable().optional(),
    price_usd: numOrNull,
  }),
  relationships: z
    .object({ top_pools: z.object({ data: z.array(z.object({ id: z.string() })) }).optional() })
    .optional(),
});

const IncludedPoolSchema = z.object({
  id: z.string(),
  type: z.string(),
  attributes: z.object({ pool_created_at: z.string().nullable().optional() }),
});

export type TokenInfo = {
  address: string;
  name: string;
  symbol: string;
  imageUrl: string | null;
  priceUsd: number | null;
  /** Earliest creation time across the token's top pools, as a proxy for launch (ms). */
  launchedAt: number | null;
};

export async function tokensMulti(addresses: string[]): Promise<Map<string, TokenInfo>> {
  const out = new Map<string, TokenInfo>();
  const chunks = chunk(addresses, 30);
  await Promise.all(
    chunks.map(async (part) => {
      const res = await request({
        // top_pools rides along in the same call, so token age needs no extra requests.
        path: `/onchain/networks/${NETWORK}/tokens/multi/${part.join(",")}?include=top_pools`,
        schema: z.object({ data: z.array(TokenSchema), included: z.array(IncludedPoolSchema).optional() }),
        ttlSeconds: 120,
      });
      const created = new Map<string, number>();
      for (const p of res.included ?? []) {
        if (p.type === "pool" && p.attributes.pool_created_at) created.set(p.id, Date.parse(p.attributes.pool_created_at));
      }
      for (const t of res.data) {
        const a = t.attributes;
        const poolTimes = (t.relationships?.top_pools?.data ?? []).flatMap((r) => created.get(r.id) ?? []);
        const image = a.image_url && a.image_url !== "missing.png" ? a.image_url : null;
        out.set(a.address, {
          address: a.address,
          name: a.name ?? "Unknown",
          symbol: a.symbol ?? "???",
          imageUrl: image,
          priceUsd: a.price_usd,
          launchedAt: poolTimes.length ? Math.min(...poolTimes) : null,
        });
      }
    }),
  );
  return out;
}

// ---------- Pools (creation time) ----------

const PoolSchema = z.object({
  attributes: z.object({
    address: z.string(),
    pool_created_at: z.string().nullable().optional(),
  }),
});

export async function poolsCreatedAt(addresses: string[]): Promise<Map<string, number>> {
  const out = new Map<string, number>();
  await Promise.all(
    chunk(addresses, 50).map(async (part) => {
      const res = await request({
        path: `/onchain/networks/${NETWORK}/pools/multi/${part.join(",")}`,
        schema: z.object({ data: z.array(PoolSchema) }),
        ttlSeconds: 86_400,
      });
      for (const p of res.data) {
        if (p.attributes.pool_created_at) out.set(p.attributes.address, Date.parse(p.attributes.pool_created_at));
      }
    }),
  );
  return out;
}

// ---------- Token OHLCV ----------

const OhlcvSchema = z.object({
  data: z.object({
    attributes: z.object({
      ohlcv_list: z.array(z.tuple([z.number(), num, num, num, num, num])),
    }),
  }),
});

export type Candle = { t: number; o: number; h: number; l: number; c: number };

/** Hourly candles ending at `beforeSec`, oldest first. */
export async function tokenHourlyCandles({
  token,
  beforeSec,
  limit,
}: {
  token: string;
  beforeSec: number;
  limit: number;
}): Promise<Candle[]> {
  // Round so repeated reports hit the cache.
  const before = Math.ceil(beforeSec / 3600) * 3600;
  const qs = new URLSearchParams({
    before_timestamp: String(before),
    limit: String(Math.min(1000, Math.max(2, limit))),
    currency: "usd",
  });
  const res = await request({
    path: `/onchain/networks/${NETWORK}/tokens/${token}/ohlcv/hour?${qs}`,
    schema: OhlcvSchema,
    ttlSeconds: 1800,
  });
  return res.data.attributes.ohlcv_list
    .map(([t, o, h, l, c]) => ({ t: t * 1000, o, h, l, c }))
    .sort((a, b) => a.t - b.t);
}

/** 5-minute candles ending at `beforeSec`, oldest first. Used by the backtester. */
export async function tokenFiveMinCandles({
  token,
  beforeSec,
  limit,
}: {
  token: string;
  beforeSec: number;
  limit: number;
}): Promise<Candle[]> {
  const before = Math.ceil(beforeSec / 300) * 300;
  const qs = new URLSearchParams({
    aggregate: "5",
    before_timestamp: String(before),
    limit: String(Math.min(1000, Math.max(2, limit))),
    currency: "usd",
  });
  const res = await request({
    path: `/onchain/networks/${NETWORK}/tokens/${token}/ohlcv/minute?${qs}`,
    schema: OhlcvSchema,
    ttlSeconds: 3600,
  });
  return res.data.attributes.ohlcv_list
    .map(([t, o, h, l, c]) => ({ t: t * 1000, o, h, l, c }))
    .sort((a, b) => a.t - b.t);
}

// ---------- Trending pools + top traders (leaderboard) ----------

const TrendingSchema = z.object({
  data: z.array(
    z.object({
      attributes: z.object({ address: z.string(), name: z.string(), reserve_in_usd: num, volume_usd: z.object({ h24: num }) }),
      relationships: z.object({ base_token: z.object({ data: z.object({ id: z.string() }) }) }),
    }),
  ),
  included: z
    .array(z.object({ id: z.string(), attributes: z.object({ symbol: z.string().nullable().optional(), image_url: z.string().nullable().optional() }) }))
    .optional(),
});

export type TrendingToken = { token: string; symbol: string; imageUrl: string | null; volume24h: number };

export async function trendingSolanaTokens(): Promise<TrendingToken[]> {
  const res = await request({
    path: `/onchain/networks/${NETWORK}/trending_pools?include=base_token&duration=24h`,
    schema: TrendingSchema,
    ttlSeconds: 600,
  });
  const meta = new Map((res.included ?? []).map((i) => [i.id, i.attributes]));
  const seen = new Set<string>();
  const out: TrendingToken[] = [];
  for (const p of res.data) {
    const id = p.relationships.base_token.data.id;
    const token = id.replace(/^solana_/, "");
    if (seen.has(token)) continue;
    seen.add(token);
    const m = meta.get(id);
    const image = m?.image_url && m.image_url !== "missing.png" ? m.image_url : null;
    out.push({ token, symbol: m?.symbol ?? token.slice(0, 4), imageUrl: image, volume24h: p.attributes.volume_usd.h24 });
  }
  return out;
}

const TraderSchema = z.object({
  address: z.string(),
  label: z.string().nullable().optional(),
  type: z.string().nullable().optional(),
  realized_pnl_usd: numOrNull,
  unrealized_pnl_usd: numOrNull,
  total_buy_count: numOrNull,
  total_sell_count: numOrNull,
  total_buy_usd: numOrNull,
});
export type TopTrader = z.infer<typeof TraderSchema>;

export async function topTraders(token: string): Promise<TopTrader[]> {
  const res = await request({
    path: `/onchain/networks/${NETWORK}/tokens/${token}/top_traders?traders=50&include_address_label=true`,
    schema: z.object({ data: z.object({ attributes: z.object({ traders: z.array(TraderSchema) }) }) }),
    ttlSeconds: 600,
  });
  return res.data.attributes.traders;
}

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}
