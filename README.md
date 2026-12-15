# Leaks

Paste a Solana wallet. Leaks replays every trade it made in the last 90 days and shows the habits costing it money, with a dollar figure on each one.

Poker players have trackers that find their leaks. Stock traders pay for trading journals and import trades by hand. Onchain traders have neither, even though every trade they've made is already public. Leaks reads it for them.

![Home](docs/home.png)

## What you get

The app follows Linear's design system: an icon rail, a sidebar with views and leaks, and a main card with pill tabs for Overview, Leaks, Trades and Patterns. Trades are grouped like an issue list, and the selected trade opens in a floating replay panel. ⌘K searches a wallet, j/k move through trades, and the period menu switches between 7, 30 and 90 days.

- **Leaks**, ranked by cost:
  - you sell winners too early
  - you chase pumps
  - you revenge trade
  - you size up on losers
  - you hold losers too long
  - you're carrying bags
- **Your edge:** the token ages, hours and hold times where you actually make money.
- **Patterns:** realized PnL split by token age at buy, time of day and hold time.
- **Trade replay:** for any trade, the price chart with your buy, your sell, and what the price did next.
- **Wrapped:** best trade, worst trade, biggest fumble, ready to post on X.
- **Backtester:** replay your real entries under different rules: take profit, stop loss, max hold, and entry filters (skip young tokens, skip buys after a pump, skip trades right after a loss). It runs on 5-minute candles, puts fees and slippage in the result, and an optimizer tests 96 exit rules to find your best one.
- **Leaderboard:** the most profitable wallets across today's trending Solana tokens, with insiders (wallets that sold tokens they never bought) and bot-like wallets filtered out. Click any wallet to open its report.

![Overview](docs/overview.png)
![Trades](docs/trades.png)
![Search](docs/palette.png)
![Backtest](docs/backtest.png)
![Leaderboard](docs/leaderboard.png)

## Run it

```bash
npm install
cp .env.example .env.local   # then put your CoinGecko Pro API key in it
npm run dev                   # http://localhost:3000
```

Requires Node 20+ and a CoinGecko API key on the Analyst plan or above (the wallet and OHLCV endpoints need it).

## How CoinGecko API is used

All data comes from the CoinGecko Pro API. No other data provider is used.

| Endpoint | Used for |
|---|---|
| `/onchain/networks/solana/wallets/{address}/trades` | Every swap the wallet made, paged in 30-day windows with cursors |
| `/onchain/networks/solana/tokens/multi/{addresses}` | Token names, symbols, logos and current price (for open positions) |
| `/onchain/networks/solana/pools/multi/{addresses}` | Pool creation time, to know how old a token was when you bought |
| `/onchain/networks/solana/tokens/{address}/ohlcv/hour` | Price before each buy (did you chase a pump?) and after each sell (did you sell too early?), plus the replay chart |
| `/onchain/networks/solana/tokens/{address}/ohlcv/minute?aggregate=5` | 5-minute price paths the backtester replays rules on |
| `/onchain/networks/solana/trending_pools` | Tokens scanned for the leaderboard |
| `/onchain/networks/solana/tokens/{address}/top_traders` | Each trending token's top 50 traders, merged per wallet for the leaderboard |

Calls go through one server-side client (`src/lib/cg.ts`) that validates responses with zod, caches them, and limits concurrency to stay inside rate limits. Reports are cached per wallet for 10 minutes. The API key never reaches the browser.

## How Solana is used

Leaks is built on Solana onchain data. Each report is reconstructed from the wallet's onchain swaps on Solana DEXes: pump.fun, PumpSwap, Raydium, Meteora, Orca and others. Positions are rebuilt per SPL token from those swaps, with SOL, USDC and USDT treated as cash.

## How the analysis works

`src/lib/analyze.ts`:

1. Pull up to 90 days of trades, drop anomalous ones, and turn each swap into a buy or sell of one token.
2. Rebuild a position per token: cost basis, sells (capped at what was bought), realized PnL, hold time, exit multiple, and unrealized PnL for anything still held.
3. For the 80 most relevant positions, pull hourly candles around the trade. That gives the price move in the hour before the buy, and the price 24 hours after the last sell.
4. Score each habit and convert it to dollars. A habit is only reported with enough trades behind it.
   - **Sold too early:** extra value from holding 24 hours longer.
   - **Chasing:** win rate on buys after a +50% hour against the wallet's other buys.
   - **Revenge trading:** trades opened within 15 minutes of closing a loss.
   - **Sizing:** losers sized bigger than winners.
   - **Holding losers:** loser hold time compared with winner hold time.
   - **Bags:** open positions marked at today's price.

## How the backtester works

`src/lib/backtest.ts` takes the wallet's 120 biggest positions and loads 5-minute candles from the first buy up to 72 hours later. For each rule it walks every candle that opens after the buy. If the stop and the take-profit both fall inside one candle, the stop fills first, which is the conservative choice. Fees and slippage are charged on both sides. Results are compared with what the wallet actually made on the same trades. The optimizer grid-searches take profit × stop loss × max hold (96 combinations) and keeps your entry filters.

## Stack

Next.js 16 (App Router, Cache Components), TypeScript, Tailwind CSS v4, zod. The UI follows a Linear-style design system: near-black canvas, hairline borders, Inter, one indigo accent.

Data by [CoinGecko](https://www.coingecko.com/en/api).
