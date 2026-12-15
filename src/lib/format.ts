export function usd(n: number): string {
  const sign = n < 0 ? "-" : "";
  const a = Math.abs(n);
  if (a >= 1_000_000) return `${sign}$${(a / 1_000_000).toFixed(2)}M`;
  if (a >= 10_000) return `${sign}$${(a / 1000).toFixed(1)}k`;
  if (a >= 1000) return `${sign}$${Math.round(a).toLocaleString("en-US")}`;
  return `${sign}$${a.toFixed(a < 10 ? 2 : 0)}`;
}
export const pct = (n: number) => `${Math.round(n * 100)}%`;
export const fmtX = (n: number | null) => (n == null ? "–" : `${n >= 10 ? n.toFixed(0) : n.toFixed(1)}x`);
export function duration(min: number): string {
  if (min < 1) return `${Math.round(min * 60)}s`;
  if (min < 60) return `${Math.round(min)} min`;
  if (min < 48 * 60) return `${(min / 60).toFixed(min < 600 ? 1 : 0)}h`;
  return `${Math.round(min / 1440)}d`;
}
