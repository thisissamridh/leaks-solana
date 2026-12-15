"use client";

import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { duration, pct, usd } from "@/lib/format";
import { TokenIcon } from "../token-icon";
import { I } from "./icons";

// Mirrors the server Rule shape (src/lib/backtest.ts).
type Rule = {
  takeProfit: number | null;
  stopLoss: number | null;
  maxHoldMin: number;
  skipYoungerThanMin: number;
  skipPumpAbove: number | null;
  skipAfterLoss: boolean;
  costPct: number;
};

const RuleZ = z.object({
  takeProfit: z.number().nullable(),
  stopLoss: z.number().nullable(),
  maxHoldMin: z.number(),
  skipYoungerThanMin: z.number(),
  skipPumpAbove: z.number().nullable(),
  skipAfterLoss: z.boolean(),
  costPct: z.number(),
});
const Reason = z.enum(["take-profit", "stop-loss", "max-hold", "end-of-data", "skipped"]);
const ResponseZ = z.object({
  result: z.object({
    taken: z.number(),
    skipped: z.number(),
    actualPnl: z.number(),
    rulePnl: z.number(),
    ruleWinRate: z.number(),
    actualWinRate: z.number(),
    byReason: z.record(Reason, z.number()),
    curve: z.array(z.object({ t: z.number(), actual: z.number(), rule: z.number() })),
    trades: z.array(
      z.object({
        token: z.string(),
        symbol: z.string(),
        imageUrl: z.string().nullable(),
        entryAt: z.number(),
        size: z.number(),
        actualPnl: z.number(),
        rulePnl: z.number().nullable(),
        exitReason: Reason,
        exitAt: z.number().nullable(),
        exitMultiple: z.number().nullable(),
      }),
    ),
  }),
  best: z.array(z.object({ rule: RuleZ, rulePnl: z.number(), ruleWinRate: z.number(), taken: z.number() })),
  tradeCount: z.number(),
  skippedNoData: z.number(),
});
type Res = z.infer<typeof ResponseZ>;

const DEFAULT_RULE: Rule = {
  takeProfit: 2,
  stopLoss: 0.35,
  maxHoldMin: 360,
  skipYoungerThanMin: 0,
  skipPumpAbove: null,
  skipAfterLoss: false,
  costPct: 1,
};

const REASON_LABEL: Record<z.infer<typeof Reason>, string> = {
  "take-profit": "Take profit",
  "stop-loss": "Stop loss",
  "max-hold": "Max hold",
  "end-of-data": "End of data",
  skipped: "Skipped",
};

const signed = (n: number) => `${n >= 0 ? "+" : ""}${usd(n)}`;

