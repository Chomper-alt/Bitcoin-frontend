// src/dashboard/trade/replayEngine.js
// Market Replay's trading engine. It runs in the browser, one 1-minute candle at a time, with the
// practice terminal's rules (bitcoin-backend config/practiceConfig.js and futuresConfig.js):
//   - Spot: buy with the replay balance and sell later; 0.1% fee per fill; no leverage.
//   - Futures: long or short, 1x to 10x, isolated margin, 0.05% fee per fill, liquidation at the
//     0.5% maintenance margin, funding of 0.01% every 8 hours (longs pay shorts).
//   - Market orders fill at the visible price plus half the spread; limit orders, stops and
//     targets fill when a candle's high or low reaches them (at the open if the price gapped past).
//   - Within one candle the order of prices is unknown, so the engine assumes the worst:
//     liquidation, then stop-loss, then take-profit. A position a limit order opens during a candle
//     is checked from the next candle.
// No function here changes its input: each returns a new state.

export const RULES = {
  spot: { fee: 0.001, maxLeverage: 1 },
  futures: { fee: 0.0005, maxLeverage: 10 },
};
export const MAINTENANCE_MARGIN = 0.005;
export const FUNDING_RATE = 0.0001;
export const FUNDING_EVERY_S = 8 * 3600;
export const STOP_REQUIRED_ABOVE = 5;
export const MAX_OPEN = 10;
export const MIN_ORDER_USD = 10;
export const TRAIL_MIN = 0.001;
export const TRAIL_MAX = 0.2;

const r2 = (v) => Math.round(v * 100) / 100;
const fin = (v) => (v === "" || v == null ? null : Number(v));

// A candle is [time (seconds), open, high, low, close].
export const T = 0;
export const O = 1;
export const H = 2;
export const L = 3;
export const C = 4;

export function createReplay({ mode = "spot", startBalance = 10000, spread = 0.0005 } = {}) {
  const m = mode === "futures" ? "futures" : "spot";
  return {
    mode: m,
    fee: RULES[m].fee,
    half: spread / 2,
    startBalance,
    cash: startBalance,
    positions: [],
    orders: [],
    closed: [],
    events: [],
    nextId: 1,
    peakEquity: startBalance,
    maxDrawdown: 0,
    fundingTotal: 0,
  };
}

/** Buy (ask) and sell (bid) prices around a market price. */
export const sidesAt = (s, price) => ({ price, bid: price * (1 - s.half), ask: price * (1 + s.half) });

/** Profit or loss from the price move alone. */
export const movePnl = (p, price) => (p.side === "long" ? p.qty * (price - p.entry) : p.qty * (p.entry - price));

/** The price at which a futures position's margin (after funding) runs out. Spot: none. */
export function liquidationPrice(p) {
  if (p.leverage <= 1 && p.spot) return null;
  const collateral = p.margin - (p.fundingPaid || 0);
  const q = p.qty;
  const price = p.side === "long" ? (q * p.entry - collateral) / (q * (1 - MAINTENANCE_MARGIN)) : (collateral + q * p.entry) / (q * (1 + MAINTENANCE_MARGIN));
  return Math.max(0, price);
}

/** What a position is worth now if closed at `price` (exit side), and its result after fees. */
export function valueAt(s, p, price) {
  const { bid, ask } = sidesAt(s, price);
  const exit = p.side === "long" ? bid : ask;
  const exitFee = p.qty * exit * s.fee;
  const back = Math.max(0, p.margin - (p.fundingPaid || 0) + movePnl(p, exit) - exitFee);
  return { exit, exitFee, back, pnl: back - p.margin - p.entryFee };
}

/** Cash plus what every open position and reserved order is worth at `price`. */
export function equityAt(s, price) {
  return s.cash + s.positions.reduce((t, p) => t + valueAt(s, p, price).back, 0) + s.orders.reduce((t, o) => t + o.reserved, 0);
}

/** Break-even exit price after both fees (and funding so far). */
export function breakEven(s, p) {
  const f = s.fee;
  const extra = p.entryFee + (p.fundingPaid || 0);
  return p.side === "long" ? (p.qty * p.entry + extra) / (p.qty * (1 - f)) : (p.qty * p.entry - extra) / (p.qty * (1 + f));
}

const fail = (s, message) => ({ state: s, error: message });

