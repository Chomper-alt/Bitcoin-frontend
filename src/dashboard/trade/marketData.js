// src/dashboard/trade/marketData.js
// Simulated market for demo (practice) trading. Prices are generated in the browser:
// they are not real market data and never call an outside service.
//
// Each pair has one simulated price that moves every second (a random walk).
// Candle history for each interval is built from that same price, so switching
// between 1m and 1H shows the same market.

export const DEMO_PAIRS = [
  { id: "BTCUSDT", label: "BTC/USDT", name: "Bitcoin", start: 60000, volatility: 0.00022 },
  { id: "ETHUSDT", label: "ETH/USDT", name: "Ethereum", start: 1700, volatility: 0.00028 },
  { id: "BNBUSDT", label: "BNB/USDT", name: "BNB", start: 560, volatility: 0.00026 },
  { id: "SOLUSDT", label: "SOL/USDT", name: "Solana", start: 73, volatility: 0.00034 },
];

export const CHART_INTERVALS = [
  { id: "1m", label: "1m", seconds: 60 },
  { id: "5m", label: "5m", seconds: 300 },
  { id: "15m", label: "15m", seconds: 900 },
  { id: "1h", label: "1H", seconds: 3600 },
];

export const SIMULATED_SOURCE = "Simulated feed";

const HISTORY_CANDLES = 300;
const MAX_CANDLES = 500;
const MAX_CATCH_UP_SECONDS = 600; // after a long pause (hidden tab), only replay the last 10 minutes

// Standard normal random number (Box–Muller).
const gaussian = () => {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};

const round = (value, price) => {
  const decimals = price >= 1000 ? 2 : price >= 10 ? 3 : 4;
  const f = 10 ** decimals;
  return Math.round(value * f) / f;
};

// One market per pair: { price, lastTick (ms), series: { [intervalId]: candles[] } }
const markets = {};

const getMarket = (pair) => {
  if (!markets[pair.id]) {
    markets[pair.id] = { price: pair.start, lastTick: Date.now(), series: {} };
  }
  return markets[pair.id];
};

// History for an interval, walking backwards from the current price so it ends where the market is now.
const buildHistory = (pair, interval, market) => {
  const now = Math.floor(Date.now() / 1000);
  const currentStart = Math.floor(now / interval.seconds) * interval.seconds;
  const candleSigma = pair.volatility * Math.sqrt(interval.seconds);
  const candles = [];
  let close = market.price;

  for (let i = 0; i < HISTORY_CANDLES; i++) {
    const open = close * Math.exp(-candleSigma * gaussian());
    const wick = Math.abs(close - open) * 0.4 + close * candleSigma * 0.5 * Math.random();
    candles.push({
      time: currentStart - i * interval.seconds,
      open: round(open, close),
      high: round(Math.max(open, close) + wick * Math.random(), close),
      low: round(Math.min(open, close) - wick * Math.random(), close),
      close: round(close, close),
      volume: Math.round((40 + Math.random() * 160) * Math.sqrt(interval.seconds / 60) * 100) / 100,
    });
    close = open;
  }
  return candles.reverse();
};

// Apply one price tick to every cached interval series of this pair.
const applyTick = (market, price, tickTime) => {
  for (const [intervalId, candles] of Object.entries(market.series)) {
    const seconds = CHART_INTERVALS.find((i) => i.id === intervalId).seconds;
    const start = Math.floor(tickTime / seconds) * seconds;
    const last = candles[candles.length - 1];
    if (start > last.time) {
      // New candle: fill any skipped intervals with flat candles so the time axis has no holes.
      for (let t = last.time + seconds; t < start; t += seconds) {
        candles.push({ time: t, open: last.close, high: last.close, low: last.close, close: last.close, volume: 0 });
      }
      candles.push({ time: start, open: last.close, high: Math.max(last.close, price), low: Math.min(last.close, price), close: price, volume: 0 });
      if (candles.length > MAX_CANDLES) candles.splice(0, candles.length - MAX_CANDLES);
    } else {
      last.close = price;
      last.high = Math.max(last.high, price);
      last.low = Math.min(last.low, price);
    }
    const current = candles[candles.length - 1];
    current.volume = Math.round((current.volume + Math.random() * 4) * 100) / 100;
  }
};

// Move the simulated price forward one second at a time up to now.
const advance = (pair, market) => {
  const nowMs = Date.now();
  let steps = Math.floor((nowMs - market.lastTick) / 1000);
  if (steps <= 0) return;
  steps = Math.min(steps, MAX_CATCH_UP_SECONDS);
  const firstTick = Math.floor(nowMs / 1000) - steps + 1;
  for (let i = 0; i < steps; i++) {
    market.price = round(market.price * Math.exp(pair.volatility * gaussian()), market.price);
    applyTick(market, market.price, firstTick + i);
  }
  market.lastTick = nowMs;
};

/**
 * Latest simulated candles for a pair and interval, oldest first.
 * Async so it can be swapped for a real data source without changing callers.
 * @returns {Promise<{ candles: Array, source: string }>}
 */
export async function fetchCandles(pairId, intervalId, limit = HISTORY_CANDLES) {
  const pair = DEMO_PAIRS.find((p) => p.id === pairId);
  const interval = CHART_INTERVALS.find((i) => i.id === intervalId);
  if (!pair || !interval) throw new Error("Unsupported market or interval");

  const market = getMarket(pair);
  advance(pair, market);
  if (!market.series[interval.id]) market.series[interval.id] = buildHistory(pair, interval, market);

  const candles = market.series[interval.id].slice(-limit).map((c) => ({ ...c }));
  return { candles, source: SIMULATED_SOURCE };
}

// Merge freshly polled candles into the series: replace the current candle, append new ones.
export function mergeCandles(existing, latest, max = MAX_CANDLES) {
  if (!existing.length) return latest.slice(-max);
  const merged = [...existing];
  for (const candle of latest) {
    const last = merged[merged.length - 1];
    if (candle.time === last.time) merged[merged.length - 1] = candle;
    else if (candle.time > last.time) merged.push(candle);
  }
  return merged.slice(-max);
}

export function calculateEMA(candles, period = 9) {
  if (candles.length < period) return [];
  const k = 2 / (period + 1);
  let ema = candles.slice(0, period).reduce((sum, c) => sum + c.close, 0) / period;
  const out = [{ time: candles[period - 1].time, value: ema }];
  for (let i = period; i < candles.length; i++) {
    ema = candles[i].close * k + ema * (1 - k);
    out.push({ time: candles[i].time, value: ema });
  }
  return out;
}

// Wilder's RSI.
export function calculateRSI(candles, period = 14) {
  if (candles.length <= period) return [];
  let gain = 0;
  let loss = 0;
  for (let i = 1; i <= period; i++) {
    const diff = candles[i].close - candles[i - 1].close;
    if (diff >= 0) gain += diff;
    else loss -= diff;
  }
  gain /= period;
  loss /= period;
  const rsiAt = () => (loss === 0 ? 100 : 100 - 100 / (1 + gain / loss));
  const out = [{ time: candles[period].time, value: rsiAt() }];
  for (let i = period + 1; i < candles.length; i++) {
    const diff = candles[i].close - candles[i - 1].close;
    gain = (gain * (period - 1) + Math.max(diff, 0)) / period;
    loss = (loss * (period - 1) + Math.max(-diff, 0)) / period;
    out.push({ time: candles[i].time, value: rsiAt() });
  }
  return out;
}