export function BacktestView({ wallet, period }: { wallet: string; period: number }) {
  const [rule, setRule] = useState<Rule>(DEFAULT_RULE);
  const [state, setState] = useState<{ status: "loading" } | { status: "error"; message: string } | { status: "ready"; data: Res }>({ status: "loading" });
  const [running, setRunning] = useState(false);
  const key = JSON.stringify(rule);

  useEffect(() => {
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      setRunning(true);
      fetch("/api/backtest", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ wallet, period, rule: JSON.parse(key) }),
        signal: ctrl.signal,
      })
        .then(async (r) => {
          const json: unknown = await r.json();
          if (!r.ok) {
            const msg = z.object({ error: z.string() }).safeParse(json);
            setState({ status: "error", message: msg.success ? msg.data.error : "Backtest failed." });
            return;
          }
          const parsed = ResponseZ.safeParse(json);
          setState(parsed.success ? { status: "ready", data: parsed.data } : { status: "error", message: "Unexpected response." });
        })
        .catch(() => {
          if (!ctrl.signal.aborted) setState({ status: "error", message: "Backtest failed." });
        })
        .finally(() => {
          if (!ctrl.signal.aborted) setRunning(false);
        });
    }, 250);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [wallet, period, key]);

  const set = <K extends keyof Rule>(k: K, v: Rule[K]) => setRule((r) => ({ ...r, [k]: v }));

  return (
    <div className="mx-auto grid max-w-[1180px] gap-6 px-6 pt-8 pb-28 lg:grid-cols-[300px_minmax(0,1fr)]">
      {/* Rule builder */}
      <aside className="space-y-5 lg:sticky lg:top-6 lg:self-start">
        <div>
          <h2 className="text-[17px] font-[600] tracking-[-0.015em]">Backtest your trades</h2>
          <p className="mt-1 text-[13px] leading-relaxed text-fg-3">
            Replay your real entries with different exit rules and filters. Every rule runs on 5-minute price history from CoinGecko.
          </p>
        </div>

        <Field label="Take profit at">
          <Options value={rule.takeProfit} onChange={(v) => set("takeProfit", v)} options={[[null, "Off"], [1.5, "1.5x"], [2, "2x"], [3, "3x"], [5, "5x"], [10, "10x"]]} />
        </Field>
        <Field label="Stop loss at">
          <Options value={rule.stopLoss} onChange={(v) => set("stopLoss", v)} options={[[null, "Off"], [0.2, "-20%"], [0.35, "-35%"], [0.5, "-50%"]]} />
        </Field>
        <Field label="Sell after">
          <Options value={rule.maxHoldMin} onChange={(v) => set("maxHoldMin", v)} options={[[30, "30m"], [360, "6h"], [1440, "24h"], [4320, "72h"]]} />
        </Field>

        <Field label="Entry filters">
          <div className="overflow-hidden rounded-lg border border-line">
            <Toggle on={rule.skipYoungerThanMin > 0} onChange={(on) => set("skipYoungerThanMin", on ? 60 : 0)} label="Skip tokens under 1h old" />
            <Toggle on={rule.skipPumpAbove != null} onChange={(on) => set("skipPumpAbove", on ? 0.5 : null)} label="Skip buys after a +50% hour" />
            <Toggle on={rule.skipAfterLoss} onChange={(on) => set("skipAfterLoss", on)} label="Skip trades right after a loss" />
          </div>
        </Field>

        <Field label="Fees + slippage per side">
          <Options value={rule.costPct} onChange={(v) => set("costPct", v)} options={[[0.5, "0.5%"], [1, "1%"], [2, "2%"], [3, "3%"]]} />
        </Field>

        <p className="text-[11.5px] leading-relaxed text-fg-4">
          Fills are assumed at the rule price. When one candle hits both levels, the stop fills first. Single wicks on thin pools can still flatter
          take-profit results.
        </p>
      </aside>

      {/* Results */}
      <section className="min-w-0">
        {state.status === "loading" && <LoadingResults />}
        {state.status === "error" && (
          <div className="rounded-lg border border-line px-5 py-10 text-center text-[13px] text-fg-3">{state.message}</div>
        )}
        {state.status === "ready" && <Results data={state.data} running={running} onApply={(r) => setRule(r)} current={rule} />}
      </section>
    </div>
  );
}

