"use client";

import { useMemo, useState } from "react";
import type { Position } from "@/lib/analyze";
import { usd } from "@/lib/format";

const DAY = 86_400_000;

// ---------- Cumulative realized PnL ----------

export function EquityCurve({ positions }: { positions: Position[] }) {
  const points = useMemo(() => {
    const closed = positions
      .filter((p) => p.lastSellAt != null && p.realizedPnl !== 0)
      .sort((a, b) => a.lastSellAt! - b.lastSellAt!);
    const out: Array<{ t: number; v: number; symbol: string; d: number }> = [];
    let acc = 0;
    for (const p of closed) {
      acc += p.realizedPnl;
      out.push({ t: p.lastSellAt!, v: acc, symbol: p.symbol, d: p.realizedPnl });
    }
    return out;
  }, [positions]);
  const [hover, setHover] = useState<number | null>(null);

  if (points.length < 2) {
    return <div className="grid h-full place-items-center text-[12px] text-fg-4">Not enough closed trades yet.</div>;
  }

  const W = 600;
  const H = 168;
  const vs = points.map((p) => p.v);
  const lo = Math.min(0, ...vs);
  const hi = Math.max(0, ...vs);
  const x = (i: number) => (i / (points.length - 1)) * W;
  // Leave the top 40 units for the value readout.
  const y = (v: number) => H - 6 - ((v - lo) / Math.max(1e-9, hi - lo)) * (H - 46);
  const line = points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join("");
  const final = points[points.length - 1].v;
  const color = final >= 0 ? "#4cb782" : "#eb5757";
  const h = hover != null ? points[hover] : null;

  return (
    <div className="relative h-full">
      <div className="pointer-events-none absolute top-1 left-3 z-10">
        <div className={`num text-[15px] font-[590] ${(h?.v ?? final) >= 0 ? "text-good" : "text-bad"}`}>
          {usd(h?.v ?? final)}
        </div>
        <div className="text-[11px] text-fg-4">
          {h
            ? `${new Date(h.t).toLocaleDateString("en-US", { month: "short", day: "numeric" })} · ${h.symbol} ${h.d >= 0 ? "+" : ""}${usd(h.d)}`
            : `${points.length} closed trades`}
        </div>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full"
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const i = Math.round(((e.clientX - r.left) / r.width) * (points.length - 1));
          setHover(Math.max(0, Math.min(points.length - 1, i)));
        }}
        onMouseLeave={() => setHover(null)}
        role="img"
        aria-label="Cumulative realized PnL"
      >
        <defs>
          <linearGradient id="eq" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity="0.22" />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <line x1="0" x2={W} y1={y(0)} y2={y(0)} stroke="rgb(255 255 255 / 0.08)" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />
        <path d={`${line}L${W},${y(lo)}L0,${y(lo)}Z`} fill="url(#eq)" />
        <path d={line} fill="none" stroke={color} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
        {hover != null && (
          <line x1={x(hover)} x2={x(hover)} y1="0" y2={H} stroke="#62666d" vectorEffect="non-scaling-stroke" />
        )}
      </svg>
    </div>
  );
}

// ---------- Daily PnL calendar ----------

export function PnlCalendar({ positions, days, now }: { positions: Position[]; days: number; now: number }) {
  const { cells, max, green, red } = useMemo(() => {
    const byDay = new Map<number, number>();
    for (const p of positions) {
      if (p.lastSellAt == null || p.realizedPnl === 0) continue;
      const d = Math.floor(p.lastSellAt / DAY);
      byDay.set(d, (byDay.get(d) ?? 0) + p.realizedPnl);
    }
    const today = Math.floor(now / DAY);
    // Start on a Monday so columns are weeks.
    let start = today - days + 1;
    while (new Date(start * DAY).getUTCDay() !== 1) start--;
    const out: Array<{ d: number; v: number | null; inRange: boolean }> = [];
    for (let d = start; d <= today; d++) out.push({ d, v: byDay.get(d) ?? null, inRange: d > today - days });
    const vals = [...byDay.values()];
    return {
      cells: out,
      max: Math.max(1, ...vals.map(Math.abs)),
      green: vals.filter((v) => v > 0).length,
      red: vals.filter((v) => v < 0).length,
    };
  }, [positions, days, now]);

  const weeks = Math.ceil(cells.length / 7);

  return (
    <div className="flex h-full flex-col justify-between gap-2 px-3 py-2.5">
      <div
        className="grid flex-1 gap-[3px]"
        style={{ gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))`, gridTemplateRows: "repeat(7, minmax(0,1fr))", gridAutoFlow: "column" }}
      >
        {cells.map((c) => {
          const a = c.v == null ? 0 : 0.25 + 0.75 * Math.min(1, Math.abs(c.v) / max);
          const bg =
            c.v == null ? (c.inRange ? "#17181b" : "transparent") : c.v >= 0 ? `rgb(76 183 130 / ${a})` : `rgb(235 87 87 / ${a})`;
          const date = new Date(c.d * DAY).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
          return (
            <div
              key={c.d}
              title={c.v == null ? date : `${date}: ${usd(c.v)}`}
              className="min-h-[8px] rounded-[2px]"
              style={{ background: bg }}
            />
          );
        })}
      </div>
      <div className="flex items-center justify-between text-[11px] text-fg-4">
        <span>
          <span className="num text-good">{green}</span> green · <span className="num text-bad">{red}</span> red days
        </span>
        <span>UTC</span>
      </div>
    </div>
  );
}
