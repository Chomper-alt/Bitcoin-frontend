// src/dashboard/trade/TradeChart.jsx
// The practice terminal's chart: candles from the server (/api/practice/candles), the live price,
// and the member's trades drawn on it: entry, stop-loss, take-profit, liquidation and pending
// orders. Stop, target and limit lines can be dragged; `onDrag(id, price)` gets the new price.
// TradingView stays one click away for its drawing tools.
import React, { useEffect, useRef, useState } from "react";
import { CandlestickSeries, ColorType, CrosshairMode, LineStyle, createChart } from "lightweight-charts";
import api from "../../utils/axiosInstance";
import { tvSrc } from "./terminalUtils";

const INTERVALS = [["1m", 60], ["5m", 300], ["15m", 900], ["1h", 3600], ["4h", 14400], ["1d", 86400]];
const SECONDS = Object.fromEntries(INTERVALS);
const HIT_PX = 9; // how close to a line a press must be to grab it

const STYLE = {
  entry: { color: "#8a94a6", lineStyle: LineStyle.Solid },
  stop: { color: "#f0525f", lineStyle: LineStyle.Dashed },
  target: { color: "#16c784", lineStyle: LineStyle.Dashed },
  liq: { color: "#f5a524", lineStyle: LineStyle.Dotted },
  order: { color: "#4c8dff", lineStyle: LineStyle.Dashed },
};

/** Round a dragged price to the precision the terminal shows. */
const tidyPrice = (p) => {
  const d = p >= 1000 ? 2 : p >= 1 ? 4 : 6;
  return Math.round(p * 10 ** d) / 10 ** d;
};

// Theme colours are set on the page's theme wrapper, so read them from the chart's own box.
const css = (el, name, fb) => getComputedStyle(el).getPropertyValue(name).trim() || fb;
const savedInterval = () => {
  const v = localStorage.getItem("pt-chart-interval");
  return SECONDS[v] ? v : "15m";
};

/**
 * lines: [{ id, price, kind: "entry" | "stop" | "target" | "liq" | "order", title, draggable, draft }]
 * price: the live price, to move the last candle between refreshes.
 */
