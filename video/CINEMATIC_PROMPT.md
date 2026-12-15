# Leaks: cinematic launch film prompt pack

Style references: Anthropic's "Introducing Claude Opus 5.5" (opener) and "Introducing Claude Design" (product section). Product screenshots are in `shots/`. Background on the product is in `VIDEO_BRIEF.md`.

Length: 60 seconds. 16:9, 1920×1080, 24 fps. No voiceover. Music and type carry it.

---

## Copy-paste master prompt

Use this when a tool takes one prompt for the whole film.

> A 60-second cinematic launch film for "Leaks", a Solana trading analytics product that shows traders exactly where they lose money. Two acts. Act one, 0 to 18 seconds: a rapid sequence of one-second macro shots of real materials, each showing a single drop of liquid leaking and falling at the exact same position in the center of the frame, so the hard cuts read as one continuous drop changing material: golden honey, liquid mercury, black ink blooming in water, molten gold, rain on dark glass, amber resin, a drip from an old brass tap, red wine on marble, candle wax, a dewdrop on a leaf. Shallow depth of field, 100mm macro lens, slow motion, soft directional light, rich film grain, deep blacks. Over the cuts, an elegant serif line appears one word at a time, centered just above the drop: "Every" "trade" "leaves" "a trace." The act ends on pure black, a single drop falls and lands with a faint ring of light, and the word "Leaks" appears in a refined serif. Act two, 18 to 55 seconds: the real product interface on a near-black background, filmed like a premium software launch: extreme close-ups of UI details, a large cursor hand clicking, a wallet address typing in, a red number counting up, a candlestick chart drawing itself, two lines on a chart pulling apart, smooth slow camera pushes and parallax, soft crossfades, lots of negative space. Act three, 55 to 60 seconds: a grid montage of every screen, then black, a white drop logo, and the wordmark "Leaks" with the line "Find where your trading loses money." Small caption: "Data by CoinGecko". Mood: calm, precise, expensive, Apple and Anthropic launch-film quality. No people, no faces, no crypto clichés, no coins, no neon, no glitch effects.

---

## Look

- **Act one:** real macro footage, organic and tactile. Warm and cool materials alternating. Deep blacks between shots, grain on everything.
- **Act two:** the product's own palette. Canvas `#08090a`, panels `#0f1012`, text `#f7f8f8`, accent indigo `#7c85ff`, loss red `#eb5757`, gain green `#4cb782`.
- **Type:** a refined serif for all film text (Tiempos, Copernicus, or free alternatives Newsreader or Instrument Serif), sentence case, white on dark. The product UI itself stays in Inter, as in the screenshots.
- **Composition rule (from the Opus film):** the drop sits at the same point in every act-one shot (center, slightly above the middle) so hard cuts feel like one object changing material.
- **Composition rule (from the Design film):** never show a whole screen at rest. Show one detail huge, then pull back, or push across it. A large white cursor hand does the clicking.
- **Grade:** slightly lifted blacks, soft highlight roll-off, gentle halation on bright edges.

## Sound

Opus-style: a soft sustained synth pad that slowly rises, one small tactile sound per cut (a drip, a tick). A low "thump" when "Leaks" lands at 0:17. In act two, a quiet pulse with soft UI clicks and keyboard taps synced to the cursor. Everything resolves into one warm chord on the logo.

---

## Shot list

`AI` = generate with a video model (Veo, Kling, Sora, Higgsfield). `UI` = animate the named screenshot (crop, push, parallax, cursor overlay). Prompts for AI shots are written to paste directly.

### Act one: the leak (0:00–0:18)

Every AI shot below shares this suffix, append it to each prompt:
`single drop centered slightly above frame middle, falling straight down, 100mm macro, shallow depth of field, slow motion 120fps feel, soft directional light, deep black surroundings, 35mm film grain, cinematic, no text, 1 second`

