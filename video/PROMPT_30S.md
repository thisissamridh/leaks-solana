# Leaks: one 30-second prompt (Claude Design style)

Attach these as reference images, in this order: `shots/02-search-palette.png`, `shots/03-overview.png`, `shots/04-leaks.png`, `shots/06-trade-replay.png`, `shots/08-backtest.png`, `shots/09-wrapped.png`, `shots/10-leaderboard.png`.

## Prompt

> A 30-second product launch film for "Leaks", a Solana trading analytics app, in the exact style of Anthropic's "Introducing Claude Design" video: clean motion design on a warm cream background (#F0EEE6), the real product interface shown in floating dark app windows with soft drop shadows, a large white macOS pointing-hand cursor doing every click, huge close-ups of single UI elements that fill the frame, smooth eased camera moves, soft crossfades, and generous empty space. Use the attached screenshots as the interface and keep every number and word in them exactly as shown. Only move the camera, scale, and fade; never redraw the UI.
>
> 0–3s: cream background. A rounded pill button reading "Leaks" with a small drop icon sits center frame. The cursor hand glides in and clicks it; the button presses down softly.
>
> 3–7s: a large white input box with rounded corners fills the frame. Text types in letter by letter: "3Hcf64hy…i2np". Beside it an indigo (#5e6ad2) button reading "Analyze". The cursor clicks it.
>
> 7–9s: cream background, a small spinning ring of dots and an elegant black serif word: "Reading 3,000 trades…".
>
> 9–13s: the overview window (attached image 2) rises into frame. The camera starts extremely close on the red "$14.6k" in "Your habits cost you $14.6k in the last 90 days", then pulls back smoothly to show the whole dark window floating on cream.
>
> 13–17s: one leak card (attached image 3), "You're carrying bags, -$14.4k", scaled up huge to fill the frame. The cursor clicks a token chip, and the trade replay window (attached image 4) slides in, its candlestick chart sharp and centered.
>
> 17–22s: three large pill buttons in a row fill the frame, like the "Edit text, Knobs, Draw" moment in Claude Design: "Take profit 2x", "Stop -35%", "Sell after 6h". The cursor clicks each in turn and it fills indigo. Cut to the backtest window (attached image 5), slow push-in toward the green "+$16.0k".
>
> 22–25s: the "Trading Wrapped" card (attached image 6) floats forward with a soft shadow. The cursor clicks the white "Post on X" button.
>
> 25–27s: a grid of all the attached screens, tiled 3 by 3 on cream, zooming out slowly.
>
> 27–30s: cream background, the screens fade away. A black circle with a white drop inside appears center, then the word "Leaks" in a refined black serif slides in beside it. Small grey text below: "Data by CoinGecko".
>
> Mood: calm, precise, premium, Apple and Anthropic launch-film quality. No people, no faces, no coins, no neon, no glitch effects, no voiceover. Soft ambient music with gentle click sounds on every cursor tap.

## If the tool takes only one image

Attach `shots/03-overview.png` and remove the "(attached image N)" references. The window shots will be less accurate, so prefer a tool that accepts several reference images.

## Fix in the edit

AI video often bends small UI text and logos. If the "Leaks" wordmark or the numbers warp, replace the last 3 seconds with a still end card built from `../src/app/icon.svg`.
