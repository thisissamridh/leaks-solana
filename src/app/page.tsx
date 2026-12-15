import Image from "next/image";
import Link from "next/link";
import { Mark } from "@/components/app/app-view";
import { I } from "@/components/app/icons";
import { EXAMPLES } from "@/lib/examples";
import { PaletteButton } from "@/components/app/palette-button";

export default function Home() {
  return (
    <div className="min-h-dvh bg-canvas">
      {/* Nav */}
      <header className="sticky top-0 z-20 border-b border-line bg-canvas/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1140px] items-center px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <Mark size={22} />
            <span className="text-[17px] font-[600] tracking-[-0.02em]">Leaks</span>
          </Link>
          <nav className="ml-auto hidden items-center gap-7 text-[14px] text-fg-3 md:flex">
            <a href="#how" className="hover:text-fg">How it works</a>
            <a href="#leaks" className="hover:text-fg">Leaks</a>
            <Link href="/leaderboard" className="hover:text-fg">Leaderboard</Link>
            <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer" className="hover:text-fg">CoinGecko</a>
          </nav>
          <span className="mx-6 hidden h-5 w-px bg-line-strong md:block" />
          <PaletteButton className="hidden text-[14px] text-fg-3 hover:text-fg sm:block">Search</PaletteButton>
          <a
            href="https://github.com/thisissamridh/leaks-solana"
            target="_blank"
            rel="noreferrer"
            aria-label="Leaks on GitHub"
            className="ml-5 flex items-center gap-1.5 text-[14px] text-fg-3 transition-colors hover:text-fg"
          >
            <I.github size={17} />
            <span className="hidden lg:inline">GitHub</span>
          </a>
          <PaletteButton className="ml-5 h-9 rounded-full bg-[#e6e6e6] px-4 text-[14px] font-[550] text-black transition-colors hover:bg-white">
            Analyze wallet
          </PaletteButton>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-[1140px] px-6 pt-28">
        <h1 className="max-w-[760px] text-[44px] leading-[1.06] font-[600] tracking-[-0.035em] text-balance sm:text-[60px]">
          Find where your trading loses money
        </h1>
        <p className="mt-5 max-w-[520px] text-[17px] leading-relaxed text-fg-3">
          Paste a Solana wallet. Leaks replays every swap and puts a dollar figure on the habits costing you.
        </p>
        <div className="mt-9 flex flex-wrap items-center gap-3">
          <PaletteButton className="h-11 rounded-full bg-[#e6e6e6] px-5 text-[15px] font-[550] text-black transition-colors hover:bg-white">
            Analyze a wallet
          </PaletteButton>
          <Link
            href={`/w/${EXAMPLES[0].wallet}`}
            className="flex h-11 items-center rounded-full border border-line-strong bg-pill px-5 text-[15px] font-[500] text-fg transition-colors hover:bg-hover"
          >
            See an example
          </Link>
          <Link
            href={`/w/${EXAMPLES[1].wallet}`}
            className="ml-auto hidden h-10 items-center gap-2.5 rounded-full border border-line-strong pr-4 pl-1.5 text-[14px] text-fg-3 transition-colors hover:text-fg md:flex"
          >
            <span className="rounded-full bg-hover px-2.5 py-1 text-[12.5px] font-[550] text-fg">New</span>
            Trading Wrapped
            <I.arrow />
          </Link>
        </div>
      </section>

      {/* Product frame */}
      <section className="mx-auto mt-20 max-w-[1240px] px-4">
        <div className="relative rounded-[22px] border border-line bg-gradient-to-b from-white/[0.04] to-transparent p-2">
          <div className="overflow-hidden rounded-[16px] border border-line">
            <Image src="/app-preview-v2.png" alt="Leaks report for a Solana wallet" width={2880} height={1800} priority className="block h-auto w-full" />
          </div>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-48 rounded-b-[22px] bg-gradient-to-t from-canvas to-transparent" />
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="mx-auto max-w-[1140px] px-6 pt-28">
        <h2 className="text-[30px] font-[600] tracking-[-0.025em]">Your wallet already knows</h2>
        <p className="mt-2 max-w-[560px] text-[15px] text-fg-3">
          Every trade you&apos;ve made is public onchain. Leaks reads it the way a poker tracker reads hands.
        </p>
        <div className="mt-10 grid gap-px overflow-hidden rounded-xl border border-line bg-line md:grid-cols-3">
          {[
            ["01", "Pull every swap", "Up to 90 days of trades from CoinGecko onchain data, rebuilt into positions token by token."],
            ["02", "Check before and after", "What the price did in the hour before each buy and the day after each sell."],
            ["03", "Price the habits", "Each pattern that cost you money, with the dollar amount and the trades behind it."],
          ].map(([n, t, d]) => (
            <div key={n} className="bg-panel p-6">
              <div className="font-mono text-[12px] text-fg-4">{n}</div>
              <div className="mt-6 text-[15px] font-[600]">{t}</div>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-fg-3">{d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Leaks list */}
      <section id="leaks" className="mx-auto max-w-[1140px] px-6 pt-24 pb-28">
        <h2 className="text-[30px] font-[600] tracking-[-0.025em]">Six leaks it looks for</h2>
        <div className="mt-8 overflow-hidden rounded-xl border border-line">
          {[
            ["You sell winners too early", "Winning exits that kept running. Priced at what holding 24h longer would have paid."],
            ["You chase pumps", "Buys made after the price already ran 50% in an hour, against your other buys."],
            ["You revenge trade", "New positions opened within 15 minutes of closing a loss."],
            ["You size up on losers", "Losing trades that were bigger than your winners."],
            ["You hold losers too long", "Losers held more than twice as long as winners."],
            ["You're carrying bags", "Open positions still underwater at today's price."],
          ].map(([t, d]) => (
            <div key={t} className="flex items-center gap-4 border-b border-line px-5 py-4 last:border-b-0">
              <I.drop className="shrink-0 text-bad" />
              <span className="w-64 shrink-0 text-[14px] font-[550]">{t}</span>
              <span className="text-[13.5px] text-fg-3">{d}</span>
            </div>
          ))}
        </div>
        <div className="mt-12 flex items-center justify-between border-t border-line pt-6 text-[12.5px] text-fg-4">
          <span className="flex items-center gap-2">
            <Mark size={16} /> Leaks
          </span>
          <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer" className="hover:text-fg-3">
            Data by CoinGecko
          </a>
        </div>
      </section>
    </div>
  );
}