function checkLevels(s, { side, leverage, entry, sl, tp, margin }) {
  const long = side === "long";
  if (sl != null && (!(sl > 0) || (long ? sl >= entry : sl <= entry))) return `Put the stop-loss ${long ? "below" : "above"} the ${long ? "buy" : "sell"} price`;
  if (tp != null && (!(tp > 0) || (long ? tp <= entry : tp >= entry))) return `Put the take-profit ${long ? "above" : "below"} the ${long ? "buy" : "sell"} price`;
  if (s.mode === "futures") {
    if (leverage > STOP_REQUIRED_ABOVE && sl == null) return `Above ${STOP_REQUIRED_ABOVE}× leverage a stop-loss is required`;
    if (sl != null) {
      const qty = (margin * leverage) / entry;
      const liq = liquidationPrice({ side, qty, entry, margin, fundingPaid: 0, leverage });
      if (long ? sl <= liq : sl >= liq) return `Your stop-loss is past the liquidation price ($${r2(liq)}): move it closer, or lower the leverage`;
    }
  }
  return null;
}

/**
 * Place an order at the current candle. `o`: { side, type: "market" | "limit", amount (USD put in:
 * the cost in spot, the margin in futures), leverage, limitPrice, sl, tp, trailPct (percent) }.
 * Returns { state, error }.
 */
export function placeOrder(s, o, candle) {
  const side = s.mode === "spot" ? "long" : o.side === "short" ? "short" : "long";
  const leverage = s.mode === "spot" ? 1 : Math.round(Number(o.leverage) || 1);
  if (leverage < 1 || leverage > RULES[s.mode].maxLeverage) return fail(s, `Choose 1× to ${RULES[s.mode].maxLeverage}× leverage`);
  const amount = Number(o.amount);
  if (!(amount >= MIN_ORDER_USD)) return fail(s, `The smallest order is $${MIN_ORDER_USD}`);
  if (s.positions.length + s.orders.length >= MAX_OPEN) return fail(s, `You can have ${MAX_OPEN} open positions and orders at once`);
  const sl = fin(o.sl);
  const tp = fin(o.tp);
  const trail = fin(o.trailPct);
  if (trail != null && (!(trail / 100 >= TRAIL_MIN) || trail / 100 > TRAIL_MAX)) return fail(s, "A trailing stop is 0.1% to 20%");
  const price = candle[C];
  const q = sidesAt(s, price);
  const limit = o.type === "limit";
  const entry = limit ? Number(o.limitPrice) : side === "long" ? q.ask : q.bid;
  if (!(entry > 0)) return fail(s, "Enter a price");
  if (limit && (side === "long" ? entry >= q.ask : entry <= q.bid)) return fail(s, side === "long" ? "A limit buy goes below the current price" : "A limit sell goes above the current price");
  const bad = checkLevels(s, { side, leverage, entry, sl, tp, margin: amount });
  if (bad) return fail(s, bad);
  const fee = amount * leverage * s.fee;
  if (amount + fee > s.cash + 1e-9) return fail(s, "Not enough replay balance for this order and its fee");
  const base = { side, leverage, sl, tp, trailPct: trail != null ? trail / 100 : null };
  if (limit) {
    const order = { id: s.nextId, ...base, limitPrice: entry, amount, reserved: amount + fee, placedAt: candle[T] };
    return { state: { ...s, cash: s.cash - order.reserved, orders: [...s.orders, order], nextId: s.nextId + 1, events: [] }, error: null };
  }
  const pos = openPosition(s, base, amount, entry, candle[T]);
  return { state: { ...s, cash: s.cash - amount - pos.entryFee, positions: [...s.positions, pos], nextId: s.nextId + 1, events: [] }, error: null };
}

function openPosition(s, base, amount, fillPrice, time) {
  const qty = (amount * base.leverage) / fillPrice;
  return {
    id: s.nextId,
    side: base.side,
    leverage: base.leverage,
    sl: base.sl,
    tp: base.tp,
    trailPct: base.trailPct,
    spot: s.mode === "spot",
    qty,
    entry: fillPrice,
    margin: amount,
    entryFee: amount * base.leverage * s.fee,
    fundingPaid: 0,
    peak: fillPrice, // best exit price so far, for a trailing stop
    openedAt: time,
  };
}

function closeRecord(s, p, exit, back, reason, time) {
  const exitFee = reason === "liquidation" ? 0 : p.qty * exit * s.fee;
  return {
    id: p.id,
    side: p.side,
    leverage: p.leverage,
    quantity: p.qty,
    entryPrice: p.entry,
    exitPrice: exit,
    profitLoss: r2(back - p.margin - p.entryFee),
    fees: r2(p.entryFee + exitFee),
    funding: r2(p.fundingPaid || 0),
    reason,
    openedAt: p.openedAt,
    closedAt: time,
  };
}

