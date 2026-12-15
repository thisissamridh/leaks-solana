import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { PaletteProvider } from "@/components/app/palette";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono-face", display: "swap" });

export const metadata: Metadata = {
  title: "Leaks: find where your trading loses money",
  description:
    "Paste a Solana wallet. Leaks reads every trade onchain and shows the habits costing you money, in dollars.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${mono.variable}`}>
      <body className="min-h-dvh">
        <PaletteProvider>{children}</PaletteProvider>
      </body>
    </html>
  );
}
