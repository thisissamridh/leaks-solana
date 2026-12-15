import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import type { Report } from "@/lib/analyze";
import { RATE_LIMITED, allowRequest } from "@/lib/ratelimit";
import { type ReportResult, getReport, parsePeriod } from "@/lib/report";
import { AppView } from "@/components/app/app-view";
import { PaletteButton } from "@/components/app/palette-button";

// Busy wallets need many API pages; give the render room.
export const maxDuration = 120;

const MAX_ROWS = 600;

export async function generateMetadata({ params }: PageProps<"/w/[address]">): Promise<Metadata> {
  const { address } = await params;
  return { title: `Leaks · ${address.slice(0, 4)}…${address.slice(-4)}` };
}

export default async function WalletPage({ params, searchParams }: PageProps<"/w/[address]">) {
  const { address } = await params;
  const period = parsePeriod((await searchParams).d);
  const allowed = await allowRequest("heavy", await headers());
  const result: ReportResult = allowed ? await getReport(address, period) : { ok: false, reason: "upstream", message: RATE_LIMITED };

  if (!result.ok) {
    return (
      <main className="grid min-h-dvh place-items-center p-6">
        <div className="w-full max-w-[420px] rounded-xl border border-line bg-panel p-6">
          <div className="text-[15px] font-[600]">Couldn&apos;t build a report</div>
          <p className="mt-1.5 text-[13.5px] text-fg-2">{result.message}</p>
          <p className="mt-3 truncate font-mono text-[12px] text-fg-4">{address}</p>
          <div className="mt-5 flex gap-2">
            <PaletteButton className="flex h-8 items-center rounded-full bg-[#e6e6e6] px-3.5 text-[13px] font-[550] text-black hover:bg-white">
              Try another wallet
            </PaletteButton>
            <Link href="/" className="pill h-8">
              Home
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return <AppView report={trim(result.report)} />;
}

/** Keep the client payload small: recent rows plus anything a leak or highlight points at. */
function trim(report: Report): Report {
  if (report.positions.length <= MAX_ROWS) return report;
  const keep = new Set<string>([
    ...report.leaks.flatMap((l) => l.evidence),
    ...[report.wrapped.bestTrade, report.wrapped.worstTrade, report.wrapped.biggestFumble].flatMap((p) => (p ? [p.token] : [])),
  ]);
  const positions = report.positions.filter((p, i) => i < MAX_ROWS || keep.has(p.token) || (p.realizedPnl !== 0 && p.priceAfter24h != null));
  return { ...report, positions };
}
