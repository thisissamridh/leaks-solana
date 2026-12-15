# Leaks: demo video brief

Hand this file and the `shots/` folder to whoever makes the video. Every screenshot is a real capture of the live app (1440×900).

## What Leaks is

**One line:** Leaks shows Solana traders exactly where they're losing money: paste a wallet and it puts a dollar figure on every bad habit.

**Longer:** Leaks is a trading review desk for Solana. It replays every swap a wallet made, prices its bad habits in dollars, backtests better rules on its real trades, and ranks the wallets that are actually winning. All of it comes from CoinGecko onchain data. No wallet connect, no sign-up, no trading. Paste an address and read the report.

**Think of it as:** a poker tracker for crypto traders.

**Built for:** the Superteam × CoinGecko "Long Tail" hackathon, Analytics, Data & Media track.

**Live:** https://leaks-web-vbwfvy-605d5f-95-217-108-242.sslip.io

## Video specs

- Length: 60 to 75 seconds (hackathon cap is 3 minutes; shorter is better).
- Aspect: 16:9, 1920×1080.
- Audio: a low, steady electronic bed (no vocals). Voiceover optional; the script below works as on-screen text alone.
- End card must say "Data by CoinGecko".

## Look and feel

Copy the app's own style so the video and product feel like one thing.

- Background: near-black `#08090a`. Panels `#0f1012`. Thin borders, white at 6–10% opacity.
- Text: `#f7f8f8` main, `#8a8f98` secondary.
- Accent: indigo `#5e6ad2` / `#7c85ff`. Money lost: red `#eb5757`. Money made: green `#4cb782`. Warnings: orange `#f2994a`.
- Font: Inter (semibold for headlines, tight letter spacing). Numbers in JetBrains Mono or Inter tabular.
- Logo: a white circle with a black drop inside (see top-left of any screenshot, or `src/app/icon.svg`).
- Motion: calm and precise, Linear/Apple style. Slow push-ins on screenshots, soft fades, numbers counting up. No glitch effects, no bouncing, no emoji.

## Scenes

Times are a guide. "Zoom" means a slow push-in toward the named area.

### 1. Hook (0:00–0:06)
Black screen. Text appears line by line:
> You know your PnL.
> You don't know why.

**VO:** "Every trader knows their PnL. Almost nobody knows why."

### 2. The product (0:06–0:12)
**Shot:** `01-landing.png`. Fade in, slow zoom toward the headline "Find where your trading loses money."
**On-screen:** "Leaks"
**VO:** "Leaks reads your Solana wallet the way a poker tracker reads hands."

### 3. Paste a wallet (0:12–0:17)
**Shot:** `02-search-palette.png`. A wallet address is typed into the search box. Optionally animate the address typing in, then a press of Enter.
**On-screen:** "Paste any Solana wallet. No connect. No sign-up."
**VO:** "Paste any wallet. No connect, no sign-up."

### 4. The verdict (0:17–0:25)
**Shot:** `03-overview.png`. Zoom toward "Your habits cost you $14.6k in the last 90 days." Let "$14.6k" count up from $0 in red.
**On-screen:** "Every habit gets a price."
**VO:** "Fifteen seconds later you get the verdict. This trader's habits cost fourteen thousand dollars in ninety days."

### 5. The leaks (0:25–0:33)
**Shot:** `04-leaks.png`. Zoom toward the first card, "You're carrying bags, -$14.4k," then pan to "You sell winners too early, -$227."
**On-screen:** "Six leaks: selling early, chasing pumps, revenge trading, sizing up on losers, holding losers, carrying bags."
**VO:** "Leaks checks six habits and shows the exact trades behind each one."

### 6. Every trade, replayed (0:33–0:41)
**Shot:** `05-trades.png` for 2 seconds, then cut to `06-trade-replay.png`. Zoom toward the candlestick chart with the BUY and SELL arrows.
**On-screen:** "Replay any trade on real CoinGecko candles."
**VO:** "Open any trade and replay it on real candles, with where you bought, where you sold, and what happened after."

### 7. Patterns (0:41–0:46)
**Shot:** `07-patterns.png`. Zoom toward "Under 1h old, 335 trades, -$2,215" and "00–04 UTC, +$1,927".
**On-screen:** "Find your edge. When you win, what you should stop."
**VO:** "It finds your edge too: the hours, token ages and hold times where you actually make money."

### 8. Backtest (0:46–0:55)
**Shot:** `08-backtest.png`. Zoom toward the three numbers: "What you made -$7,180", "With this rule +$8,829", "Difference +$16.0k". Then toward the purple line pulling away from the grey line.
**On-screen:** "Test a better rule on your own trades."
**VO:** "Then test a better rule on your own trades. Take profit at 2x, stop at minus 35: same entries, sixteen thousand dollars better."

### 9. Leaderboard (0:55–1:01)
**Shot:** `10-leaderboard.png`. Slow scroll or zoom down the table.
**On-screen:** "See who's actually winning, with insiders and bots filtered out."
**VO:** "And see who's really winning on today's trending tokens, with insiders and bots filtered out."

### 10. Share it (1:01–1:06)
**Shot:** `09-wrapped.png`. Zoom toward the Wrapped card.
**On-screen:** "Your Trading Wrapped. One click to post."
**VO:** "Get your Trading Wrapped and post it."

### 11. End card (1:06–1:12)
Black. Logo, then:
> **Leaks**
> Find where your trading loses money.
> leaks · built on CoinGecko onchain data · Solana

Small text at the bottom: "Data by CoinGecko"

## Screenshot list

| File | Shows |
|---|---|
| `shots/01-landing.png` | Landing page hero |
| `shots/02-search-palette.png` | ⌘K search with a wallet pasted |
| `shots/03-overview.png` | Report overview: total cost, leaks, equity curve, PnL calendar |
| `shots/04-leaks.png` | Leaks tab, each leak in dollars with the trades behind it |
| `shots/05-trades.png` | Every position, grouped open / won / lost |
| `shots/06-trade-replay.png` | Candlestick replay of one trade with BUY/SELL markers |
| `shots/07-patterns.png` | Wins and losses by token age, time of day, hold time |
| `shots/08-backtest.png` | Rule backtester with optimizer results |
| `shots/09-wrapped.png` | Shareable Trading Wrapped card |
| `shots/10-leaderboard.png` | Top traders across trending Solana tokens |
| `shots/11-six-leaks.png` | Landing section listing the six leaks (optional for scene 5) |

All numbers in the script come from the example wallet in the screenshots, so they match what's on screen.
