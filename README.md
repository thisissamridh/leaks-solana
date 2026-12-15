# Leaks

**A poker tracker for Solana traders.** Paste any wallet and Leaks shows the habits costing you money, in dollars.

Live: https://leaks-web-vbwfvy-605d5f-95-217-108-242.sslip.io

![Leaks overview](video/shots/03-overview.png)

## What it does

- **Leaks.** Six habits priced in dollars: selling winners early, chasing pumps, revenge trading, sizing up on losers, holding losers too long, and carrying bags. Each one links to the trades behind it.
- **Trade replay.** Any trade on real candlesticks, with where you bought, where you sold, and what happened after.
- **Patterns.** Your results by token age, time of day and hold time, so you can see where your edge actually is.
- **Backtest.** Try a rule (take profit, stop loss, max hold, entry filters) on your own trades and compare it with what you really made. An optimizer tries 96 rules and shows the best five.
- **Leaderboard.** The wallets making the most on today's trending Solana tokens, with insiders and bots filtered out.
- **Trading Wrapped.** A shareable card of your period.

No wallet connect, no sign-up, no trading. Read-only analytics.

| | |
|---|---|
| ![Leaks](video/shots/04-leaks.png) | ![Replay](video/shots/06-trade-replay.png) |
| ![Backtest](video/shots/08-backtest.png) | ![Leaderboard](video/shots/10-leaderboard.png) |

## How CoinGecko API is used

Everything comes from the CoinGecko onchain API (Solana network):

| Endpoint | Used for |
|---|---|
| `/onchain/networks/solana/wallets/{wallet}/trades` | Every swap the wallet made, rebuilt into positions |
| `/onchain/networks/solana/tokens/multi/{addresses}?include=top_pools` | Token names, icons, current price, and launch time |
| `/onchain/networks/solana/pools/multi/{addresses}` | Launch time for dead tokens that no longer have pools |
| `/onchain/networks/solana/tokens/{token}/ohlcv/hour` and `/minute` | Price before each buy and after each sell, trade replay, backtests |
| `/onchain/networks/solana/trending_pools` | Tokens scanned for the leaderboard |
| `/onchain/networks/solana/tokens/{token}/top_traders` | Leaderboard wallets and their PnL |

Responses are cached in memory with in-flight de-duplication, so a repeat report costs zero API calls.

## How Solana is used

Leaks reads Solana onchain activity: a wallet's DEX swaps, the tokens and pools involved, and their price history. SOL, USDC and USDT count as cash. Every other token is a position, closed once 90% has been sold.

## Run it

```bash
cp .env.example .env.local   # add your CoinGecko Pro API key
npm install
npm run dev                  # http://localhost:3000
```

Next.js 16, React 19, Tailwind CSS 4, lightweight-charts. Deploys as a Docker image (see `Dockerfile`).

---

Data by [CoinGecko](https://www.coingecko.com/en/api). Built for the Superteam × CoinGecko Long Tail hackathon.
