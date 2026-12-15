"use client";

import {
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  LineStyle,
  PriceScaleMode,
  type SeriesMarker,
  type Time,
  type UTCTimestamp,
  createChart,
  createSeriesMarkers,
} from "lightweight-charts";
import { useEffect, useRef } from "react";

export type Ohlc = { t: number; o: number; h: number; l: number; c: number };

const GOOD = "#4cb782";
const BAD = "#eb5757";
const ACCENT = "#7c85ff";

/** Compact price label that stays readable for memecoins priced at 0.00000123. */
function fmtPrice(v: number): string {
  if (v === 0) return "0";
  const a = Math.abs(v);
  if (a >= 1000) return v.toLocaleString("en-US", { maximumFractionDigits: 0 });
  if (a >= 1) return v.toFixed(2);
  const zeros = Math.max(0, -Math.floor(Math.log10(a)) - 1);
  return v.toFixed(Math.min(12, zeros + 4));
}

const sec = (ms: number) => Math.floor(ms / 1000) as UTCTimestamp;

export function CandleChart({
  candles,
  buyAt,
  sellAt,
  avgBuy,
  avgSell,
}: {
  candles: Ohlc[];
  buyAt: number;
  sellAt: number | null;
  avgBuy: number;
  avgSell: number | null;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || candles.length === 0) return;

    const chart = createChart(el, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: "#62666d",
        fontFamily: "var(--font-inter), system-ui, sans-serif",
        fontSize: 11,
        attributionLogo: false,
      },
      grid: { vertLines: { color: "rgba(255,255,255,0.03)" }, horzLines: { color: "rgba(255,255,255,0.04)" } },
      rightPriceScale: { mode: PriceScaleMode.Logarithmic, borderColor: "rgba(255,255,255,0.06)", scaleMargins: { top: 0.12, bottom: 0.08 } },
      timeScale: { borderColor: "rgba(255,255,255,0.06)", timeVisible: true, secondsVisible: false, rightOffset: 3 },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: { color: "rgba(255,255,255,0.15)", labelBackgroundColor: "#1d1e22" },
        horzLine: { color: "rgba(255,255,255,0.15)", labelBackgroundColor: "#1d1e22" },
      },
      localization: { priceFormatter: fmtPrice },
    });

    const series = chart.addSeries(CandlestickSeries, {
      upColor: GOOD,
      downColor: BAD,
      borderVisible: false,
      wickUpColor: GOOD,
      wickDownColor: BAD,
      priceFormat: { type: "custom", formatter: fmtPrice, minMove: 1e-12 },
    });
    series.setData(candles.map((c) => ({ time: sec(c.t), open: c.o, high: c.h, low: c.l, close: c.c })));

    // Markers snap to the candle that contains the fill.
    const snap = (ms: number): UTCTimestamp => {
      let best = candles[0].t;
      for (const c of candles) if (c.t <= ms) best = c.t;
      return sec(best);
    };
    const markers: SeriesMarker<Time>[] = [{ time: snap(buyAt), position: "belowBar", color: ACCENT, shape: "arrowUp", text: "BUY" }];
    if (sellAt != null) markers.push({ time: snap(sellAt), position: "aboveBar", color: "#f2994a", shape: "arrowDown", text: "SELL" });
    createSeriesMarkers(series, markers.sort((a, b) => Number(a.time) - Number(b.time)));

    series.createPriceLine({ price: avgBuy, color: ACCENT, lineStyle: LineStyle.Dashed, lineWidth: 1, axisLabelVisible: true, title: "entry" });
    if (avgSell != null) series.createPriceLine({ price: avgSell, color: "#f2994a", lineStyle: LineStyle.Dashed, lineWidth: 1, axisLabelVisible: true, title: "exit" });

    // Open zoomed on the trade itself (an hour of context each side), padded so edge markers stay readable.
    const idx = (ms: number) => {
      const i = candles.findIndex((c) => c.t >= ms);
      return i === -1 ? candles.length - 1 : i;
    };
    const fromIdx = idx(buyAt - 3_600_000);
    const toIdx = Math.max(idx((sellAt ?? buyAt) + 3_600_000), fromIdx + 40);
    chart.timeScale().setVisibleLogicalRange({ from: fromIdx - 4, to: Math.min(toIdx, candles.length - 1) + 4 });
    return () => chart.remove();
  }, [candles, buyAt, sellAt, avgBuy, avgSell]);

  return <div ref={ref} className="h-full w-full" />;
}