function Results({ data, running, onApply, current }: { data: Res; running: boolean; onApply: (r: Rule) => void; current: Rule }) {
  const r = data.result;
  const diff = r.rulePnl - r.actualPnl;
  return (
    <div className={`space-y-6 transition-opacity ${running ? "opacity-60" : ""}`}>
      {/* Headline comparison */}
      <div className="grid overflow-hidden rounded-xl border border-line sm:grid-cols-3">
        <Stat label="What you made" value={signed(r.actualPnl)} tone={r.actualPnl >= 0 ? "good" : "bad"} sub={`${pct(r.actualWinRate)} win rate`} />
        <Stat label="With this rule" value={signed(r.rulePnl)} tone={r.rulePnl >= 0 ? "good" : "bad"} sub={`${pct(r.ruleWinRate)} win rate · ${r.taken} trades`} />
        <Stat
          label="Difference"
          value={signed(diff)}
          tone={diff >= 0 ? "good" : "bad"}
          sub={diff >= 0 ? "the rule beats you" : "you beat the rule"}
          accent
        />
      </div>

      {/* Curve */}
      <div className="rounded-xl border border-line">
        <div className="flex items-center gap-4 border-b border-line px-4 py-2.5 text-[12px]">
          <span className="font-[550] text-fg-2">Cumulative PnL</span>
          <span className="flex items-center gap-1.5 text-fg-3">
            <span className="h-[2px] w-3 rounded bg-fg-3" /> You
          </span>
          <span className="flex items-center gap-1.5 text-fg-3">
            <span className="h-[2px] w-3 rounded bg-accent-hi" /> Rule
          </span>
          <span className="ml-auto text-fg-4">
            {data.tradeCount} trades replayed{data.skippedNoData > 0 && ` · ${data.skippedNoData} had no price history`}
          </span>
        </div>
        <div className="h-[220px] p-3">
          <TwoLine points={r.curve} />
        </div>
        <div className="flex flex-wrap gap-2 border-t border-line px-4 py-2.5">
          {(Object.keys(REASON_LABEL) as Array<keyof typeof REASON_LABEL>).map((k) =>
            r.byReason[k] ? (
              <span key={k} className="pill h-6 cursor-default px-2.5 text-[11.5px]">
                <span className="text-fg-3">{REASON_LABEL[k]}</span>
                <span className="text-fg tabular-nums">{r.byReason[k]}</span>
              </span>
            ) : null,
          )}
        </div>
      </div>

      {/* Optimizer */}
      <div className="rounded-xl border border-line">
        <div className="flex items-center gap-2 border-b border-line px-4 py-2.5">
          <I.bolt size={14} className="text-warn" />
          <span className="text-[12.5px] font-[550] text-fg-2">Best exit rules for your trades</span>
          <span className="ml-auto text-[11.5px] text-fg-4">96 combinations tested, your filters kept</span>
        </div>
        {data.best.map((b, i) => {
          const active = JSON.stringify(b.rule) === JSON.stringify(current);
          return (
            <button
              key={i}
              type="button"
              onClick={() => onApply(b.rule)}
              className={`flex w-full items-center gap-3 border-b border-line px-4 py-2.5 text-left last:border-b-0 transition-colors ${active ? "bg-hover" : "hover:bg-hover/50"}`}
            >
              <span className="w-5 text-[12px] text-fg-4 tabular-nums">{i + 1}</span>
              <span className="text-[13px] text-fg">{describe(b.rule)}</span>
              <span className="ml-auto text-[12px] text-fg-3 tabular-nums">{pct(b.ruleWinRate)} win</span>
              <span className={`w-24 text-right text-[13px] font-[550] tabular-nums ${b.rulePnl >= 0 ? "text-good" : "text-bad"}`}>{signed(b.rulePnl)}</span>
              <span className="w-12 text-right text-[11.5px] text-fg-4">{active ? "applied" : "apply"}</span>
            </button>
          );
        })}
      </div>

      {/* Trade by trade */}
      <div className="overflow-hidden rounded-xl border border-line">
        <div className="grid grid-cols-[minmax(0,1fr)_90px_110px_90px_90px] gap-3 border-b border-line bg-[#141517] px-4 py-2 text-[11.5px] text-fg-4">
          <span>Trade</span>
          <span className="text-right">Size</span>
          <span className="text-right">Rule exit</span>
          <span className="text-right">You</span>
          <span className="text-right">Rule</span>
        </div>
        {r.trades.slice(0, 80).map((t) => (
          <div key={t.token + t.entryAt} className="grid grid-cols-[minmax(0,1fr)_90px_110px_90px_90px] items-center gap-3 border-b border-line/70 px-4 py-2 last:border-b-0">
            <span className="flex min-w-0 items-center gap-2">
              <TokenIcon p={t} size={16} />
              <span className="truncate text-[13px] text-fg">{t.symbol}</span>
            </span>
            <span className="text-right text-[12px] text-fg-3 tabular-nums">{usd(t.size)}</span>
            <span className="text-right text-[12px] text-fg-3">
              {t.exitReason === "skipped" ? (
                <span className="text-fg-4">Skipped</span>
              ) : (
                <>
                  {REASON_LABEL[t.exitReason]}
                  {t.exitAt != null && <span className="text-fg-4"> · {duration((t.exitAt - t.entryAt) / 60_000)}</span>}
                </>
              )}
            </span>
            <span className={`text-right text-[12.5px] tabular-nums ${t.actualPnl >= 0 ? "text-good" : "text-bad"}`}>{signed(t.actualPnl)}</span>
            <span className={`text-right text-[12.5px] font-[550] tabular-nums ${t.rulePnl == null ? "text-fg-4" : t.rulePnl >= 0 ? "text-good" : "text-bad"}`}>
              {t.rulePnl == null ? "–" : signed(t.rulePnl)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function describe(r: Rule): string {
  const parts = [
    r.takeProfit ? `Take profit ${r.takeProfit}x` : "No take profit",
    r.stopLoss ? `stop ${Math.round(r.stopLoss * -100)}%` : "no stop",
    `sell after ${duration(r.maxHoldMin)}`,
  ];
  return parts.join(", ");
}

function Stat({ label, value, sub, tone, accent }: { label: string; value: string; sub: string; tone: "good" | "bad"; accent?: boolean }) {
  return (
    <div className={`border-line px-5 py-4 not-last:border-b sm:not-last:border-r sm:not-last:border-b-0 ${accent ? "bg-accent/[0.06]" : ""}`}>
      <div className="text-[12px] text-fg-3">{label}</div>
      <div className={`mt-1 text-[24px] font-[600] tracking-[-0.02em] tabular-nums ${tone === "good" ? "text-good" : "text-bad"}`}>{value}</div>
      <div className="text-[12px] text-fg-4">{sub}</div>
    </div>
  );
}

function TwoLine({ points }: { points: Array<{ t: number; actual: number; rule: number }> }) {
  const geo = useMemo(() => {
    if (points.length < 2) return null;
    const W = 800;
    const H = 200;
    const all = points.flatMap((p) => [p.actual, p.rule]);
    const lo = Math.min(0, ...all);
    const hi = Math.max(0, ...all);
    const x = (i: number) => (i / (points.length - 1)) * W;
    const y = (v: number) => H - 4 - ((v - lo) / Math.max(1e-9, hi - lo)) * (H - 8);
    const line = (k: "actual" | "rule") => points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(p[k]).toFixed(1)}`).join("");
    return { W, H, zero: y(0), actual: line("actual"), rule: line("rule") };
  }, [points]);
  if (!geo) return null;
  return (
    <svg viewBox={`0 0 ${geo.W} ${geo.H}`} preserveAspectRatio="none" className="h-full w-full" role="img" aria-label="Your PnL against the rule's PnL">
      <line x1="0" x2={geo.W} y1={geo.zero} y2={geo.zero} stroke="rgb(255 255 255 / 0.1)" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />
      <path d={geo.actual} fill="none" stroke="#8a8f98" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
      <path d={geo.rule} fill="none" stroke="#7c85ff" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-2 text-[12px] font-[550] text-fg-3">{label}</div>
      {children}
    </div>
  );
}

function Options<T extends number | null>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: Array<[T, string]> }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map(([v, label]) => (
        <button key={label} type="button" data-active={v === value} onClick={() => onChange(v)} className="pill h-[26px] px-2.5 text-[12px]">
          {label}
        </button>
      ))}
    </div>
  );
}

function Toggle({ on, onChange, label }: { on: boolean; onChange: (on: boolean) => void; label: string }) {
  return (
    <button type="button" onClick={() => onChange(!on)} className="flex w-full items-center justify-between border-b border-line px-3 py-2.5 text-left text-[12.5px] text-fg-2 last:border-b-0 hover:bg-hover/50">
      {label}
      <span className={`relative h-[18px] w-8 rounded-full transition-colors ${on ? "bg-accent" : "bg-hover"}`}>
        <span className={`absolute top-[3px] size-3 rounded-full bg-white transition-all ${on ? "left-[17px]" : "left-[3px]"}`} />
      </span>
    </button>
  );
}

function LoadingResults() {
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-line px-5 py-6">
        <div className="text-[13.5px] font-[550]">Loading price history for your trades</div>
        <p className="mt-1 text-[12.5px] text-fg-3">The first run pulls 5-minute candles for up to 120 trades, usually 20 to 40 seconds. After that, every rule change is instant.</p>
      </div>
      <div className="skeleton h-24" />
      <div className="skeleton h-56" />
      <div className="skeleton h-40" />
    </div>
  );
}
