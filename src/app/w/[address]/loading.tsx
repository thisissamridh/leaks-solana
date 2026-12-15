const STEPS = [
  "Pulling every swap from CoinGecko onchain data",
  "Rebuilding positions token by token",
  "Checking each token before you bought and after you sold",
  "Pricing your leaks",
];

export default function Loading() {
  return (
    <div className="flex h-dvh bg-canvas p-2 pl-0">
      <div className="hidden w-[52px] shrink-0 flex-col items-center gap-2 pt-3 md:flex">
        <div className="skeleton size-7 rounded-full" />
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="skeleton size-8 rounded-lg" />
        ))}
      </div>
      <aside className="hidden w-[240px] shrink-0 space-y-2 pt-4 pr-3 pl-1 lg:block">
        {Array.from({ length: 9 }, (_, i) => (
          <div key={i} className="skeleton h-7" style={{ width: `${60 + ((i * 17) % 35)}%` }} />
        ))}
      </aside>
      <div className="relative ml-2 flex flex-1 flex-col overflow-hidden rounded-xl border border-line bg-panel md:ml-0">
        <div className="h-12 border-b border-line" />
        <div className="flex h-12 items-center gap-1.5 px-3">
          {[78, 64, 64, 78].map((w, i) => (
            <div key={i} className="skeleton h-7 rounded-full" style={{ width: w }} />
          ))}
        </div>
        <div className="grid flex-1 place-items-center">
          <div className="w-full max-w-[380px] px-6">
            <div className="text-[15px] font-[600]">Reading this wallet</div>
            <p className="mt-1 text-[13px] text-fg-3">Usually 15 to 40 seconds.</p>
            <ol className="mt-5 space-y-3">
              {STEPS.map((s, i) => (
                <li key={s} className="flex items-center gap-3 text-[13px] text-fg-2">
                  <span className="size-1.5 shrink-0 rounded-full bg-accent" style={{ animation: `pulse-dot 1.4s ease-in-out ${i * 0.35}s infinite` }} />
                  {s}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
