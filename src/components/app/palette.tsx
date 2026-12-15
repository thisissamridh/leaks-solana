"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { EXAMPLES } from "@/lib/examples";
import { I } from "./icons";

const SOLANA_ADDRESS = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const RECENT_KEY = "leaks:recent";


// ---------- recent wallets in localStorage ----------
const listeners = new Set<() => void>();
const read = () => (typeof window === "undefined" ? "[]" : (localStorage.getItem(RECENT_KEY) ?? "[]"));
function parse(raw: string): string[] {
  try {
    const v: unknown = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}
export function rememberWallet(wallet: string) {
  localStorage.setItem(RECENT_KEY, JSON.stringify([wallet, ...parse(read()).filter((w) => w !== wallet)].slice(0, 6)));
  listeners.forEach((l) => l());
}
export function useRecentWallets(): string[] {
  const raw = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    read,
    () => "[]",
  );
  return parse(raw);
}

// ---------- palette ----------
const Ctx = createContext<() => void>(() => {});
export const useOpenPalette = () => useContext(Ctx);

export function PaletteProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const show = useCallback(() => setOpen(true), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <Ctx.Provider value={show}>
      {children}
      {open && <Palette onClose={() => setOpen(false)} />}
    </Ctx.Provider>
  );
}

function Palette({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const recent = useRecentWallets();
  const [q, setQ] = useState("");
  const [error, setError] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function go(w: string) {
    const v = w.trim();
    if (!SOLANA_ADDRESS.test(v)) {
      setError(true);
      return;
    }
    onClose();
    router.push(`/w/${v}`);
  }

  const items = [
    ...recent.map((w) => ({ key: `r-${w}`, label: `${w.slice(0, 6)}…${w.slice(-6)}`, hint: "Recent", wallet: w })),
    ...EXAMPLES.filter((e) => !recent.includes(e.wallet)).map((e) => ({ key: e.wallet, label: e.label, hint: "Example", wallet: e.wallet })),
  ];

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center bg-black/55 px-4 pt-[14vh]" onMouseDown={onClose}>
      <div
        className="w-full max-w-[620px] overflow-hidden rounded-xl border border-line-strong bg-[#151618] shadow-[0_24px_80px_rgba(0,0,0,0.6)]"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 px-4 pt-3.5">
          <span className="rounded-md bg-hover px-1.5 py-0.5 text-[11.5px] text-fg-3">Leaks</span>
          <span className="text-[11.5px] text-fg-4">Analyze a wallet</span>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            go(q);
          }}
        >
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setError(false);
            }}
            placeholder="Paste a Solana wallet address…"
            spellCheck={false}
            autoComplete="off"
            aria-label="Solana wallet address"
            className="h-14 w-full bg-transparent px-4 text-[17px] text-fg placeholder:text-fg-4 focus:outline-none"
          />
        </form>
        {error && <div className="px-4 pb-2 text-[12px] text-bad">That doesn&apos;t look like a Solana wallet address.</div>}
        <div className="border-t border-line py-1.5">
          {items.map((it) => (
            <button
              key={it.key}
              type="button"
              onClick={() => go(it.wallet)}
              className="mx-1.5 flex w-[calc(100%-12px)] items-center gap-3 rounded-md px-2.5 py-2 text-left text-[13px] text-fg-2 hover:bg-hover hover:text-fg"
            >
              <I.wallet className="text-fg-4" />
              <span className={it.hint === "Recent" ? "font-mono text-[12.5px]" : ""}>{it.label}</span>
              <span className="ml-auto text-[11.5px] text-fg-4">{it.hint}</span>
            </button>
          ))}
        </div>
        <div className="flex items-center justify-between border-t border-line px-4 py-2 text-[11.5px] text-fg-4">
          <span>Data by CoinGecko</span>
          <span className="flex items-center gap-1.5">
            <span className="kbd">↵</span> to analyze <span className="kbd">esc</span> to close
          </span>
        </div>
      </div>
    </div>
  );
}
