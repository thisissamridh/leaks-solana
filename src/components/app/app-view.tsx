"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import type { Bucket, Leak, Position, Report } from "@/lib/analyze";
import { duration, fmtX, pct, usd } from "@/lib/format";
import { TokenIcon } from "../token-icon";
import { CandleChart } from "./candle-chart";
import { EquityCurve, PnlCalendar } from "./charts";
import { I, StatusGlyph } from "./icons";
import { BacktestView } from "./backtest-view";
import { rememberWallet, useOpenPalette, useRecentWallets } from "./palette";

type View = "overview" | "leaks" | "trades" | "patterns" | "backtest";
type TradeView = "all" | "winners" | "losers" | "open" | "fumbles";
type TradeFilter = { kind: "view"; view: TradeView } | { kind: "leak"; leak: Leak };

const pnlOf = (p: Position) => (p.status === "open" ? (p.unrealizedPnl ?? p.realizedPnl) : p.realizedPnl);
const signed = (n: number) => `${n >= 0 ? "+" : ""}${usd(n)}`;
const short = (a: string) => `${a.slice(0, 4)}…${a.slice(-4)}`;

export function AppView({ report }: { report: Report }) {
  const [view, setView] = useState<View>("overview");
  const [filter, setFilter] = useState<TradeFilter>({ kind: "view", view: "all" });
  const [selected, setSelected] = useState<string | null>(null);
  const [wrapped, setWrapped] = useState(false);
  const byToken = useMemo(() => new Map(report.positions.map((p) => [p.token, p])), [report.positions]);

  useEffect(() => rememberWallet(report.wallet), [report.wallet]);

  const openTrades = (f: TradeFilter) => {
    setFilter(f);
    setView("trades");
  };

  return (
    <Shell
      report={report}
      view={view}
      filter={filter}
      onView={setView}
      onTrades={openTrades}
      onWrapped={() => setWrapped(true)}
    >
      {view === "overview" && (
        <Overview
          report={report}
          byToken={byToken}
          onLeak={(l) => openTrades({ kind: "leak", leak: l })}
          onSelect={setSelected}
          onView={setView}
        />
      )}
      {view === "leaks" && <LeaksView report={report} byToken={byToken} onSelect={setSelected} onTrades={openTrades} />}
      {view === "trades" && (
        <TradesView positions={report.positions} filter={filter} onFilter={setFilter} selected={selected} onSelect={setSelected} now={report.generatedAt} />
      )}
      {view === "patterns" && <PatternsView report={report} />}
      {view === "backtest" && <BacktestView wallet={report.wallet} period={report.periodDays} />}

      {selected && byToken.get(selected) && <TradePanel key={selected} p={byToken.get(selected)!} onClose={() => setSelected(null)} />}
      {wrapped && <WrappedModal report={report} onClose={() => setWrapped(false)} />}
    </Shell>
  );
}

// ===========================================================================
// Shell: icon rail + sidebar + inset main card
// ===========================================================================

