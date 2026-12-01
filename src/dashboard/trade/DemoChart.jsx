// src/dashboard/trade/DemoChart.jsx
// Candlestick chart for demo trading (lightweight-charts): volume, EMA(9),
// RSI(14) in its own pane, trade markers and the open trade's entry line.
import React, { useEffect, useRef } from "react";
import {
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  HistogramSeries,
  LineSeries,
  LineStyle,
  createChart,
  createSeriesMarkers,
} from "lightweight-charts";
import { calculateEMA, calculateRSI } from "./marketData";

const readColors = () => {
  const css = getComputedStyle(document.documentElement);
  const read = (name, fallback) => css.getPropertyValue(name).trim() || fallback;
  return {
    bg: read("--card-bg", "#111823"),
    text: read("--text-secondary", "#94a3b8"),
    grid: read("--border-color", "rgba(148,163,184,0.14)"),
    border: read("--border-strong", "rgba(148,163,184,0.24)"),
    up: read("--up", "#16c784"),
    down: read("--down", "#f0525f"),
    accent: read("--accent", "#2f8cff"),
  };
};

const withAlpha = (hex, alpha) => {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
};

const EMA_COLOR = "#f5b301";

export default function DemoChart({ candles, dataKey, theme, showEMA, showRSI, showVolume, markers, entryPrice, entrySide }) {
  const containerRef = useRef(null);
  const chartRef = useRef(null);
  const seriesRef = useRef({});
  const loadedKeyRef = useRef(null);
  const loadedLengthRef = useRef(0);
  const redrawRef = useRef(false);
  const volumeShownRef = useRef(null);
  const loadedTimesRef = useRef(null); // { first, last } candle times currently drawn

  // Create the chart once.
  useEffect(() => {
    const chart = createChart(containerRef.current, {
      autoSize: true,
      crosshair: { mode: CrosshairMode.Normal },
      timeScale: { timeVisible: true, secondsVisible: false, rightOffset: 4 },
      rightPriceScale: { scaleMargins: { top: 0.08, bottom: 0.08 } },
      localization: { priceFormatter: (p) => p.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) },
    });
    const candle = chart.addSeries(CandlestickSeries, { borderVisible: false });
    const volume = chart.addSeries(HistogramSeries, {
      priceFormat: { type: "volume" },
      priceScaleId: "volume",
      lastValueVisible: false,
      priceLineVisible: false,
    });
    chart.priceScale("volume").applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
    const ema = chart.addSeries(LineSeries, {
      color: EMA_COLOR,
      lineWidth: 2,
      priceLineVisible: false,
      lastValueVisible: false,
      crosshairMarkerVisible: false,
    });
    const markerApi = createSeriesMarkers(candle, []);

    chartRef.current = chart;
    seriesRef.current = { candle, volume, ema, markerApi, rsi: null, entryLine: null };

    return () => {
      chart.remove();
      chartRef.current = null;
      seriesRef.current = {};
      loadedKeyRef.current = null;
      loadedLengthRef.current = 0;
    };
  }, []);

  // Theme colours.
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    const c = readColors();
    chart.applyOptions({
      layout: {
        background: { type: ColorType.Solid, color: c.bg },
        textColor: c.text,
        fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif",
        panes: { separatorColor: c.grid },
      },
      grid: { vertLines: { color: c.grid }, horzLines: { color: c.grid } },
      rightPriceScale: { borderColor: c.grid },
      timeScale: { borderColor: c.grid },
    });
    seriesRef.current.candle.applyOptions({
      upColor: c.up,
      downColor: c.down,
      wickUpColor: c.up,
      wickDownColor: c.down,
    });
    seriesRef.current.rsi?.applyOptions({ color: c.accent });
    seriesRef.current.colors = c;
    redrawRef.current = true; // full redraw so volume colours follow the theme
  }, [theme]);

  // Candles, volume and EMA. Full load on a new market/interval, incremental updates otherwise.
  useEffect(() => {
    const s = seriesRef.current;
    if (!s.candle) return;
    if (!candles.length) {
      // Data was cleared (new market or interval loading): the next data is a full load.
      loadedKeyRef.current = null;
      loadedLengthRef.current = 0;
      loadedTimesRef.current = null;
      return;
    }
    const c = s.colors || readColors();
    const toVolume = (k) => ({
      time: k.time,
      value: k.volume || 0,
      color: withAlpha(k.close >= k.open ? c.up : c.down, 0.35),
    });

    const newMarket = loadedKeyRef.current !== dataKey;
    const volumeToggled = volumeShownRef.current !== showVolume;
    volumeShownRef.current = showVolume;
    // Only update in place when the new data continues exactly what was drawn last time.
    const prev = loadedTimesRef.current;
    const continues =
      prev &&
      candles.length >= loadedLengthRef.current &&
      candles[0].time === prev.first &&
      candles[loadedLengthRef.current - 1]?.time === prev.last;

    if (newMarket || volumeToggled || redrawRef.current || !continues) {
      s.candle.setData(candles);
      s.volume.setData(showVolume ? candles.map(toVolume) : []);
      if (newMarket) chartRef.current.timeScale().fitContent();
      redrawRef.current = false;
    } else {
      try {
        for (let i = loadedLengthRef.current - 1; i < candles.length; i++) {
          s.candle.update(candles[i]);
          if (showVolume) s.volume.update(toVolume(candles[i]));
        }
      } catch {
        // Never let a rejected update crash the page: redraw everything instead.
        s.candle.setData(candles);
        s.volume.setData(showVolume ? candles.map(toVolume) : []);
      }
    }
    loadedKeyRef.current = dataKey;
    loadedLengthRef.current = candles.length;
    loadedTimesRef.current = { first: candles[0].time, last: candles[candles.length - 1].time };

    s.ema.setData(showEMA ? calculateEMA(candles, 9) : []);
    s.rsi?.setData(calculateRSI(candles, 14));
  }, [candles, dataKey, showEMA, showVolume]);

  // RSI in its own pane, added or removed with the toggle.
  useEffect(() => {
    const chart = chartRef.current;
    const s = seriesRef.current;
    if (!chart) return;
    if (showRSI && !s.rsi) {
      const c = s.colors || readColors();
      s.rsi = chart.addSeries(
        LineSeries,
        { color: c.accent, lineWidth: 2, priceLineVisible: false, lastValueVisible: true, title: "RSI 14" },
        1
      );
      s.rsi.createPriceLine({ price: 70, color: c.border, lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: false });
      s.rsi.createPriceLine({ price: 30, color: c.border, lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: false });
      const panes = chart.panes();
      panes[0]?.setStretchFactor(0.78);
      panes[1]?.setStretchFactor(0.22);
      s.rsi.setData(calculateRSI(candles, 14));
    } else if (!showRSI && s.rsi) {
      chart.removeSeries(s.rsi);
      s.rsi = null;
      if (chart.panes().length > 1) chart.removePane(1);
    }
    // candles intentionally omitted: data updates are handled in the effect above
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showRSI]);

  // Trade markers.
  useEffect(() => {
    seriesRef.current.markerApi?.setMarkers(markers || []);
  }, [markers]);

  // Entry price line for the open trade.
  useEffect(() => {
    const s = seriesRef.current;
    if (!s.candle) return;
    if (s.entryLine) {
      s.candle.removePriceLine(s.entryLine);
      s.entryLine = null;
    }
    if (entryPrice) {
      const c = s.colors || readColors();
      s.entryLine = s.candle.createPriceLine({
        price: entryPrice,
        color: entrySide === "SELL" ? c.down : c.up,
        lineWidth: 1,
        lineStyle: LineStyle.Dashed,
        axisLabelVisible: true,
        title: `${entrySide} entry`,
      });
    }
  }, [entryPrice, entrySide]);

  return <div ref={containerRef} className="tt-canvas" />;
}
