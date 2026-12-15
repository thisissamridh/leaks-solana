// Small 16px line icons in the Linear style.
type P = { className?: string; size?: number };

function base(size = 16) {
  return {
    width: size,
    height: size,
    viewBox: "0 0 16 16",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.35,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
}

export const I = {
  github: (p: P) => (
    <svg width={p.size ?? 16} height={p.size ?? 16} viewBox="0 0 16 16" fill="currentColor" aria-hidden className={p.className}>
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
    </svg>
  ),
  home: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <path d="M2.5 7 8 2.5 13.5 7v6a.5.5 0 0 1-.5.5h-3v-4H6v4H3a.5.5 0 0 1-.5-.5V7Z" />
    </svg>
  ),
  drop: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <path d="M8 2.2c2.3 3.1 3.6 5.1 3.6 6.7a3.6 3.6 0 1 1-7.2 0c0-1.6 1.3-3.6 3.6-6.7Z" />
    </svg>
  ),
  list: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <path d="M6 4h7.5M6 8h7.5M6 12h7.5" />
      <circle cx="3" cy="4" r=".6" fill="currentColor" />
      <circle cx="3" cy="8" r=".6" fill="currentColor" />
      <circle cx="3" cy="12" r=".6" fill="currentColor" />
    </svg>
  ),
  bars: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <path d="M3.5 13V9M8 13V3.5M12.5 13V6.5" />
    </svg>
  ),
  search: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <circle cx="7" cy="7" r="4.5" />
      <path d="m10.5 10.5 3 3" />
    </svg>
  ),
  plus: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <path d="M8 3.5v9M3.5 8h9" />
    </svg>
  ),
  dots: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <circle cx="3.5" cy="8" r=".8" fill="currentColor" />
      <circle cx="8" cy="8" r=".8" fill="currentColor" />
      <circle cx="12.5" cy="8" r=".8" fill="currentColor" />
    </svg>
  ),
  chevron: (p: P) => (
    <svg {...base(p.size ?? 12)} className={p.className}>
      <path d="m4.5 6 3.5 3.5L11.5 6" />
    </svg>
  ),
  right: (p: P) => (
    <svg {...base(p.size ?? 12)} className={p.className}>
      <path d="m6 4 4 4-4 4" />
    </svg>
  ),
  arrow: (p: P) => (
    <svg {...base(p.size ?? 14)} className={p.className}>
      <path d="M3.5 8h9M9 4.5 12.5 8 9 11.5" />
    </svg>
  ),
  link: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <path d="M6.8 9.2a2.5 2.5 0 0 0 3.5 0l2-2a2.5 2.5 0 0 0-3.5-3.5l-.6.6M9.2 6.8a2.5 2.5 0 0 0-3.5 0l-2 2a2.5 2.5 0 0 0 3.5 3.5l.6-.6" />
    </svg>
  ),
  star: (p: P) => (
    <svg {...base(p.size)} className={p.className} fill="currentColor" stroke="none">
      <path d="m8 1.8 1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6L8 1.8Z" />
    </svg>
  ),
  gift: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <rect x="2.5" y="6" width="11" height="7.5" rx="1" />
      <path d="M2.5 9h11M8 6v7.5M8 6S6.6 2.6 4.9 3.6C3.7 4.3 5 6 8 6Zm0 0s1.4-3.4 3.1-2.4C12.3 4.3 11 6 8 6Z" />
    </svg>
  ),
  calendar: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <rect x="2.5" y="3.5" width="11" height="10" rx="1.5" />
      <path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" />
    </svg>
  ),
  external: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <path d="M9.5 2.5h4v4M13.5 2.5 8 8M11.5 9.5v3a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-7a1 1 0 0 1 1-1h3" />
    </svg>
  ),
  expand: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <path d="M9.5 2.5h4v4M6.5 13.5h-4v-4M13.5 2.5 9 7M2.5 13.5 7 9" />
    </svg>
  ),
  close: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <path d="m4 4 8 8M12 4l-8 8" />
    </svg>
  ),
  copy: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
      <path d="M10.5 5.5v-2a1 1 0 0 0-1-1h-6a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2" />
    </svg>
  ),
  chart: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <path d="M2.5 12.5 6 8.5l2.5 2 5-6" />
    </svg>
  ),
  wallet: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <rect x="2" y="3.5" width="12" height="9.5" rx="1.8" />
      <path d="M11 8.2h.01M2 6h12" />
    </svg>
  ),
  bolt: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <path d="M8.8 1.8 3.5 9h4l-.8 5.2L12.5 7h-4l.3-5.2Z" />
    </svg>
  ),
  clock: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <circle cx="8" cy="8" r="5.5" />
      <path d="M8 5v3l2 1.5" />
    </svg>
  ),
  target: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <circle cx="8" cy="8" r="5.5" />
      <circle cx="8" cy="8" r="2.2" />
    </svg>
  ),
  layers: (p: P) => (
    <svg {...base(p.size)} className={p.className}>
      <path d="M8 2.5 13.5 5.5 8 8.5 2.5 5.5 8 2.5ZM2.5 8.5 8 11.5l5.5-3M2.5 11 8 14l5.5-3" />
    </svg>
  ),
};

/** Linear-style status glyph: open (half ring), won (filled check), lost (filled x). */
export function StatusGlyph({ kind }: { kind: "open" | "won" | "lost" }) {
  if (kind === "open")
    return (
      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
        <circle cx="7" cy="7" r="5.5" fill="none" stroke="#f2c94c" strokeWidth="1.5" />
        <path d="M7 3.5a3.5 3.5 0 0 1 0 7Z" fill="#f2c94c" />
      </svg>
    );
  if (kind === "won")
    return (
      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
        <circle cx="7" cy="7" r="6.25" fill="#4cb782" />
        <path d="m4.4 7.1 1.8 1.8 3.5-3.6" fill="none" stroke="#08090a" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
      <circle cx="7" cy="7" r="6.25" fill="#eb5757" />
      <path d="m5 5 4 4M9 5 5 9" fill="none" stroke="#08090a" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