function Shell({
  report,
  view,
  filter,
  onView,
  onTrades,
  onWrapped,
  children,
}: {
  report: Report;
  view: View;
  filter: TradeFilter;
  onView: (v: View) => void;
  onTrades: (f: TradeFilter) => void;
  onWrapped: () => void;
  children: React.ReactNode;
}) {
  const openPalette = useOpenPalette();
  const recent = useRecentWallets();
  const [copied, setCopied] = useState(false);
  const [periodOpen, setPeriodOpen] = useState(false);

  const nav: Array<{ id: View; label: string; icon: keyof typeof I; count?: number }> = [
    { id: "overview", label: "Overview", icon: "home" },
    { id: "leaks", label: "Leaks", icon: "drop", count: report.leaks.length },
    { id: "trades", label: "Trades", icon: "list" },
    { id: "patterns", label: "Patterns", icon: "bars" },
    { id: "backtest", label: "Backtest", icon: "chart" },
  ];
  const views: Array<{ id: TradeView; label: string; glyph: React.ReactNode }> = [
    { id: "winners", label: "Winners", glyph: <StatusGlyph kind="won" /> },
    { id: "losers", label: "Losers", glyph: <StatusGlyph kind="lost" /> },
    { id: "open", label: "Open positions", glyph: <StatusGlyph kind="open" /> },
    { id: "fumbles", label: "Fumbles", glyph: <span className="size-[9px] rounded-full bg-warn" /> },
  ];

  return (
    <div className="flex h-dvh bg-canvas p-2 pl-0">
      {/* Icon rail */}
      <div className="hidden w-[52px] shrink-0 flex-col items-center gap-1 pt-2 md:flex">
        <Link href="/" className="mb-3 grid size-8 place-items-center" aria-label="Leaks home">
          <Mark />
        </Link>
        {nav.map((n) => {
          const Icon = I[n.icon];
          return (
            <button
              key={n.id}
              type="button"
              onClick={() => onView(n.id)}
              className={`grid size-9 place-items-center rounded-lg transition-colors ${view === n.id ? "bg-hover text-fg" : "text-fg-3 hover:bg-hover/60 hover:text-fg-2"}`}
              aria-label={n.label}
            >
              <Icon />
            </button>
          );
        })}
        <button type="button" onClick={openPalette} className="mt-1 grid size-9 place-items-center rounded-lg text-fg-3 hover:bg-hover/60 hover:text-fg-2" aria-label="Search wallet">
          <I.search />
        </button>
      </div>

      {/* Sidebar */}
      <aside className="hidden w-[240px] shrink-0 flex-col pr-2 lg:flex">
        <div className="flex h-12 items-center gap-2 pl-3">
          <span className="text-[14px] font-[590] text-fg">Home</span>
          <div className="ml-auto flex items-center gap-1">
            <button type="button" className="ghost-icon" aria-label="More">
              <I.dots />
            </button>
            <button type="button" onClick={openPalette} className="icon-btn" aria-label="New report">
              <I.plus size={14} />
            </button>
          </div>
        </div>

        <nav className="mt-1 space-y-px">
          {nav.map((n) => {
            const Icon = I[n.icon];
            const on = view === n.id && !(n.id === "trades" && filter.kind === "view" && filter.view !== "all");
            return (
              <SideItem key={n.id} active={on} onClick={() => (n.id === "trades" ? onTrades({ kind: "view", view: "all" }) : onView(n.id))}>
                <Icon className="text-fg-3" />
                {n.label}
                {n.count ? <span className="ml-auto text-[11.5px] text-fg-4">{n.count}</span> : null}
              </SideItem>
            );
          })}
        </nav>

        <SideGroup title="Views">
          {views.map((v) => (
            <SideItem
              key={v.id}
              active={view === "trades" && filter.kind === "view" && filter.view === v.id}
              onClick={() => onTrades({ kind: "view", view: v.id })}
            >
              <span className="grid w-4 place-items-center">{v.glyph}</span>
              {v.label}
            </SideItem>
          ))}
        </SideGroup>

        {report.leaks.length > 0 && (
          <SideGroup title="Leaks">
            {report.leaks.map((l) => (
              <SideItem
                key={l.id}
                active={view === "trades" && filter.kind === "leak" && filter.leak.id === l.id}
                onClick={() => onTrades({ kind: "leak", leak: l })}
              >
                <I.drop className="text-bad" />
                <span className="truncate">{l.title.replace(/^You('re)? /, "").replace(/^\w/, (c) => c.toUpperCase())}</span>
              </SideItem>
            ))}
          </SideGroup>
        )}

        <SideGroup title="Discover">
          <Link href="/leaderboard" className="flex h-8 items-center gap-2.5 rounded-md px-3 text-[13px] text-fg-2 transition-colors hover:bg-hover/60">
            <I.bars className="text-fg-3" />
            Leaderboard
          </Link>
        </SideGroup>

        <SideGroup title="Recent wallets">
          {recent.slice(0, 5).map((w) => (
            <Link
              key={w}
              href={`/w/${w}`}
              className={`flex h-8 items-center gap-2.5 rounded-md px-3 text-[13px] transition-colors ${w === report.wallet ? "bg-hover text-fg" : "text-fg-2 hover:bg-hover/60"}`}
            >
              <I.wallet className="text-fg-3" />
              <span className="font-mono text-[12px]">{short(w)}</span>
            </Link>
          ))}
        </SideGroup>

        <div className="mt-auto px-3 pb-2 text-[11.5px] text-fg-4">
          <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer" className="hover:text-fg-3">
            Data by CoinGecko
          </a>
        </div>
      </aside>

      {/* Main card */}
      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-line bg-panel ml-2 md:ml-0">
        {/* Header row 1: breadcrumb */}
        <div className="flex h-12 shrink-0 items-center gap-2 border-b border-line px-4">
          <I.wallet className="text-accent-hi" />
          <span className="text-[13px] text-fg-2">Wallets</span>
          <I.right className="text-fg-4" />
          <span className="font-mono text-[12.5px] text-fg">{short(report.wallet)}</span>
          <I.star className="text-[#f2c94c]" size={14} />
          <button type="button" className="ghost-icon" aria-label="More">
            <I.dots />
          </button>
          <div className="ml-auto flex items-center gap-1">
            <button
              type="button"
              className="ghost-icon"
              aria-label="Copy link"
              title={copied ? "Copied" : "Copy link"}
              onClick={async () => {
                await navigator.clipboard.writeText(window.location.href);
                setCopied(true);
                setTimeout(() => setCopied(false), 1200);
              }}
            >
              {copied ? <span className="text-[11px] text-good">✓</span> : <I.link />}
            </button>
            <button type="button" onClick={openPalette} className="ghost-icon" aria-label="Search">
              <I.search />
            </button>
          </div>
        </div>

        {/* Header row 2: pill tabs + actions */}
        <div className="flex h-12 shrink-0 items-center gap-1.5 px-3">
          {nav.map((n) => (
            <button key={n.id} type="button" data-active={view === n.id} onClick={() => onView(n.id)} className="pill">
              {n.label}
            </button>
          ))}
          <div className="ml-auto flex items-center gap-1.5">
            <div className="relative">
              <button type="button" className="pill" onClick={() => setPeriodOpen((o) => !o)}>
                <I.calendar size={14} className="text-fg-3" />
                Last {report.periodDays} days
                <I.chevron className="text-fg-3" />
              </button>
              {periodOpen && (
                <div className="absolute top-9 right-0 z-30 w-40 overflow-hidden rounded-lg border border-line-strong bg-[#151618] p-1 shadow-2xl shadow-black/60">
                  {[7, 30, 90].map((d) => (
                    <Link
                      key={d}
                      href={`/w/${report.wallet}?d=${d}`}
                      onClick={() => setPeriodOpen(false)}
                      className={`flex h-8 items-center justify-between rounded-md px-2.5 text-[13px] hover:bg-hover ${d === report.periodDays ? "text-fg" : "text-fg-2"}`}
                    >
                      Last {d} days
                      {d === report.periodDays && <span className="text-accent-hi">✓</span>}
                    </Link>
                  ))}
                </div>
              )}
            </div>
            <button type="button" className="pill" onClick={onWrapped}>
              <I.gift size={14} className="text-fg-3" />
              Wrapped
            </button>
          </div>
        </div>

        <div className="scroll min-h-0 flex-1">{children}</div>
      </div>
    </div>
  );
}

function SideItem({ active, onClick, children }: { active?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex h-8 w-full items-center gap-2.5 rounded-md px-3 text-left text-[13px] transition-colors ${active ? "bg-hover text-fg" : "text-fg-2 hover:bg-hover/60"}`}
    >
      {children}
    </button>
  );
}

function SideGroup({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="mt-5">
      <button type="button" onClick={() => setOpen((o) => !o)} className="flex h-7 items-center gap-1 px-3 text-[12.5px] text-fg-3 hover:text-fg-2">
        {title}
        <I.chevron size={10} className={`transition-transform ${open ? "" : "-rotate-90"}`} />
      </button>
      {open && <div className="mt-0.5 space-y-px">{children}</div>}
    </div>
  );
}

export function Mark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 22 22" fill="none" aria-hidden>
      <circle cx="11" cy="11" r="10" fill="#e6e6e6" />
      <path d="M11 5.2c2.4 3.2 3.7 5.2 3.7 6.9a3.7 3.7 0 1 1-7.4 0c0-1.7 1.3-3.7 3.7-6.9Z" fill="#08090a" />
    </svg>
  );
}

// ===========================================================================
// Overview: Linear "project page" layout
// ===========================================================================

function Overview({
  report,
  byToken,
  onLeak,
  onSelect,
  onView,
}: {
  report: Report;
  byToken: Map<string, Position>;
  onLeak: (l: Leak) => void;
  onSelect: (t: string) => void;
  onView: (v: View) => void;
}) {
  const s = report.summary;
  const totalLeak = report.leaks.reduce((a, l) => a + l.costUsd, 0);

  return (
    <div className="mx-auto max-w-[860px] px-6 pt-10 pb-28">
      <div className="grid size-11 place-items-center rounded-lg bg-accent/15 text-accent-hi">
        <I.drop size={22} />
      </div>
      <h1 className="mt-5 text-[28px] font-[600] tracking-[-0.025em]">Trading review</h1>
      <p className="mt-1.5 text-[15px] text-fg-2">
        {totalLeak > 0 ? (
          <>
            Your habits cost you <span className="text-bad">{usd(totalLeak)}</span> in the last {report.periodDays} days.
          </>
        ) : (
          <>No major leaks in the last {report.periodDays} days.</>
        )}
      </p>

      {/* Properties row */}
      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-fg-2">
        <Prop icon={<I.target className="text-fg-3" size={15} />}>{pct(s.winRate)} win rate</Prop>
        <Prop icon={<I.chart className={s.realizedPnl >= 0 ? "text-good" : "text-bad"} size={15} />}>
          <span className={s.realizedPnl >= 0 ? "text-good" : "text-bad"}>{signed(s.realizedPnl)}</span> realized
        </Prop>
        <Prop icon={<StatusGlyph kind="open" />}>{s.openCount} open · {signed(s.unrealizedPnl)}</Prop>
        <Prop icon={<I.layers className="text-fg-3" size={15} />}>{s.tokensTraded} tokens</Prop>
        <Prop icon={<I.clock className="text-fg-3" size={15} />}>
          median hold {s.medianHoldMinutes != null ? duration(s.medianHoldMinutes) : "–"}
        </Prop>
      </div>

      {/* Leaks */}
      <Section title="Leaks" action={report.leaks.length > 0 ? { label: "View all", onClick: () => onView("leaks") } : undefined}>
        {report.leaks.length === 0 ? (
          <Empty>No habit cost you money with enough trades behind it.</Empty>
        ) : (
          <div className="overflow-hidden rounded-lg border border-line">
            {report.leaks.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => onLeak(l)}
                className="flex w-full items-center gap-3 border-b border-line px-4 py-3 text-left transition-colors last:border-b-0 hover:bg-hover/50"
              >
                <I.drop className="shrink-0 text-bad" />
                <div className="min-w-0 flex-1">
                  <div className="text-[13.5px] font-[550] text-fg">{l.title}</div>
                  <div className="truncate text-[12.5px] text-fg-3">{l.headline}</div>
                </div>
                <div className="hidden -space-x-1 sm:flex">
                  {l.evidence.slice(0, 4).map((t) => {
                    const p = byToken.get(t);
                    return p ? (
                      <span key={t} className="rounded-full ring-2 ring-panel">
                        <TokenIcon p={p} size={18} />
                      </span>
                    ) : null;
                  })}
                </div>
                <span className="w-20 text-right text-[13.5px] font-[550] text-bad tabular-nums">-{usd(l.costUsd)}</span>
              </button>
            ))}
          </div>
        )}
      </Section>

      {/* Performance */}
      <Section title="Performance">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_240px]">
          <div className="overflow-hidden rounded-lg border border-line bg-canvas/40">
            <div className="h-[190px]">
              <EquityCurve positions={report.positions} />
            </div>
          </div>
          <div className="rounded-lg border border-line bg-canvas/40">
            <div className="h-[190px]">
              <PnlCalendar positions={report.positions} days={report.periodDays} now={report.generatedAt} />
            </div>
          </div>
        </div>
      </Section>

      {/* Edge */}
      <Section title="Your edge">
        {report.edges.length === 0 ? (
          <Empty>No profitable pattern with at least 3 trades yet.</Empty>
        ) : (
          <div className="grid gap-3 sm:grid-cols-3">
            {report.edges.map((e) => (
              <div key={e.title} className="rounded-lg border border-line p-4">
                <div className="flex items-center gap-1.5 text-[12px] text-good">
                  <StatusGlyph kind="won" />
                  Working
                </div>
                <div className="mt-2.5 text-[13.5px] font-[550] text-fg">{e.title}</div>
                <div className="mt-3 text-[20px] font-[600] tracking-[-0.02em] text-good tabular-nums">+{usd(e.pnl)}</div>
                <div className="text-[12px] text-fg-3">
                  {e.count} trades · {pct(e.winRate)} win rate
                </div>
              </div>
            ))}
          </div>
        )}
      </Section>

      {/* Highlights */}
      <Section title="Highlights">
        <div className="overflow-hidden rounded-lg border border-line">
          {(
            [
              ["Best trade", report.wrapped.bestTrade, (p: Position) => signed(p.realizedPnl), "text-good"],
              ["Worst trade", report.wrapped.worstTrade, (p: Position) => signed(p.realizedPnl), "text-bad"],
              ["Biggest fumble", report.wrapped.biggestFumble, (p: Position) => `${usd(p.leftOnTable)} left on the table`, "text-warn"],
            ] as const
          ).map(([label, p, val, cls]) =>
            p ? (
              <button
                key={label}
                type="button"
                onClick={() => onSelect(p.token)}
                className="flex w-full items-center gap-3 border-b border-line px-4 py-2.5 text-left last:border-b-0 hover:bg-hover/50"
              >
                <span className="w-28 text-[12.5px] text-fg-3">{label}</span>
                <TokenIcon p={p} size={18} />
                <span className="text-[13px] font-[550]">{p.symbol}</span>
                <span className={`ml-auto text-[13px] tabular-nums ${cls}`}>{val(p)}</span>
              </button>
            ) : null,
          )}
        </div>
      </Section>
    </div>
  );
}

function Prop({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-2">
      {icon}
      <span>{children}</span>
    </span>
  );
}

function Section({ title, action, children }: { title: string; action?: { label: string; onClick: () => void }; children: React.ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <section className="mt-10">
      <div className="mb-3 flex items-center">
        <button type="button" onClick={() => setOpen((o) => !o)} className="flex items-center gap-1.5 text-[13.5px] font-[550] text-fg-2 hover:text-fg">
          {title}
          <I.chevron size={11} className={`text-fg-3 transition-transform ${open ? "" : "-rotate-90"}`} />
        </button>
        {action && (
          <button type="button" onClick={action.onClick} className="ml-auto text-[12.5px] text-fg-3 hover:text-fg-2">
            {action.label}
          </button>
        )}
      </div>
      {open && children}
    </section>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <div className="rounded-lg border border-dashed border-line px-4 py-6 text-center text-[13px] text-fg-3">{children}</div>;
}

// ===========================================================================
// Leaks view
// ===========================================================================

function LeaksView({
  report,
  byToken,
  onSelect,
  onTrades,
}: {
  report: Report;
  byToken: Map<string, Position>;
  onSelect: (t: string) => void;
  onTrades: (f: TradeFilter) => void;
}) {
  if (report.leaks.length === 0) {
    return (
      <div className="mx-auto max-w-[860px] px-6 pt-10">
        <Empty>No habit cost you money with enough trades behind it.</Empty>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-[860px] space-y-3 px-6 pt-8 pb-28">
      {report.leaks.map((l, i) => (
        <article key={l.id} className="overflow-hidden rounded-lg border border-line">
          <div className="flex items-start gap-3.5 p-5">
            <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-md bg-bad/12 text-[12px] font-[600] text-bad">{i + 1}</span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <h3 className="text-[15px] font-[600] tracking-[-0.01em]">{l.title}</h3>
                <span className="text-[16px] font-[600] text-bad tabular-nums">-{usd(l.costUsd)}</span>
              </div>
              <p className="mt-1 text-[13.5px] text-fg-2">{l.headline}</p>
              <p className="mt-2 text-[13px] leading-relaxed text-fg-3">{l.detail}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {l.stat.map((s) => (
                  <span key={s.label} className="pill h-[26px] cursor-default">
                    <span className="text-fg-3">{s.label}</span>
                    <span className="text-fg tabular-nums">{s.value}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 border-t border-line bg-canvas/30 px-5 py-2.5">
            <span className="mr-1 text-[12px] text-fg-4">Trades behind this</span>
            {l.evidence.map((t) => {
              const p = byToken.get(t);
              return p ? (
                <button key={t} type="button" onClick={() => onSelect(t)} className="pill h-6 px-2 text-[12px]">
                  <TokenIcon p={p} size={14} />
                  {p.symbol}
                </button>
              ) : null;
            })}
            <button type="button" onClick={() => onTrades({ kind: "leak", leak: l })} className="ml-auto flex items-center gap-1 text-[12px] text-fg-3 hover:text-fg-2">
              Open as list <I.arrow size={12} />
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}

// ===========================================================================
// Trades view: Linear issue list, grouped by status
// ===========================================================================

type Sort = "newest" | "pnl" | "size";

function TradesView({
  positions,
  filter,
  onFilter,
  selected,
  onSelect,
  now,
}: {
  positions: Position[];
  filter: TradeFilter;
  onFilter: (f: TradeFilter) => void;
  selected: string | null;
  onSelect: (t: string) => void;
  now: number;
}) {
  const [sort, setSort] = useState<Sort>("newest");
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  const rows = useMemo(() => {
    let r = positions;
    if (filter.kind === "leak") {
      const set = new Set(filter.leak.evidence);
      r = r.filter((p) => set.has(p.token));
    } else if (filter.view === "winners") r = r.filter((p) => p.status === "closed" && p.realizedPnl > 0);
    else if (filter.view === "losers") r = r.filter((p) => p.status === "closed" && p.realizedPnl <= 0);
    else if (filter.view === "open") r = r.filter((p) => p.status === "open");
    else if (filter.view === "fumbles") r = r.filter((p) => p.leftOnTable > 0);
    const key = { newest: (p: Position) => p.firstBuyAt, pnl: pnlOf, size: (p: Position) => p.buyUsd }[sort];
    return [...r].sort((a, b) => key(b) - key(a));
  }, [positions, filter, sort]);

  const groups = [
    { id: "open", label: "Open", glyph: <StatusGlyph kind="open" />, rows: rows.filter((p) => p.status === "open") },
    { id: "won", label: "Won", glyph: <StatusGlyph kind="won" />, rows: rows.filter((p) => p.status === "closed" && p.realizedPnl > 0) },
    { id: "lost", label: "Lost", glyph: <StatusGlyph kind="lost" />, rows: rows.filter((p) => p.status === "closed" && p.realizedPnl <= 0) },
  ].filter((g) => g.rows.length > 0);

  // j/k and arrows move the selection.
  useEffect(() => {
    const flat = groups.flatMap((g) => (collapsed[g.id] ? [] : g.rows));
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      const down = e.key === "ArrowDown" || e.key === "j";
      const up = e.key === "ArrowUp" || e.key === "k";
      if (!down && !up) return;
      e.preventDefault();
      const i = flat.findIndex((p) => p.token === selected);
      const next = flat[Math.max(0, Math.min(flat.length - 1, i + (down ? 1 : -1)))];
      if (next) onSelect(next.token);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const filterChips: Array<{ id: TradeView; label: string }> = [
    { id: "all", label: "All trades" },
    { id: "winners", label: "Winners" },
    { id: "losers", label: "Losers" },
    { id: "open", label: "Open" },
    { id: "fumbles", label: "Fumbles" },
  ];

  return (
    <div className="pb-40">
      <div className="sticky top-0 z-10 flex h-11 items-center gap-1.5 border-y border-line bg-panel/95 px-3 backdrop-blur">
        {filterChips.map((c) => (
          <button
            key={c.id}
            type="button"
            data-active={filter.kind === "view" && filter.view === c.id}
            onClick={() => onFilter({ kind: "view", view: c.id })}
            className="pill h-[26px] text-[12px]"
          >
            {c.label}
          </button>
        ))}
        {filter.kind === "leak" && (
          <button type="button" onClick={() => onFilter({ kind: "view", view: "all" })} className="pill h-[26px] border-bad/30! bg-bad/10! text-[12px] text-bad!">
            <I.drop size={12} />
            {filter.leak.title}
            <I.close size={11} />
          </button>
        )}
        <div className="ml-auto flex items-center gap-2 text-[12px] text-fg-3">
          <span className="tabular-nums">{rows.length} trades</span>
          <select
            value={sort}
            onChange={(e) => {
              const v = e.target.value;
              if (v === "newest" || v === "pnl" || v === "size") setSort(v);
            }}
            className="pill h-[26px] cursor-pointer appearance-none pr-3 text-[12px] focus:outline-none"
            aria-label="Sort"
          >
            <option value="newest">Sort: Newest</option>
            <option value="pnl">Sort: PnL</option>
            <option value="size">Sort: Size</option>
          </select>
        </div>
      </div>

      {groups.length === 0 && <div className="py-16 text-center text-[13px] text-fg-3">No trades match.</div>}

      {groups.map((g) => (
        <div key={g.id}>
          <button
            type="button"
            onClick={() => setCollapsed((c) => ({ ...c, [g.id]: !c[g.id] }))}
            className="flex h-9 w-full items-center gap-2 bg-[#141517] px-4 text-left"
          >
            <I.chevron size={10} className={`text-fg-4 transition-transform ${collapsed[g.id] ? "-rotate-90" : ""}`} />
            {g.glyph}
            <span className="text-[13px] font-[550] text-fg">{g.label}</span>
            <span className="text-[12.5px] text-fg-4 tabular-nums">{g.rows.length}</span>
            <span className={`ml-auto text-[12px] tabular-nums ${g.rows.reduce((a, p) => a + pnlOf(p), 0) >= 0 ? "text-good" : "text-bad"}`}>
              {signed(g.rows.reduce((a, p) => a + pnlOf(p), 0))}
            </span>
          </button>
          {!collapsed[g.id] &&
            g.rows.slice(0, 300).map((p) => <TradeRow key={p.token} p={p} active={p.token === selected} onClick={() => onSelect(p.token)} now={now} />)}
        </div>
      ))}
    </div>
  );
}

function TradeRow({ p, active, onClick, now }: { p: Position; active: boolean; onClick: () => void; now: number }) {
  const pnl = pnlOf(p);
  const kind = p.status === "open" ? "open" : p.realizedPnl > 0 ? "won" : "lost";
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex h-10 w-full items-center gap-3 border-b border-line/70 px-4 text-left transition-colors ${active ? "bg-hover" : "hover:bg-hover/50"}`}
    >
      <span className="w-[52px] shrink-0 font-mono text-[11.5px] text-fg-4">{p.token.slice(0, 4).toUpperCase()}</span>
      <StatusGlyph kind={kind} />
      <TokenIcon p={p} size={16} />
      <span className="truncate text-[13px] font-[500] text-fg">{p.symbol}</span>
      <span className="hidden truncate text-[13px] text-fg-3 md:block">{p.name}</span>
      <div className="ml-auto flex shrink-0 items-center gap-2">
        {p.pumpBeforeBuy != null && p.pumpBeforeBuy >= 0.5 && <Chip tone="bad">Chased +{pct(p.pumpBeforeBuy)}</Chip>}
        {p.afterLoss && <Chip tone="bad">After a loss</Chip>}
        {p.leftOnTable > 0 && <Chip tone="warn">Left {usd(p.leftOnTable)}</Chip>}
        {p.exitMultiple != null && <Chip>{fmtX(p.exitMultiple)}</Chip>}
        {p.holdMinutes != null && (
          <Chip>
            <I.clock size={11} />
            {duration(p.holdMinutes)}
          </Chip>
        )}
        <span className="hidden w-[70px] text-right text-[12px] text-fg-3 tabular-nums sm:block">{usd(p.buyUsd)}</span>
        <span className={`w-[78px] text-right text-[13px] font-[550] tabular-nums ${pnl >= 0 ? "text-good" : "text-bad"}`}>{signed(pnl)}</span>
        <span className="w-[42px] text-right text-[12px] text-fg-4 tabular-nums">{ago(p.firstBuyAt, now)}</span>
      </div>
    </button>
  );
}

function Chip({ children, tone }: { children: React.ReactNode; tone?: "bad" | "warn" }) {
  const cls = tone === "bad" ? "border-bad/25 text-bad" : tone === "warn" ? "border-warn/25 text-warn" : "border-line-strong text-fg-3";
  return <span className={`hidden h-[22px] items-center gap-1 rounded-full border px-2 text-[11.5px] tabular-nums lg:inline-flex ${cls}`}>{children}</span>;
}

function ago(t: number, now: number): string {
  const m = (now - t) / 60_000;
  if (m < 60) return `${Math.max(1, Math.round(m))}m`;
  if (m < 1440) return `${Math.round(m / 60)}h`;
  return `${Math.round(m / 1440)}d`;
}

// ===========================================================================
// Patterns view
// ===========================================================================

function PatternsView({ report }: { report: Report }) {
  const groups: Array<{ title: string; icon: React.ReactNode; rows: Bucket[] }> = [
    { title: "Token age when you bought", icon: <I.clock className="text-fg-3" />, rows: report.buckets.tokenAge },
    { title: "Time of day you bought", icon: <I.calendar className="text-fg-3" />, rows: report.buckets.timeOfDay },
    { title: "How long you held", icon: <I.target className="text-fg-3" />, rows: report.buckets.holdTime },
  ];
  return (
    <div className="mx-auto max-w-[860px] px-6 pt-8 pb-28">
      {groups.map((g) => {
        const max = Math.max(1, ...g.rows.map((b) => Math.abs(b.pnl)));
        return (
          <Section key={g.title} title={g.title}>
            <div className="overflow-hidden rounded-lg border border-line">
              {g.rows.map((b) => {
                const good = b.pnl >= 0;
                const w = (Math.abs(b.pnl) / max) * 100;
                return (
                  <div key={b.label} className="flex items-center gap-4 border-b border-line px-4 py-3 last:border-b-0">
                    <span className="w-32 shrink-0 text-[13px] text-fg-2">{b.label}</span>
                    <div className="relative h-1.5 flex-1 rounded-full bg-hover">
                      {b.count > 0 && <div className={`absolute inset-y-0 left-0 rounded-full ${good ? "bg-good" : "bg-bad"}`} style={{ width: `${w}%` }} />}
                    </div>
                    <span className="w-28 shrink-0 text-right text-[12px] text-fg-3 tabular-nums">
                      {b.count} trades{b.count > 0 && ` · ${pct(b.winRate)}`}
                    </span>
                    <span className={`w-20 shrink-0 text-right text-[13px] font-[550] tabular-nums ${b.count === 0 ? "text-fg-4" : good ? "text-good" : "text-bad"}`}>
                      {b.count === 0 ? "–" : signed(b.pnl)}
                    </span>
                  </div>
                );
              })}
            </div>
          </Section>
        );
      })}
    </div>
  );
}

// ===========================================================================
// Floating trade panel (Linear composer style)
// ===========================================================================

const CandlesSchema = z.object({
  interval: z.enum(["5m", "1h"]),
  candles: z.array(z.object({ t: z.number(), o: z.number(), h: z.number(), l: z.number(), c: z.number() })),
});
type Candles = z.infer<typeof CandlesSchema>;

/** Fetches real OHLC candles around the trade: 3h before entry to 24h after exit. */
function useCandles(p: Position): Candles | "loading" {
  const [state, setState] = useState<{ key: string; data: Candles } | null>(null);
  const key = `${p.token}-${p.firstBuyAt}`;
  useEffect(() => {
    const ctrl = new AbortController();
    const from = p.firstBuyAt - 3 * 3_600_000;
    const to = Math.round((p.lastSellAt ?? Date.now()) + 24 * 3_600_000);
    fetch(`/api/candles?token=${p.token}&from=${from}&to=${to}`, { signal: ctrl.signal })
      .then((r) => r.json())
      .then((j: unknown) => {
        const parsed = CandlesSchema.safeParse(j);
        setState({ key, data: parsed.success ? parsed.data : { interval: "1h", candles: [] } });
      })
      .catch(() => {
        if (!ctrl.signal.aborted) setState({ key, data: { interval: "1h", candles: [] } });
      });
    return () => ctrl.abort();
  }, [key, p.token, p.firstBuyAt, p.lastSellAt]);
  return state?.key === key ? state.data : "loading";
}

function TradePanel({ p, onClose }: { p: Position; onClose: () => void }) {
  const [tab, setTab] = useState<"replay" | "details">("replay");
  const [big, setBig] = useState(false);
  const chart = useCandles(p);
  const pnl = pnlOf(p);
  const roi = p.buyUsd > 0 ? pnl / p.buyUsd : 0;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const facts: Array<[string, string]> = [
    ["Size", usd(p.buyUsd)],
    ["Sold for", p.sellUsd > 0 ? usd(p.sellUsd) : "–"],
    ["Avg entry", price(p.avgBuy)],
    ["Avg exit", p.avgSell != null ? price(p.avgSell) : "–"],
    ["Exit multiple", fmtX(p.exitMultiple)],
    ["Held", p.holdMinutes != null ? duration(p.holdMinutes) : p.status === "open" ? "Still open" : "–"],
    ["Token age at buy", p.tokenAgeMinutesAtBuy != null ? duration(p.tokenAgeMinutesAtBuy) : "–"],
    ["1h before buy", p.pumpBeforeBuy != null ? `${p.pumpBeforeBuy >= 0 ? "+" : ""}${pct(p.pumpBeforeBuy)}` : "–"],
    ["24h after exit", p.priceAfter24h != null ? price(p.priceAfter24h) : "–"],
    ["48h peak after exit", p.peakAfter48h != null ? price(p.peakAfter48h) : "–"],
    ["Buys / sells", `${p.buys} / ${p.sells}`],
    ["Opened", `${new Date(p.firstBuyAt).toLocaleString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC" })} UTC`],
  ];

  const notes: Array<{ tone: "bad" | "warn" | "good"; text: string }> = [];
  if (p.leftOnTable > 0) notes.push({ tone: "warn", text: `Sold early. Holding 24h longer was worth ${usd(p.leftOnTable)} more.` });
  if (p.pumpBeforeBuy != null && p.pumpBeforeBuy >= 0.5) notes.push({ tone: "bad", text: `Chased. Price was already up ${pct(p.pumpBeforeBuy)} in the hour before you bought.` });
  if (p.afterLoss) notes.push({ tone: "bad", text: "Revenge trade. Opened within 15 minutes of closing a loss." });
  if (p.status === "open" && p.unrealizedPnl != null && p.unrealizedPnl < 0) notes.push({ tone: "bad", text: `Bag. Still held and down ${usd(-p.unrealizedPnl)} from cost.` });
  if (p.status === "closed" && p.realizedPnl > 0 && p.leftOnTable === 0 && p.priceAfter24h != null) notes.push({ tone: "good", text: "Clean exit. The price was lower a day after you sold." });

  return (
    <div
      className={`absolute right-4 bottom-4 z-40 flex flex-col overflow-hidden rounded-2xl border border-line-strong bg-[#141517] shadow-[0_20px_70px_rgba(0,0,0,0.65)] ${
        big ? "top-4 left-4" : "w-[min(560px,calc(100%-2rem))]"
      }`}
    >
      {/* Tabs row */}
      <div className="flex h-12 shrink-0 items-center gap-1 px-2.5">
        <button type="button" data-active={tab === "replay"} onClick={() => setTab("replay")} className="pill border-transparent bg-transparent">
          <I.chart size={14} /> Replay
        </button>
        <button type="button" data-active={tab === "details"} onClick={() => setTab("details")} className="pill border-transparent bg-transparent">
          <I.list size={14} /> Details
        </button>
        <span className="mx-1.5 h-4 w-px bg-line-strong" />
        <span className="flex items-center gap-1.5 text-[12.5px] text-fg-3">
          <TokenIcon p={p} size={14} />
          {p.symbol}
        </span>
        <div className="ml-auto flex items-center">
          <a href={`https://www.geckoterminal.com/solana/tokens/${p.token}`} target="_blank" rel="noreferrer" className="ghost-icon" aria-label="Open on GeckoTerminal">
            <I.external size={14} />
          </a>
          <button type="button" onClick={() => setBig((b) => !b)} className="ghost-icon" aria-label="Expand">
            <I.expand size={14} />
          </button>
          <button type="button" onClick={onClose} className="ghost-icon" aria-label="Close">
            <I.close size={14} />
          </button>
        </div>
      </div>

      {/* Body (inner card) */}
      <div className={`mx-2 flex min-h-0 flex-col overflow-hidden rounded-xl border border-line bg-[#0f1012] ${big ? "flex-1" : ""}`}>
        <div className="flex items-start gap-3 px-4 pt-3.5">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-6 items-center gap-1.5 rounded-md bg-hover px-2 text-[13px] font-[550] text-fg">
                <StatusGlyph kind={p.status === "open" ? "open" : p.realizedPnl > 0 ? "won" : "lost"} />
                {p.symbol}
              </span>
              <span className="truncate text-[13px] text-fg-3">{p.name}</span>
            </div>
          </div>
          <div className="text-right">
            <div className={`text-[17px] font-[600] tabular-nums ${pnl >= 0 ? "text-good" : "text-bad"}`}>{signed(pnl)}</div>
            <div className="text-[11.5px] text-fg-4 tabular-nums">
              {roi >= 0 ? "+" : ""}
              {pct(roi)}
              {p.status === "open" ? " unrealized" : " realized"}
            </div>
          </div>
        </div>

        <div className={`scroll min-h-0 px-4 pt-3 pb-4 ${big ? "flex-1" : "max-h-[46vh]"}`}>
          {tab === "replay" ? (
            <>
              <div className={`overflow-hidden rounded-lg border border-line bg-canvas ${big ? "aspect-[2.4/1]" : "aspect-[2/1]"}`}>
                {chart === "loading" ? (
                  <div className="skeleton h-full w-full rounded-none" />
                ) : chart.candles.length > 1 ? (
                  <CandleChart candles={chart.candles} buyAt={p.firstBuyAt} sellAt={p.lastSellAt} avgBuy={p.avgBuy} avgSell={p.avgSell} />
                ) : (
                  <div className="grid h-full place-items-center text-[12px] text-fg-4">No chart data for this token.</div>
                )}
              </div>
              {notes.length > 0 && (
                <ul className="mt-3 space-y-1.5">
                  {notes.map((n) => (
                    <li key={n.text} className="flex items-start gap-2 text-[12.5px] text-fg-2">
                      <span className={`mt-[6px] size-1.5 shrink-0 rounded-full ${n.tone === "bad" ? "bg-bad" : n.tone === "warn" ? "bg-warn" : "bg-good"}`} />
                      {n.text}
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <dl className="grid grid-cols-2 gap-x-6">
              {facts.map(([k, v]) => (
                <div key={k} className="flex items-center justify-between border-b border-line py-2 text-[12.5px]">
                  <dt className="text-fg-3">{k}</dt>
                  <dd className="text-fg tabular-nums">{v}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>

      {/* Footer chips */}
      <div className="flex h-12 shrink-0 items-center gap-1 px-2.5">
        <span className="pill border-transparent bg-transparent text-fg-3">
          <I.wallet size={14} /> {short(p.token)}
        </span>
        <span className="pill border-transparent bg-transparent text-fg-3">
          <I.bolt size={14} /> {p.status === "open" ? "Open" : "Closed"}
          <I.chevron className="text-fg-4" />
        </span>
        <span className="pill border-transparent bg-transparent text-fg-3">
          <I.clock size={14} /> {p.holdMinutes != null ? duration(p.holdMinutes) : "–"}
        </span>
        <button type="button" onClick={() => navigator.clipboard.writeText(p.token)} className="icon-btn ml-auto" aria-label="Copy token address">
          <I.copy size={13} />
        </button>
      </div>
    </div>
  );
}

function price(n: number): string {
  if (n >= 1) return `$${n.toFixed(2)}`;
  if (n <= 0) return "$0";
  const digits = Math.max(2, -Math.floor(Math.log10(n)) + 2);
  return `$${n.toFixed(Math.min(digits, 12))}`;
}

// ===========================================================================
// Wrapped modal
// ===========================================================================

function WrappedModal({ report, onClose }: { report: Report; onClose: () => void }) {
  const s = report.summary;
  const { bestTrade, worstTrade, biggestFumble, favoriteHour } = report.wrapped;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const shareText = [
    `My last ${report.periodDays} days trading on Solana:`,
    `${signed(s.realizedPnl)} realized · ${pct(s.winRate)} win rate`,
    biggestFumble ? `Biggest fumble: $${biggestFumble.symbol}, left ${usd(biggestFumble.leftOnTable)} on the table` : null,
    "Found my leaks with Leaks",
  ]
    .filter(Boolean)
    .join("\n");

  const tiles = [
    { label: "Best trade", p: bestTrade, v: (p: Position) => signed(p.realizedPnl), cls: "text-good" },
    { label: "Worst trade", p: worstTrade, v: (p: Position) => signed(p.realizedPnl), cls: "text-bad" },
    { label: "Biggest fumble", p: biggestFumble, v: (p: Position) => `${usd(p.leftOnTable)} left`, cls: "text-warn" },
  ];

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" onMouseDown={onClose}>
      <div className="w-full max-w-[540px]" onMouseDown={(e) => e.stopPropagation()}>
        <div
          className="rounded-2xl border border-line-strong p-7"
          style={{ background: "radial-gradient(100% 80% at 0% 0%, rgb(94 106 210 / 0.32), transparent 60%), #111214" }}
        >
          <div className="flex items-center justify-between text-[12.5px]">
            <span className="flex items-center gap-2 font-[550] text-fg-2">
              <Mark size={18} /> Trading Wrapped
            </span>
            <span className="font-mono text-[12px] text-fg-3">{short(report.wallet)}</span>
          </div>
          <div className="mt-9 text-[13px] text-fg-3">Last {report.periodDays} days</div>
          <div className={`mt-1 text-[48px] leading-none font-[650] tracking-[-0.04em] tabular-nums ${s.realizedPnl >= 0 ? "text-good" : "text-bad"}`}>
            {signed(s.realizedPnl)}
          </div>
          <div className="mt-2.5 text-[13px] text-fg-2">
            {s.tokensTraded} tokens · {pct(s.winRate)} win rate · {usd(s.leftOnTable)} left on the table
          </div>
          <div className="mt-7 grid grid-cols-3 gap-2">
            {tiles.map((t) => (
              <div key={t.label} className="rounded-xl border border-line bg-black/25 p-3">
                <div className="text-[11.5px] text-fg-4">{t.label}</div>
                {t.p ? (
                  <>
                    <div className="mt-1.5 flex items-center gap-1.5 text-[13px] font-[550]">
                      <TokenIcon p={t.p} size={15} />
                      <span className="truncate">${t.p.symbol}</span>
                    </div>
                    <div className={`text-[12.5px] tabular-nums ${t.cls}`}>{t.v(t.p)}</div>
                  </>
                ) : (
                  <div className="mt-1.5 text-[13px] text-fg-4">–</div>
                )}
              </div>
            ))}
          </div>
          {favoriteHour && <div className="mt-4 text-[12.5px] text-fg-3">Best hours: {favoriteHour}</div>}
        </div>
        <div className="mt-3 flex gap-2">
          <a
            href={`https://x.com/intent/post?text=${encodeURIComponent(shareText)}`}
            target="_blank"
            rel="noreferrer"
            className="flex h-9 flex-1 items-center justify-center rounded-full bg-[#e6e6e6] text-[13px] font-[550] text-black hover:bg-white"
          >
            Post on X
          </a>
          <button type="button" onClick={onClose} className="pill h-9 px-4">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