/** Close a position at the market (`price` is the visible price). */
export function closePosition(s, id, price, time, reason = "manual") {
  const p = s.positions.find((x) => x.id === id);
  if (!p) return fail(s, "That position is already closed");
  const v = valueAt(s, p, price);
  const rec = closeRecord(s, p, v.exit, v.back, reason, time);
  return { state: { ...s, cash: s.cash + v.back, positions: s.positions.filter((x) => x.id !== id), closed: [rec, ...s.closed], events: [] }, error: null };
}

export function cancelOrder(s, id) {
  const o = s.orders.find((x) => x.id === id);
  if (!o) return fail(s, "That order is gone");
  return { state: { ...s, cash: s.cash + o.reserved, orders: s.orders.filter((x) => x.id !== id), events: [] }, error: null };
}

/** Change a position's stop-loss, take-profit or trailing stop (percent). */
export function setLevels(s, id, { sl, tp, trailPct }, price) {
  const p = s.positions.find((x) => x.id === id);
  if (!p) return fail(s, "That position is already closed");
  const nsl = fin(sl);
  const ntp = fin(tp);
  const trail = fin(trailPct);
  if (trail != null && (!(trail / 100 >= TRAIL_MIN) || trail / 100 > TRAIL_MAX)) return fail(s, "A trailing stop is 0.1% to 20%");
  const { bid, ask } = sidesAt(s, price);
  const now = p.side === "long" ? bid : ask;
  const long = p.side === "long";
  if (nsl != null && (!(nsl > 0) || (long ? nsl >= now : nsl <= now))) return fail(s, `Put the stop-loss ${long ? "below" : "above"} the current price`);
  if (ntp != null && (!(ntp > 0) || (long ? ntp <= now : ntp >= now))) return fail(s, `Put the take-profit ${long ? "above" : "below"} the current price`);
  if (s.mode === "futures") {
    if (p.leverage > STOP_REQUIRED_ABOVE && nsl == null) return fail(s, `Above ${STOP_REQUIRED_ABOVE}× leverage a stop-loss is required`);
    const liq = liquidationPrice(p);
    if (nsl != null && (long ? nsl <= liq : nsl >= liq)) return fail(s, `Your stop-loss is past the liquidation price ($${r2(liq)})`);
  }
  const next = { ...p, sl: nsl, tp: ntp, trailPct: trail != null ? trail / 100 : null, peak: trail != null && !p.trailPct ? now : p.peak };
  return { state: { ...s, positions: s.positions.map((x) => (x.id === id ? next : x)), events: [] }, error: null };
}

/** The stop a trailing position has now: the best exit price so far, less the trail; it only tightens. */
export function trailedStop(p) {
  if (!p.trailPct) return p.sl;
  const t = p.side === "long" ? p.peak * (1 - p.trailPct) : p.peak * (1 + p.trailPct);
  if (p.sl == null) return t;
  return p.side === "long" ? Math.max(p.sl, t) : Math.min(p.sl, t);
}