export default function TradeChart({ pair, label, theme, lines = [], price, onDrag }) {
  const [interval, setInterval_] = useState(savedInterval);
  const [view, setView] = useState(() => (localStorage.getItem("pt-chart-view") === "tv" ? "tv" : "own"));
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(null); // { title, price } while a line is being moved
  const box = useRef(null);
  const chartRef = useRef(null);
  const seriesRef = useRef(null);
  const priceLines = useRef(new Map()); // id -> { line, spec }
  const lastBar = useRef(null);
  const drag = useRef(null);
  const onDragRef = useRef(onDrag);
  onDragRef.current = onDrag;
  const linesRef = useRef(lines);
  linesRef.current = lines;

  const chooseInterval = (v) => {
    localStorage.setItem("pt-chart-interval", v);
    setInterval_(v);
  };
  const chooseView = (v) => {
    localStorage.setItem("pt-chart-view", v);
    setView(v);
  };

  // Create the chart (again when the theme or view changes).
  useEffect(() => {
    if (view !== "own" || !box.current) return undefined;
    const el = box.current;
    const text = css(el, "--text-secondary", theme === "light" ? "#5b6472" : "#9aa4b2");
    const grid = css(el, "--border-color", theme === "light" ? "#e6e9ef" : "#1f2937");
    const chart = createChart(el, {
      autoSize: true,
      layout: { background: { type: ColorType.Solid, color: "transparent" }, textColor: text, attributionLogo: false },
      grid: { vertLines: { color: grid }, horzLines: { color: grid } },
      crosshair: { mode: CrosshairMode.Normal },
      rightPriceScale: { borderColor: grid },
      timeScale: { borderColor: grid, timeVisible: true, secondsVisible: false },
    });
    const series = chart.addSeries(CandlestickSeries, {
      upColor: "#16c784",
      downColor: "#f0525f",
      wickUpColor: "#16c784",
      wickDownColor: "#f0525f",
      borderVisible: false,
      // Keep stops, targets, entries and orders in view so they can be seen and dragged
      // (not liquidation, which can be far away and would squash the candles).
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
    priceLines.current = new Map();

    // ---- Dragging lines ----
    const yOf = (e) => e.clientY - el.getBoundingClientRect().top;
    const hit = (y) => {
      let best = null;
      for (const [id, { spec }] of priceLines.current) {
        if (!spec.draggable) continue;
        const c = series.priceToCoordinate(spec.price);
        if (c == null) continue;
        const d = Math.abs(c - y);
        if (d <= HIT_PX && (!best || d < best.d)) best = { id, d };
      }
      return best?.id ?? null;
    };
    const lock = (on) => chart.applyOptions({ handleScroll: !on, handleScale: !on });
    const down = (e) => {
      const id = hit(yOf(e));
      if (!id) return;
      e.preventDefault();
      e.stopPropagation();
      const { spec } = priceLines.current.get(id);
      drag.current = { id, price: spec.price, pointer: e.pointerId };
      el.setPointerCapture?.(e.pointerId);
      lock(true);
      setDragging({ title: spec.title, price: spec.price });
    };
    const move = (e) => {
      const y = yOf(e);
      if (!drag.current) {
        el.style.cursor = hit(y) ? "ns-resize" : "";
        return;
      }
      e.preventDefault();
      e.stopPropagation();
      const p = series.coordinateToPrice(y);
      if (p == null || !(p > 0)) return;
      const next = tidyPrice(p);
      drag.current.price = next;
      const entry = priceLines.current.get(drag.current.id);
      entry?.line.applyOptions({ price: next });
      setDragging((d) => d && { ...d, price: next });
    };
    const up = (e) => {
      if (!drag.current) return;
      e.stopPropagation();
      const { id, price: p, pointer } = drag.current;
      drag.current = null;
      el.releasePointerCapture?.(pointer);
      lock(false);
      setDragging(null);
      onDragRef.current?.(id, p);
    };
    // The chart library listens to mouse and touch events: stop them while a line is held.
    const block = (e) => {
      if (drag.current) {
        e.stopPropagation();
        if (e.cancelable) e.preventDefault();
      }
    };
    el.addEventListener("pointerdown", down, true);
    el.addEventListener("pointermove", move, true);
    el.addEventListener("pointerup", up, true);
    el.addEventListener("pointercancel", up, true);
    for (const t of ["mousedown", "mousemove", "touchstart", "touchmove"]) el.addEventListener(t, block, { capture: true, passive: false });

    return () => {
      el.removeEventListener("pointerdown", down, true);
      el.removeEventListener("pointermove", move, true);
      el.removeEventListener("pointerup", up, true);
      el.removeEventListener("pointercancel", up, true);
      for (const t of ["mousedown", "mousemove", "touchstart", "touchmove"]) el.removeEventListener(t, block, { capture: true });
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
      lastBar.current = null;
    };
  }, [theme, view]);

  // Candles for this pair and interval, refreshed every minute.
  useEffect(() => {
    if (view !== "own") return undefined;
    let live = true;
    const load = (fit) =>
      api
        .get(`/api/practice/candles?pair=${pair}&interval=${interval}`)
        .then(({ data }) => {
          const series = seriesRef.current;
          if (!live || !series || !data.candles?.length) return;
          series.setData(data.candles);
          lastBar.current = { ...data.candles.at(-1) };
          if (fit) chartRef.current?.timeScale().scrollToRealTime();
          setError("");
        })
        .catch((err) => live && setError(err?.response?.data?.message || "Chart prices couldn't load."));
    load(true);
    const t = setInterval(() => document.visibilityState === "visible" && load(false), 60000);
    return () => {
      live = false;
      clearInterval(t);
    };
  }, [pair, interval, view, theme]);

  // Move the last candle with the live price (or start the next one).
  useEffect(() => {
    const series = seriesRef.current;
    const bar = lastBar.current;
    if (!series || !bar || !(price > 0)) return;
    const step = SECONDS[interval];
    const now = Math.floor(Date.now() / 1000);
    const next = now >= bar.time + step
      ? { time: Math.floor(now / step) * step, open: bar.close, high: Math.max(bar.close, price), low: Math.min(bar.close, price), close: price }
      : { ...bar, high: Math.max(bar.high, price), low: Math.min(bar.low, price), close: price };
    try {
      series.update(next);
      lastBar.current = next;
    } catch {
      /* a refresh replaced the data underneath: the next price fixes it */
    }
  }, [price, interval]);

  // Keep the drawn lines in step with `lines` (not while one is being dragged).
  useEffect(() => {
    const series = seriesRef.current;
    if (!series || drag.current) return;
    const map = priceLines.current;
    const want = new Map(lines.filter((l) => l.price > 0).map((l) => [l.id, l]));
    for (const [id, { line }] of map) {
      if (!want.has(id)) {
        series.removePriceLine(line);
        map.delete(id);
      }
    }
    for (const [id, spec] of want) {
      const style = STYLE[spec.kind] || STYLE.entry;
      const opts = {
        price: spec.price,
        color: style.color,
        lineStyle: spec.draft ? LineStyle.SparseDotted : style.lineStyle,
        lineWidth: spec.draggable ? 2 : 1,
        axisLabelVisible: true,
        title: spec.title,
      };
      const have = map.get(id);
      if (have) have.line.applyOptions(opts);
      else map.set(id, { line: series.createPriceLine(opts), spec });
      map.get(id).spec = spec;
    }
  }, [lines, interval, view, theme, pair]);

  const canDrag = lines.some((l) => l.draggable);
  return (
    <section className="pt-chart" aria-label={`${label} chart`}>
      <div className="pt-chart-bar">
        {view === "own" && (
          <div className="pt-chart-tf" role="tablist" aria-label="Candle interval">
            {INTERVALS.map(([k]) => (
              <button key={k} type="button" role="tab" aria-selected={interval === k} className={interval === k ? "on" : ""} onClick={() => chooseInterval(k)}>{k}</button>
            ))}
          </div>
        )}
        <span className="pt-chart-hint">
          {view === "own" ? (dragging ? `${dragging.title}: $${dragging.price}` : canDrag ? "Drag a stop, target or limit line to move it" : "") : "TradingView's drawing tools and indicators"}
        </span>
        <div className="pt-chart-view" role="tablist" aria-label="Chart">
          <button type="button" role="tab" aria-selected={view === "own"} className={view === "own" ? "on" : ""} onClick={() => chooseView("own")}>Trades on chart</button>
          <button type="button" role="tab" aria-selected={view === "tv"} className={view === "tv" ? "on" : ""} onClick={() => chooseView("tv")}>TradingView</button>
        </div>
      </div>
      {view === "own" ? (
        <div className="pt-chart-box">
          <div ref={box} className="pt-chart-canvas" />
          {error && <p className="pt-chart-error" role="alert">{error}</p>}
        </div>
      ) : (
        <iframe title="TradingView chart" src={tvSrc(pair, theme)} frameBorder="0" scrolling="no" />
      )}
    </section>
  );
}
