# Leaks film: six 10-second scenes

Each scene below is one generation (10 seconds). Paste the prompt as written. Scenes 3 to 6 use a screenshot from `shots/` as the input image (image-to-video), so the product stays real. Stitch the six clips in order for a 60-second film.

The style line is the same in every prompt so the clips match. Generate each scene 2 or 3 times and keep the best take.

**Tip for scenes 3 to 6:** AI models scramble UI text when they redraw it. Always say "keep the interface exactly as in the image, only move the camera", and keep the motion small. If text still warps, use only the first 3 to 4 seconds of a take, or animate the screenshot by hand (simple zoom and pan in CapCut or After Effects).

---

## Scene 1 (0:00–0:10): the leak

**Input image:** none (text-to-video)

> Cinematic macro montage, 10 seconds, ten hard cuts of one second each. Every shot shows a single drop of liquid falling at exactly the same spot, center frame slightly above middle, so the cuts feel like one drop changing material. Shot 1: a thin warm dawn glow on the curved rim of a dark glass bowl. Shot 2: a thick drop of golden honey breaking from a jar lip. Shot 3: a bead of liquid mercury rolling off black stone. Shot 4: black ink dropping into clear water and blooming. Shot 5: molten gold dripping from a glowing crucible. Shot 6: a raindrop sliding down dark night glass with city bokeh. Shot 7: amber resin oozing from backlit pine bark. Shot 8: a drip falling from an old brass tap. Shot 9: red wine dripping onto white marble with a slow-motion splash crown. Shot 10: a dewdrop falling from a dark green leaf tip. Elegant white serif text appears centered just above the drop, one word at a time with soft fades: "Every" (shots 3–4), "trade" (shots 5–6), "leaves" (shots 7–8), "a trace." (shots 9–10). Style: 100mm macro, shallow depth of field, slow motion, soft directional light, deep blacks, 35mm film grain, slightly lifted blacks, gentle halation, Anthropic launch-film quality. No people, no logos, no coins, no neon.

**Ends on:** a dewdrop falling, text "a trace." fading.

---

## Scene 2 (0:10–0:20): the title

**Input image:** none (text-to-video)

> Cinematic, 10 seconds. Opens with three quick one-second macro cuts, each a single drop falling at center frame: an oil drop spreading a rainbow ring on dark water, a drop releasing from an icicle in cold blue light, candle wax dropping beside a soft flame. Then cut to pure black. A single clear drop falls through the frame in very slow motion and lands on a black mirror surface, sending one thin ring of white light rippling outward. As the ring fades, the word "Leaks" appears centered in a refined white serif typeface and holds for three seconds. A faint warm glow rises at the bottom edge of the frame. Style: 100mm macro, shallow depth of field, deep blacks, 35mm film grain, gentle halation, minimal, premium, Anthropic launch-film quality. No other text, no people, no logos.

**Ends on:** "Leaks" on black.

---

## Scene 3 (0:20–0:30): paste a wallet, get the verdict

**Input image:** `shots/02-search-palette.png` for the first half. Then generate a second 5-second take with `shots/03-overview.png` if your tool allows only one image (split into 3a and 3b).

**3a (5s), image `02-search-palette.png`:**
> Keep the interface exactly as in the image, only move the camera. Slow cinematic push-in toward the search box at the top of the screen. A large white cursor hand moves to the box and clicks. Shallow depth of field blurs the page behind. Soft light sweep across the panel. Premium software launch film, calm, precise, dark UI, film grain.

**3b (5s), image `03-overview.png`:**
> Keep the interface exactly as in the image, only move the camera. Start extremely close on the red number "$14.6k" in the line "Your habits cost you $14.6k in the last 90 days", then slowly pull back to reveal the whole report with its list of leaks and the red performance chart. Smooth, slow, cinematic dolly. Dark UI, soft vignette, film grain, premium software launch film.

**Text to add in edit:** "Paste any wallet." over 3a. "Every habit gets a price." over 3b (white serif, lower third).

---

## Scene 4 (0:30–0:40): the leaks and the replay

**4a (5s), image `04-leaks.png`:**
> Keep the interface exactly as in the image, only move the camera. Slow lateral push across the leak cards from left to right, gentle parallax between the cards and the dark background, ending close on the red figure "-$14.4k". Shallow depth of field, soft light, film grain, premium software launch film.

**4b (5s), image `06-trade-replay.png`:**
> Keep the interface exactly as in the image, only move the camera. Slow cinematic push toward the candlestick chart in the floating panel on the right, the green and red candles sharp, the rest of the screen falling into soft blur. Subtle glow on the BUY and SELL arrows. Dark UI, film grain, premium software launch film.

**Text to add in edit:** "Six leaks. In dollars." over 4a. "Replay every trade." over 4b.

---

## Scene 5 (0:40–0:50): patterns and the backtest

**5a (4s), image `07-patterns.png`:**
> Keep the interface exactly as in the image, only move the camera. Slow downward tilt across the rows of red and green bars, settling on the green row "00–04 UTC +$1,927". Shallow depth of field, soft light, film grain, premium software launch film.

**5b (6s), image `08-backtest.png`:**
> Keep the interface exactly as in the image, only move the camera. Begin on the chart where the purple line rises above the grey line, slow push-in, then drift up to the three numbers at the top and end close on the green "+$16.0k". A large white cursor hand taps the "2x" pill on the left. Dark UI, soft light sweep, film grain, premium software launch film.

**Text to add in edit:** "Find your edge." over 5a. "Test a better rule on your own trades." over 5b.

---

## Scene 6 (0:50–1:00): who's winning, share it, end card

**6a (3s), image `10-leaderboard.png`:**
> Keep the interface exactly as in the image, only move the camera. Slow vertical drift down the leaderboard table, rows sharp at center and soft at the edges. Dark UI, film grain, premium software launch film.

**6b (3s), image `09-wrapped.png`:**
> Keep the interface exactly as in the image, only move the camera. The "Trading Wrapped" card gently floats forward toward the camera with a slight 3D tilt and soft shadow, background dimming. Film grain, premium.

**6c (4s), text-to-video (or build in the editor):**
> Pure black. A small white circle logo with a black drop inside fades in at center, then slides left as the word "Leaks" appears beside it in a refined white serif. Below it, smaller: "Find where your trading loses money." At the very bottom, tiny grey text: "Data by CoinGecko". A faint warm dawn glow rises along the bottom edge. Minimal, elegant, 35mm film grain.

**Text to add in edit:** "See who's really winning." over 6a. "Share it." over 6b.

**Note:** AI tools usually mangle logos and exact words in 6c. Making the end card in the editor with the real logo (`src/app/icon.svg`) gives a cleaner result.

---

## Edit notes

- Font for all added text: a serif such as Newsreader or Instrument Serif, white, sentence case, soft 6-frame fade in and out.
- Cuts: hard cuts in scenes 1 and 2; soft 8-frame crossfades in scenes 3 to 6.
- Music: one soft synth pad across the whole film, a low thump when "Leaks" lands (about 0:16), soft clicks on cursor taps, resolving to one warm chord on the end card.
