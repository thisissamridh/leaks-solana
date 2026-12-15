import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { PaletteProvider } from "@/components/app/palette";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono-face", display: "swap" });

const title = "Leaks: find where your trading loses money";
const description = "Paste a Solana wallet. Leaks reads every trade onchain and shows the habits costing you money, in dollars.";

export const metadata: Metadata = {
  // Share images need absolute URLs. Update this when the site moves to its own domain.
  metadataBase: new URL("https://leaks-web-vbwfvy-605d5f-95-217-108-242.sslip.io"),
  title,
  description,
  openGraph: { title, description, siteName: "Leaks", type: "website" },
  twitter: { card: "summary_large_image", title, description },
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