/** Move the replay forward by one candle: fills, funding, liquidations, stops, targets. */
export function step(s0, candle) {
  const s = { ...s0, events: [] };
  const [t, o, h, l, c] = candle;
  const half = s.half;
  let cash = s.cash;
  const closed = [];
  const events = [];

  // Funding at 00:00, 08:00 and 16:00 UTC.
  let positions = s.positions.map((p) => ({ ...p }));
  let fundingTotal = s.fundingTotal;
  if (s.mode === "futures" && t % FUNDING_EVERY_S === 0) {
    for (const p of positions) {
      const amt = p.qty * o * FUNDING_RATE;
      p.fundingPaid += p.side === "long" ? amt : -amt;
      fundingTotal += p.side === "long" ? amt : -amt;
    }
    if (positions.length) events.push({ kind: "funding", text: "Funding paid" });
  }

  // Positions already open before this candle: liquidation, then stop, then target.
  const keep = [];
  for (const p of positions) {
    const long = p.side === "long";
    const lowExit = long ? l * (1 - half) : h * (1 + half); // worst exit price in the candle
    const highExit = long ? h * (1 - half) : l * (1 + half); // best exit price in the candle
    const openExit = long ? o * (1 - half) : o * (1 + half);
    const liq = p.spot ? null : liquidationPrice(p);
    const stop = trailedStop(p);
    let hit = null;
    if (liq != null && (long ? l <= liq : h >= liq)) hit = { reason: "liquidation", exit: liq };
    else if (stop != null && (long ? lowExit <= stop : lowExit >= stop)) hit = { reason: p.trailPct && stop !== p.sl ? "trailing-stop" : "stop-loss", exit: long ? Math.min(stop, openExit) : Math.max(stop, openExit) };
    else if (p.tp != null && (long ? highExit >= p.tp : highExit <= p.tp)) hit = { reason: "take-profit", exit: long ? Math.max(p.tp, openExit) : Math.min(p.tp, openExit) };
    if (hit) {
      const fee = hit.reason === "liquidation" ? 0 : p.qty * hit.exit * s.fee;
      const back = hit.reason === "liquidation" ? 0 : Math.max(0, p.margin - p.fundingPaid + movePnl(p, hit.exit) - fee);
      cash += back;
      const rec = closeRecord(s, p, hit.exit, back, hit.reason, t);
      closed.push(rec);
      events.push({ kind: hit.reason, text: `${hit.reason === "liquidation" ? "Liquidated" : hit.reason === "take-profit" ? "Take-profit hit" : hit.reason === "trailing-stop" ? "Trailing stop hit" : "Stop-loss hit"}: ${rec.profitLoss >= 0 ? "+" : "-"}$${Math.abs(rec.profitLoss).toFixed(2)}` });
      continue;
    }
    // Still open: the trailing stop follows the best exit price of this candle.
    if (p.trailPct) p.peak = long ? Math.max(p.peak, highExit) : Math.min(p.peak, highExit);
    keep.push(p);
  }
  positions = keep;

  // Limit orders placed before this candle. A position a limit order opens here is checked
  // from the next candle.
  const orders = [];
  for (const ord of s.orders) {
    if (ord.placedAt >= t) {
      orders.push(ord);
      continue;
    }
    const long = ord.side === "long";
    const reached = long ? l * (1 + half) <= ord.limitPrice : h * (1 - half) >= ord.limitPrice;
    if (!reached) {
      orders.push(ord);
      continue;
    }
    const fill = long ? Math.min(ord.limitPrice, o * (1 + half)) : Math.max(ord.limitPrice, o * (1 - half));
    const pos = { ...openPosition(s, ord, ord.amount, fill, t), id: ord.id };
    cash += ord.reserved - ord.amount - pos.entryFee;
    positions.push(pos);
    events.push({ kind: "fill", text: `Limit ${long ? "buy" : "sell"} filled at $${fill.toFixed(2)}` });
  }
  const next = { ...s, cash, positions, orders, closed: [...closed.reverse(), ...s.closed], events, fundingTotal };
  const eq = equityAt(next, c);
  const peakEquity = Math.max(s.peakEquity, eq);
  const dd = peakEquity > 0 ? (peakEquity - eq) / peakEquity : 0;
  return { ...next, peakEquity, maxDrawdown: Math.max(s.maxDrawdown, dd) };
}

/** End the replay: cancel orders and close every position at the last price. */
export function finish(s0, candle) {
  let s = s0;
  for (const o of s.orders) s = cancelOrder(s, o.id).state;
  for (const p of s.positions) s = closePosition(s, p.id, candle[C], candle[T], "end").state;
  return { ...s, events: [] };
}

/** The replay's results, for the end screen and for saving. */
export function summary(s) {
  const trades = s.closed;
  const wins = trades.filter((t) => t.profitLoss > 0);
  const losses = trades.filter((t) => t.profitLoss < 0);
  const sum = (a) => a.reduce((x, t) => x + t.profitLoss, 0);
  const endBalance = r2(s.cash);
  return {
    startBalance: s.startBalance,
    endBalance,
    result: r2(endBalance - s.startBalance),
    resultPct: s.startBalance ? ((endBalance - s.startBalance) / s.startBalance) * 100 : 0,
    trades: trades.length,
    wins: wins.length,
    winRate: trades.length ? (wins.length / trades.length) * 100 : null,
    avgWin: wins.length ? sum(wins) / wins.length : null,
    avgLoss: losses.length ? sum(losses) / losses.length : null,
    fees: r2(trades.reduce((x, t) => x + t.fees, 0)),
    funding: r2(trades.reduce((x, t) => x + t.funding, 0)),
    liquidations: trades.filter((t) => t.reason === "liquidation").length,
    maxDrawdownPct: s.maxDrawdown * 100,
  };
}

/** Group 1-minute candles into bigger ones (seconds per bar), oldest first, for the chart. */
export function aggregate(rows, seconds) {
  if (seconds <= 60) return rows.map((r) => ({ time: r[T], open: r[O], high: r[H], low: r[L], close: r[C] }));
  const out = [];
  for (const r of rows) {
    const t = Math.floor(r[T] / seconds) * seconds;
    const last = out[out.length - 1];
    if (last && last.time === t) {
      if (r[H] > last.high) last.high = r[H];
      if (r[L] < last.low) last.low = r[L];
      last.close = r[C];
    } else out.push({ time: t, open: r[O], high: r[H], low: r[L], close: r[C] });
  }
  return out;
}
