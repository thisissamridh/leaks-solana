"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import type { Leaderboard } from "@/lib/leaderboard";
import { usd } from "@/lib/format";
import { TokenIcon } from "../token-icon";
import { Mark } from "./app-view";
import { I } from "./icons";
import { useOpenPalette } from "./palette";

type Sort = "realized" | "roi" | "tokens";

export function LeaderboardView({ data }: { data: Leaderboard }) {
  const openPalette = useOpenPalette();
  const [hideBots, setHideBots] = useState(true);
  const [hideInsiders, setHideInsiders] = useState(true);
  const [sort, setSort] = useState<Sort>("realized");

  const rows = useMemo(() => {
    const r = data.rows.filter((x) => (!hideBots || !x.likelyBot) && (!hideInsiders || !x.insider));
    const key = { realized: (x: (typeof r)[number]) => x.realizedPnl, roi: (x: (typeof r)[number]) => x.realizedPnl / Math.max(1, x.invested), tokens: (x: (typeof r)[number]) => x.tokens * 1e9 + x.realizedPnl }[sort];
    return [...r].sort((a, b) => key(b) - key(a));
  }, [data.rows, hideBots, hideInsiders, sort]);

  return (
    <div className="flex h-dvh bg-canvas p-2 pl-0">
      {/* Icon rail */}
      <div className="hidden w-[52px] shrink-0 flex-col items-center gap-1 pt-2 md:flex">
        <Link href="/" className="mb-3 grid size-8 place-items-center" aria-label="Leaks home">
          <Mark />
        </Link>
        <Link href="/" className="grid size-9 place-items-center rounded-lg text-fg-3 hover:bg-hover/60 hover:text-fg-2" aria-label="Home">
          <I.home />
        </Link>
        <span className="grid size-9 place-items-center rounded-lg bg-hover text-fg" aria-label="Leaderboard">
          <I.bars />
        </span>
        <button type="button" onClick={openPalette} className="grid size-9 place-items-center rounded-lg text-fg-3 hover:bg-hover/60 hover:text-fg-2" aria-label="Search wallet">
          <I.search />
        </button>
      </div>

      <div className="relative ml-2 flex min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-line bg-panel md:ml-0">
        <div className="flex h-12 shrink-0 items-center gap-2 border-b border-line px-4">
          <I.bars className="text-accent-hi" />
          <span className="text-[13px] text-fg-2">Discover</span>
          <I.right className="text-fg-4" />
          <span className="text-[13px] text-fg">Leaderboard</span>
          <div className="ml-auto flex items-center gap-1">
            <button type="button" onClick={openPalette} className="ghost-icon" aria-label="Search">
              <I.search />
            </button>
          </div>
        </div>
        <div className="flex h-12 shrink-0 items-center gap-1.5 px-3">
          {(
            [
              ["realized", "Top PnL"],
              ["roi", "Best return"],
              ["tokens", "Most active"],
            ] as const
          ).map(([k, label]) => (
            <button key={k} type="button" data-active={sort === k} onClick={() => setSort(k)} className="pill">
              {label}
            </button>
          ))}
          <div className="ml-auto flex items-center gap-1.5">
            <button type="button" data-active={hideInsiders} onClick={() => setHideInsiders((h) => !h)} className="pill">
              {hideInsiders ? "Insiders hidden" : "Showing insiders"}
            </button>
            <button type="button" data-active={hideBots} onClick={() => setHideBots((h) => !h)} className="pill">
              {hideBots ? "Bots hidden" : "Showing bots"}
            </button>
          </div>
        </div>

        <div className="scroll min-h-0 flex-1">
          <div className="mx-auto max-w-[1080px] px-6 pt-6 pb-24">
            <h1 className="text-[24px] font-[600] tracking-[-0.025em]">Who&apos;s winning right now</h1>
            <p className="mt-1 text-[14px] text-fg-3">
              Wallets with the most realized profit across today&apos;s trending Solana tokens. Wallets that sold tokens they never bought are flagged as insiders. Open any wallet to see its leaks.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[12px] text-fg-4">Scanned</span>
              {data.scanned.map((t) => (
                <span key={t.token} className="pill h-6 cursor-default px-2 text-[11.5px]">
                  <TokenIcon p={t} size={13} />
                  {t.symbol}
                </span>
              ))}
            </div>

            <div className="mt-6 overflow-hidden rounded-xl border border-line">
              <div className="grid grid-cols-[36px_minmax(0,1.3fr)_minmax(0,1fr)_80px_90px_110px_92px] gap-3 border-b border-line bg-[#141517] px-4 py-2 text-[11.5px] text-fg-4">
                <span>#</span>
                <span>Wallet</span>
                <span>Tokens traded</span>
                <span className="text-right">Return</span>
                <span className="text-right">Invested</span>
                <span className="text-right">Realized PnL</span>
                <span />
              </div>
              {rows.slice(0, 60).map((r, i) => (
                <Link
                  key={r.wallet}
                  href={`/w/${r.wallet}`}
                  className="group grid grid-cols-[36px_minmax(0,1.3fr)_minmax(0,1fr)_80px_90px_110px_92px] items-center gap-3 border-b border-line/70 px-4 py-2.5 transition-colors last:border-b-0 hover:bg-hover/50"
                >
                  <span className="text-[12px] text-fg-4 tabular-nums">{i + 1}</span>
                  <span className="flex min-w-0 items-center gap-2">
                    <I.wallet className="shrink-0 text-fg-3" />
                    <span className="font-mono text-[12.5px] text-fg">
                      {r.wallet.slice(0, 4)}…{r.wallet.slice(-4)}
                    </span>
                    {r.label && <span className="truncate rounded-full border border-line-strong px-2 text-[11px] text-fg-3">{r.label}</span>}
                    {r.likelyBot && <span className="rounded-full border border-warn/30 px-2 text-[11px] text-warn">bot-like</span>}
                    {r.insider && <span className="rounded-full border border-bad/30 px-2 text-[11px] text-bad">insider</span>}
                  </span>
                  <span className="flex items-center gap-2">
                    <span className="flex -space-x-1">
                      {r.traded.slice(0, 5).map((t, j) => (
                        <span key={j} className="rounded-full ring-2 ring-panel">
                          <TokenIcon p={t} size={16} />
                        </span>
                      ))}
                    </span>
                    <span className="text-[12px] text-fg-3 tabular-nums">{r.tokens}</span>
                  </span>
                  <span className="text-right text-[12.5px] text-fg-2 tabular-nums">{r.invested >= 100 ? `${(1 + r.realizedPnl / r.invested).toFixed(1)}x` : "–"}</span>
                  <span className="text-right text-[12.5px] text-fg-3 tabular-nums">{usd(r.invested)}</span>
                  <span className="text-right text-[13px] font-[550] text-good tabular-nums">+{usd(r.realizedPnl)}</span>
                  <span className="flex items-center justify-end gap-1 text-[12px] text-fg-4 group-hover:text-fg-2">
                    Find leaks <I.arrow size={12} />
                  </span>
                </Link>
              ))}
              {rows.length === 0 && <div className="py-12 text-center text-[13px] text-fg-3">No profitable wallets found in this scan.</div>}
            </div>
            <p className="mt-3 text-[11.5px] text-fg-4">
              Based on each token&apos;s top 50 traders from CoinGecko onchain data. Updated every 15 minutes. Data by CoinGecko.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
