import "server-only";
import { connection } from "next/server";

/**
 * Per-IP limits that protect the CoinGecko credit budget.
 * heavy: wallet reports, a fresh one costs ~110 API calls. light: candles, backtests, leaderboard.
 * Fixed one-minute windows held in memory; the app runs as a single server process.
 */
const LIMITS = { heavy: 6, light: 60 } as const;
const WINDOW_MS = 60_000;
const windows = new Map<string, { start: number; count: number }>();

function clientIp(headers: Headers): string {
  // Traefik sets X-Real-Ip to the connecting client; the last X-Forwarded-For hop is the one it appended.
  return headers.get("x-real-ip") ?? headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() ?? "unknown";
}

export async function allowRequest(kind: keyof typeof LIMITS, headers: Headers): Promise<boolean> {
  // Limits apply to real requests only, never to a prerender pass.
  await connection();
  const now = Date.now();
  if (windows.size > 10_000) for (const [k, w] of windows) if (now - w.start >= WINDOW_MS) windows.delete(k);

  const key = `${kind}:${clientIp(headers)}`;
  const w = windows.get(key);
  if (!w || now - w.start >= WINDOW_MS) {
    windows.set(key, { start: now, count: 1 });
    return true;
  }
  w.count++;
  return w.count <= LIMITS[kind];
}

export const RATE_LIMITED = "Too many requests from your connection. Wait a minute and try again.";
