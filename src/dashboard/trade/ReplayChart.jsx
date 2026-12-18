// src/dashboard/trade/ReplayChart.jsx
// Market Replay's chart: the 1-minute candles revealed so far (with the day before as history),
// grouped into the chosen interval, and the member's entries, stops, targets, liquidation
// prices and limit orders as lines. With "hide the date" on, the time axis shows only the time.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { CandlestickSeries, ColorType, CrosshairMode, LineStyle, createChart } from "lightweight-charts";
import { aggregate } from "./replayEngine";

const REPLAY_INTERVALS = [["1m", 60], ["5m", 300], ["15m", 900], ["1h", 3600]];

const STYLE = {
  entry: { color: "#8a94a6", lineStyle: LineStyle.Solid },
  stop: { color: "#f0525f", lineStyle: LineStyle.Dashed },
  target: { color: "#16c784", lineStyle: LineStyle.Dashed },
  liq: { color: "#f5a524", lineStyle: LineStyle.Dotted },
  order: { color: "#4c8dff", lineStyle: LineStyle.Dashed },
};

const drawLines = (series, lines) =>
  lines
    .filter((l) => l.price > 0)
    .map((l) => {
      const st = STYLE[l.kind] || STYLE.entry;
      return series.createPriceLine({ price: l.price, color: st.color, lineStyle: st.lineStyle, lineWidth: 1, axisLabelVisible: true, title: l.title });
    });

const css = (el, name, fb) => getComputedStyle(el).getPropertyValue(name).trim() || fb;
const hhmm = (t) => new Date(t * 1000).toISOString().slice(11, 16);

/** rows: [[t,o,h,l,c]...] revealed so far, oldest first. lines: [{ id, price, kind, title }]. */
export default function ReplayChart({ rows, lines = [], theme, blind, label }) {
  const [interval, setInterval_] = useState(() => {
    const v = localStorage.getItem("replay-interval");
    return REPLAY_INTERVALS.some(([k]) => k === v) ? v : "5m";
  });
  const seconds = Object.fromEntries(REPLAY_INTERVALS)[interval];
  const secondsRef = useRef(seconds);
  secondsRef.current = seconds;
  const box = useRef(null);
  const chartRef = useRef(null);
  const seriesRef = useRef(null);
  const shown = useRef({ count: 0, firstTime: null, seconds: 0 });
  const priceLines = useRef([]);
  const bars = useMemo(() => aggregate(rows, seconds), [rows, seconds]);
  const barsRef = useRef(bars);
  barsRef.current = bars;
  const linesRef = useRef(lines);
  linesRef.current = lines;

  useEffect(() => {
    if (!box.current) return undefined;
    const el = box.current;
    const text = css(el, "--text-secondary", theme === "light" ? "#5b6472" : "#9aa4b2");
    const grid = css(el, "--border-color", theme === "light" ? "#e6e9ef" : "#1f2937");
    const chart = createChart(el, {
      autoSize: true,
      layout: { background: { type: ColorType.Solid, color: "transparent" }, textColor: text, attributionLogo: false },
      grid: { vertLines: { color: grid }, horzLines: { color: grid } },
      crosshair: { mode: CrosshairMode.Normal },
      rightPriceScale: { borderColor: grid },
      timeScale: { borderColor: grid, timeVisible: true, secondsVisible: false, rightOffset: 8, ...(blind ? { tickMarkFormatter: (t) => hhmm(t) } : {}) },
      localization: blind ? { timeFormatter: (t) => `${hhmm(t)} UTC` } : { timeFormatter: (t) => `${new Date(t * 1000).toISOString().slice(0, 16).replace("T", " ")} UTC` },
    });
    const series = chart.addSeries(CandlestickSeries, {
      upColor: "#16c784",
      downColor: "#f0525f",
      wickUpColor: "#16c784",
      wickDownColor: "#f0525f",
      borderVisible: false,
      // Keep entries, stops, targets and orders in view (not liquidation, which can be far away).
      autoscaleInfoProvider: (original) => {
        const res = original();
        if (!res?.priceRange) return res;
        const keep = linesRef.current.filter((l) => l.kind !== "liq" && l.price > 0).map((l) => l.price);
        if (!keep.length) return res;
        const { minValue, maxValue } = res.priceRange;
        return { ...res, priceRange: { minValue: Math.min(minValue, ...keep), maxValue: Math.max(maxValue, ...keep) } };
      },
    });
    chartRef.current = chart;
    seriesRef.current = series;
    // A new chart (theme or "hide the date" changed): draw what's already been revealed.
    const now = barsRef.current;
    if (now.length) series.setData(now);
    shown.current = { count: now.length, firstTime: now[0]?.time ?? null, seconds: now.length ? secondsRef.current : 0 };
    priceLines.current = drawLines(series, linesRef.current);
    return () => {
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
    };
  }, [theme, blind]);

  // Feed the candles: a whole new set when the interval changes or the replay restarts,
  // otherwise just the newest bar, so playing at 10x stays smooth.
  useEffect(() => {
    const series = seriesRef.current;
    if (!series || !bars.length) return;
    const was = shown.current;
    const sameSet = was.seconds === seconds && was.firstTime === bars[0].time && bars.length >= was.count && bars.length - was.count <= 1;
    if (sameSet && was.count) series.update(bars[bars.length - 1]);
    else {
      series.setData(bars);
      chartRef.current?.timeScale().scrollToRealTime();
    }
    shown.current = { count: bars.length, firstTime: bars[0].time, seconds };
  }, [bars, seconds]);

  // Price lines for positions and orders.
  useEffect(() => {
    const series = seriesRef.current;
    if (!series) return;
    for (const l of priceLines.current) series.removePriceLine(l);
    priceLines.current = drawLines(series, lines);
  }, [lines]);

  const choose = (k) => {
    localStorage.setItem("replay-interval", k);
    setInterval_(k);
  };

  return (
    <section className="pt-chart rp-chart" aria-label={`${label} replay chart`}>
      <div className="pt-chart-bar">
        <div className="pt-chart-tf" role="tablist" aria-label="Candle interval">
          {REPLAY_INTERVALS.map(([k]) => (
            <button key={k} type="button" role="tab" aria-selected={interval === k} className={interval === k ? "on" : ""} onClick={() => choose(k)}>{k}</button>
          ))}
        </div>
        <span className="pt-chart-hint">Times are UTC. The chart shows only what has happened so far.</span>
      </div>
      <div className="pt-chart-box">
        <div ref={box} className="pt-chart-canvas" />
      </div>
    </section>
  );
}