| Time | Type | Prompt / content | Text on screen |
|---|---|---|---|
| 0:00 | AI | Black frame. A thin warm glow rises at the bottom edge like a horizon at dawn, the curved rim of a dark glass bowl catching the light. | none |
| 0:01 | AI | A thick drop of golden honey stretching from the lip of a dark glass jar and breaking free. | none |
| 0:02 | AI | A bead of liquid mercury rolling off a black stone ledge, perfectly reflective. | none |
| 0:03 | AI | A drop of black ink falling into clear water, blooming into soft clouds. | "Every" |
| 0:04 | AI | Molten gold dripping from the edge of a crucible, glowing orange. | "Every" |
| 0:05 | AI | A raindrop sliding down dark window glass at night, city bokeh behind. | "trade" |
| 0:06 | AI | Amber resin oozing from pine bark, backlit, warm. | "trade" |
| 0:07 | AI | A single drip forming on an old brass tap, then falling. | "leaves" |
| 0:08 | AI | Red wine dripping onto white marble, splash crown in slow motion. | "leaves" |
| 0:09 | AI | Candle wax running down a white candle and dropping, soft flame light. | "a trace." |
| 0:10 | AI | A dewdrop falling from the tip of a dark green leaf. | "a trace." |
| 0:11 | AI | Oil drop on dark water, rainbow sheen spreading in a ring. | none |
| 0:12 | AI | Ice melting, one drop releasing from an icicle edge, cold blue light. | none |
| 0:13–0:15 | AI | Pure black. A single clear drop falls through the frame in very slow motion and lands on a black mirror surface, sending one thin ring of white light outward. | none |
| 0:15–0:18 | Type | The ring of light fades, leaving "Leaks" in serif, centered. Hold. | "Leaks" |

Text timing: each word appears with a soft 6-frame fade and a slight upward drift, sitting just above the drop. A word stays across two shots, like "discover" does in the Opus film.

### Act two: the product (0:18–0:55)

| Time | Type | Source | Direction | Text on screen (serif, small, lower third) |
|---|---|---|---|---|
| 0:18–0:22 | UI | `02-search-palette.png` | Extreme close-up on the search box. The wallet address types in character by character. Big white cursor hand. Enter key press, soft click. | "Paste any wallet." |
| 0:22–0:24 | Type | none | Black, a serif word with a subtle shimmer, like "Soldering…" in the Design film. | "Reading 3,000 trades…" |
| 0:24–0:28 | UI | `03-overview.png` | Start tight on "Your habits cost you $14.6k", the number counting up from $0 in red. Slow pull back to reveal the full report. | "Every habit gets a price." |
| 0:28–0:32 | UI | `04-leaks.png` | Slow push across the leak cards. Hold on "-$14.4k". Parallax between the card and the background. | "Six leaks. In dollars." |
| 0:32–0:37 | UI | `06-trade-replay.png` | Close-up on the candlestick chart. Candles draw in left to right, the BUY arrow lands, then SELL. Camera eases toward the chart. | "Replay every trade." |
| 0:37–0:41 | UI | `07-patterns.png` | Bars grow in from zero one row at a time. Settle on the green "00–04 UTC +$1,927" row. | "Find your edge." |
| 0:41–0:47 | UI | `08-backtest.png` | Cursor clicks the "2x" and "-35%" pills. The purple Rule line pulls away above the grey line. Push in on "+$16.0k". | "Test a better rule on your own trades." |
| 0:47–0:51 | UI | `10-leaderboard.png` | Slow vertical drift down the table, rows lighting up as they pass center. | "See who's really winning." |
| 0:51–0:55 | UI | `09-wrapped.png` | The Wrapped card floats up from the screen in 3D, slight tilt, soft shadow. The cursor clicks "Post on X". | "Share it." |

### Act three: close (0:55–1:00)

| Time | Type | Direction | Text |
|---|---|---|---|
| 0:55–0:57 | UI | Grid montage of all screenshots (3×4), slowly zooming out, like the Design film's ending grid. | none |
| 0:57–0:58 | Type | Cut to black. The white drop logo (`src/app/icon.svg`) fades in center. | none |
| 0:58–1:00 | Type | Logo slides left, the wordmark "Leaks" appears beside it in serif. Below, smaller: "Find where your trading loses money." Bottom of frame, tiny: "Data by CoinGecko". A faint warm glow rises at the bottom edge, echoing the first frame. | "Leaks" |

---

## Negative prompt (for AI shots)

`text, letters, watermark, logo, people, hands, faces, coins, bitcoin, crypto symbols, neon, cyberpunk, glitch, lens flare overload, cartoon, 3D render look, oversaturated, fast camera shake`

## Files

- Screenshots: `shots/01-landing.png` to `shots/11-six-leaks.png` (1440×900, real app captures).
- Logo: `../src/app/icon.svg`.
- Product facts and numbers: `VIDEO_BRIEF.md`.
