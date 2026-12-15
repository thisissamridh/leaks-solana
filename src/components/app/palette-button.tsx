"use client";

import { useOpenPalette } from "./palette";

export function PaletteButton({ className, children }: { className?: string; children: React.ReactNode }) {
  const open = useOpenPalette();
  return (
    <button type="button" onClick={open} className={className}>
      {children}
    </button>
  );
}
