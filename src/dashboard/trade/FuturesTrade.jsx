// src/dashboard/trade/FuturesTrade.jsx
// The practice futures terminal: USDT perpetual futures with isolated margin, priced and settled
// on the server (bitcoin-backend/services/futuresTrading.js). Long or short with 1x-10x
// leverage; liquidation when a position's margin runs out; funding every 8 hours; 0.05% fee per
// fill. A separate practice balance from spot. Practice money: it isn't money.
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, BookOpen, Calculator, ChartColumn, LogOut, NotebookPen, Rewind, RotateCcw, Target, X } from "lucide-react";
import api from "../../utils/axiosInstance";
import { useTheme } from "../../contexts/ThemeContext";
import { errText, feesOf, fundingOf, money, num, priceFmt, qtyFmt, signed, sizeLabel, useQuotes, when } from "./terminalUtils";
import { CloseDialog, JournalDialog, StatsPanel, TrailTag } from "./TerminalParts";
import TradeChart from "./TradeChart";

const BASE = "/api/practice/futures";
const REASONS = { manual: "Closed", "stop-loss": "Stop-loss", "trailing-stop": "Trailing stop", "take-profit": "Take-profit", liquidation: "Liquidated" };
const TABS = [["positions", "Positions"], ["orders", "Orders"], ["history", "History"], ["stats", "Stats"]];
const LEVERAGES = [1, 2, 3, 5, 10];

/** Liquidation price for a new position (no funding yet). */
const liqOf = (side, entry, lev, mm) => (side === "long" ? (entry * (1 - 1 / lev)) / (1 - mm) : (entry * (1 + 1 / lev)) / (1 + mm));
/** Close price that covers both fees. */
const breakEvenOf = (side, entry, fee) => (side === "long" ? (entry * (1 + fee)) / (1 - fee) : (entry * (1 - fee)) / (1 + fee));
const sideTag = (p) => <span className={`pt-side ${p.side}`}>{p.side === "long" ? "Long" : "Short"} {p.leverage}×</span>;
const coinOf = (label) => (label || "").split("/")[0];

function countdown(at) {
  const ms = new Date(at).getTime() - Date.now();
  if (!(ms > 0)) return "now";
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  return h ? `${h}h ${m}m` : `${m}m`;
}

function LevelsDialog({ position, onClose, onSaved }) {
  const [sl, setSl] = useState(position.stopLoss ?? "");
  const [tp, setTp] = useState(position.takeProfit ?? "");
  const [trail, setTrail] = useState(position.trailPct ? String(+(position.trailPct * 100).toFixed(2)) : "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.put(`${BASE}/positions/${position._id}`, { stopLoss: sl === "" ? null : Number(sl), takeProfit: tp === "" ? null : Number(tp), trailPct: trail === "" ? null : Number(trail) });
      onSaved();
    } catch (err) {
      setError(errText(err, "Couldn't save."));
    } finally {
      setBusy(false);
    }
  };
  const long = position.side === "long";
  return (
    <div className="pt-modal" role="dialog" aria-modal="true" aria-labelledby="ft-levels-title">
      <button type="button" className="pt-backdrop" onClick={onClose} aria-label="Close" />
      <form className="pt-sheet" onSubmit={save}>
        <div className="pt-sheet-head"><h3 id="ft-levels-title">Stop-loss and take-profit</h3><button type="button" className="pt-x" onClick={onClose} aria-label="Close"><X size={18} /></button></div>
        <p className="pt-muted">
          {position.pair} {long ? "long" : "short"} {position.leverage}× · entry ${priceFmt(position.entryPrice)} · liquidation ${priceFmt(position.liquidationPrice)}.
          {long ? " The stop goes below the price, the target above." : " The stop goes above the price, the target below."}
          {position.leverage > 5 ? " Above 5× the stop can be moved but not removed." : " Leave a box empty to remove it."}
        </p>
        <label className="pt-field"><span>Stop-loss price</span><input type="number" step="any" min="0" value={sl} onChange={(e) => setSl(e.target.value)} /></label>
        <label className="pt-field"><span>Take-profit price</span><input type="number" step="any" min="0" value={tp} onChange={(e) => setTp(e.target.value)} /></label>
        <label className="pt-field">
          <span>Trailing stop, % from the best price (optional)</span>
          <input type="number" step="any" min="0.1" max="20" placeholder="e.g. 2" value={trail} onChange={(e) => setTrail(e.target.value)} />
        </label>
        <p className="pt-muted">A trailing stop follows the price {long ? "up" : "down"} by this distance and never moves back. Empty the box to stop trailing; the stop stays where it got to.</p>
        {error && <p className="pt-error" role="alert">{error}</p>}
        <button type="submit" className="pt-btn primary" disabled={busy}>{busy ? "Saving…" : "Save"}</button>
      </form>
    </div>
  );
}

export default function FuturesTrade({ switcher }) {
  const navigate = useNavigate();
  const { theme } = useTheme();
  const [account, setAccount] = useState(null);
  const [positions, setPositions] = useState([]);
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState(null);
  const [pair, setPair] = useState("BTCUSDT");
  const [tab, setTab] = useState("positions");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState({ ok: "", err: "" });
  const [dialog, setDialog] = useState(null); // { kind: "levels" | "journal" | "close", position }
  const [form, setForm] = useState({ type: "market", side: "long", leverage: 2, margin: "", limit: "", sl: "", tp: "", trail: "", note: "", riskMode: false, riskPct: "1" });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  const loadAll = useCallback(async () => {
    try {
      const [a, p, o, s] = await Promise.all([api.get(`${BASE}/account`), api.get(`${BASE}/positions`), api.get(`${BASE}/orders`), api.get(`${BASE}/stats`)]);
      setAccount(a.data);
      setPositions(p.data.positions || []);
      setOrders(o.data.orders || []);
      setStats(s.data);
    } catch (err) {
      setMessage({ ok: "", err: errText(err, "Practice futures couldn't load. Check your connection.") });
    }
  }, []);
  useEffect(() => {
    loadAll();
    // Liquidations, stops, targets, limit orders and funding happen on the server: refresh to show them.
    const t = setInterval(() => document.visibilityState === "visible" && loadAll(), 10000);
    return () => clearInterval(t);
  }, [loadAll]);

  const open = useMemo(() => positions.filter((p) => p.status === "open"), [positions]);
  const closed = useMemo(() => positions.filter((p) => p.status === "closed"), [positions]);
  const pending = useMemo(() => orders.filter((o) => o.status === "open"), [orders]);
  const quotes = useQuotes([pair, ...open.map((p) => p.pair), ...pending.map((o) => o.pair)]);
  const q = quotes[pair];
  const fee = num(account?.fee, 0.0005);
  const mm = num(account?.maintenanceMargin, 0.005);
  const maxLev = num(account?.maxLeverage, 10);
  const stopAbove = num(account?.stopRequiredAbove, 5);
  const pairMeta = (account?.pairs || []).find((p) => p.symbol === pair) || { label: pair, name: "" };
  const coin = coinOf(pairMeta.label);

  // An open position at current prices: longs close at the sell price, shorts at the buy price.
  const markOf = (p) => {
    const quote = quotes[p.pair];
    if (!quote) return null;
    const exit = p.side === "long" ? quote.bid : quote.ask;
    const move = p.side === "long" ? p.quantity * (exit - p.entryPrice) : p.quantity * (p.entryPrice - exit);
    const pl = move - (p.fundingPaid || 0) - p.quantity * exit * fee - (p.entryFee || 0);
    const liqGap = p.liquidationPrice ? Math.abs(quote.price - p.liquidationPrice) / quote.price : null;
    // `pl` is the part still open; `total` adds what earlier partial closes made.
    return { exit, move, pl, total: pl + (p.realizedPnl || 0), roe: (pl / p.margin) * 100, liqGap };
  };
  const inPositions = open.reduce((s, p) => s + p.margin - (p.fundingPaid || 0) + (markOf(p)?.move ?? 0), 0);
  const equity = num(account?.balance) + inPositions + num(account?.inOrders);

  // Order ticket (estimates; the server prices the fill).
  const long = form.side === "long";
  const lev = Math.min(Math.max(1, Math.round(num(form.leverage, 2))), maxLev);
  const entry = form.type === "limit" ? num(form.limit) : num(long ? q?.ask : q?.bid);
  const trail = num(form.trail, null);
  const fixedStop = num(form.sl, null);
  // A trailing stop starts its distance from the entry; with a fixed stop too, the tighter one counts.
  const trailStop = trail && entry ? entry * (long ? 1 - trail / 100 : 1 + trail / 100) : null;
  const stop = trailStop && fixedStop ? (long ? Math.max(trailStop, fixedStop) : Math.min(trailStop, fixedStop)) : trailStop || fixedStop;
  const target = num(form.tp, null);
  const stopOk = stop && entry && (long ? stop < entry : stop > entry);
  const targetOk = target && entry && (long ? target > entry : target < entry);
  const riskShare = stopOk ? lev * (Math.abs(entry - stop) / entry + 2 * fee) : null; // loss at the stop per $1 of margin
  const riskMargin = form.riskMode && riskShare ? (equity * num(form.riskPct)) / 100 / riskShare : null;
  const margin = form.riskMode ? riskMargin : num(form.margin);
  const size = margin ? margin * lev : 0;
  const quantity = size && entry ? size / entry : 0;
  const openFee = size * fee;
  const liq = entry ? liqOf(form.side, entry, lev, mm) : null;
  const liqPct = liq ? (Math.abs(entry - liq) / entry) * 100 : null;
  const breakEven = entry ? breakEvenOf(form.side, entry, fee) : null;
  const riskUsd = quantity && stopOk ? quantity * Math.abs(entry - stop) + openFee + quantity * stop * fee : null;
  const rewardUsd = quantity && targetOk ? quantity * Math.abs(target - entry) - openFee - quantity * target * fee : null;
  const rr = riskUsd && rewardUsd ? rewardUsd / riskUsd : null;
  const funding = size * num(account?.fundingRate, 0.0001);
  const stopPastLiq = Boolean(stopOk && liq && (long ? stop <= liq : stop >= liq));
  const needsStop = lev > stopAbove && !stop;
  const targetInsideFees = Boolean(targetOk && breakEven && (long ? target < breakEven : target > breakEven));

  const pick = (p) => {
    setPair(p);
    setForm((f) => ({ ...f, limit: "", sl: "", tp: "" }));
  };

  // Lines on the chart: this coin's open positions and orders, and the order being written.
  const lines = useMemo(() => {
    const out = [];
    for (const p of open.filter((x) => x.pair === pair)) {
      const tag = `${p.side === "long" ? "Long" : "Short"} ${p.leverage}×`;
      out.push({ id: `entry:${p._id}`, price: p.entryPrice, kind: "entry", title: tag });
      out.push({ id: `liq:${p._id}`, price: p.liquidationPrice, kind: "liq", title: "Liquidation" });
      if (p.stopLoss) out.push({ id: `stop:${p._id}`, price: p.stopLoss, kind: "stop", title: p.trailPct ? "Trailing stop" : "Stop", draggable: true });
      if (p.takeProfit) out.push({ id: `target:${p._id}`, price: p.takeProfit, kind: "target", title: "Target", draggable: true });
    }
    for (const o of pending.filter((x) => x.pair === pair)) out.push({ id: `order:${o._id}`, price: o.limitPrice, kind: "order", title: `${o.side === "long" ? "Long" : "Short"} limit` });
    if (form.type === "limit" && num(form.limit)) out.push({ id: "draft:limit", price: num(form.limit), kind: "order", title: "New limit", draggable: true, draft: true });
    if (fixedStop) out.push({ id: "draft:sl", price: fixedStop, kind: "stop", title: "New stop", draggable: true, draft: true });
    else if (trailStop) out.push({ id: "draft:trail", price: trailStop, kind: "stop", title: "New trailing stop", draft: true });
    if (target) out.push({ id: "draft:tp", price: target, kind: "target", title: "New target", draggable: true, draft: true });
    if (size && liq) out.push({ id: "draft:liq", price: liq, kind: "liq", title: "New liquidation", draft: true });
    return out;
  }, [open, pending, pair, form.type, form.limit, fixedStop, trailStop, target, size, liq]);

  // A line was dragged on the chart: move the order being written, or save the position's level.
  const dragLine = async (id, price) => {
    const [what, key] = id.split(":");
    if (what === "draft") {
      const field = { limit: "limit", sl: "sl", tp: "tp" }[key];
      if (field) setForm((f) => ({ ...f, [field]: String(price) }));
      return;
    }
    const field = what === "stop" ? "stopLoss" : what === "target" ? "takeProfit" : null;
    if (!field) return;
    setPositions((list) => list.map((p) => (p._id === key ? { ...p, [field]: price } : p)));
    try {
      await api.put(`${BASE}/positions/${key}`, { [field]: price });
      setMessage({ ok: `${field === "stopLoss" ? "Stop-loss" : "Take-profit"} moved to $${priceFmt(price)}.`, err: "" });
    } catch (err) {
      setMessage({ ok: "", err: errText(err, "Couldn't move it.") });
    }
    loadAll();
  };
  const fillPct = (pct) => setForm((f) => ({ ...f, riskMode: false, margin: String(Math.floor(((num(account?.balance) * pct) / (1 + lev * fee)) * 100) / 100) }));

  const placeOrder = async (e) => {
    e.preventDefault();
    if (!margin || margin < num(account?.minMargin, 10)) return setMessage({ ok: "", err: `Enter a margin of at least $${account?.minMargin || 10}.` });
    if (needsStop) return setMessage({ ok: "", err: `Above ${stopAbove}× leverage a stop-loss is required.` });
    setBusy(true);
    setMessage({ ok: "", err: "" });
    try {
      await api.post(`${BASE}/orders`, {
        pair,
        side: form.side,
        type: form.type,
        leverage: lev,
        margin: Math.floor(margin * 100) / 100,
        ...(form.type === "limit" ? { limitPrice: num(form.limit) } : {}),
        ...(form.sl ? { stopLoss: num(form.sl) } : {}),
        ...(form.tp ? { takeProfit: num(form.tp) } : {}),
        ...(form.trail ? { trailPct: num(form.trail) } : {}),
        note: form.note,
      });
      setMessage({ ok: form.type === "limit" ? `Limit order placed. It opens a ${form.side} when the price reaches it.` : `Opened a ${lev}× ${form.side} on ${coin}.`, err: "" });
      setForm((f) => ({ ...f, margin: "", limit: "", sl: "", tp: "", trail: "", note: "" }));
      setTab(form.type === "limit" ? "orders" : "positions");
      await loadAll();
    } catch (err) {
      setMessage({ ok: "", err: errText(err, "The order couldn't be placed.") });
    } finally {
      setBusy(false);
    }
  };

  const close = async (p, percent) => {
    await api.put(`${BASE}/positions/${p._id}/close`, percent < 100 ? { percent } : {});
    setDialog(null);
    setMessage({ ok: percent < 100 ? `Closed ${percent}% of your ${p.pair} ${p.side}.` : `Closed your ${p.pair} ${p.side}.`, err: "" });
    await loadAll();
  };
  // What closing a share of a position gives back now, and its result after fees.
  const closeEstimate = (p) => (share) => {
    const m = markOf(p);
    if (!m) return null;
    const value = share * (p.margin - (p.fundingPaid || 0) + m.move - p.quantity * m.exit * fee);
    return { value, pl: value - share * (p.margin + (p.entryFee || 0)) };
  };
  const cancel = async (o) => {
    try {
      await api.post(`${BASE}/orders/${o._id}/cancel`, {});
      await loadAll();
    } catch (err) {
      setMessage({ ok: "", err: errText(err, "Couldn't cancel.") });
    }
  };
  const reset = async (n) => {
    if (!window.confirm(`Start your futures balance again at ${sizeLabel(n)}? Pending orders are cancelled; your history stays.`)) return;
    try {
      await api.post(`${BASE}/account/reset`, { size: n });
      await loadAll();
    } catch (err) {
      setMessage({ ok: "", err: errText(err, "Couldn't reset the balance.") });
    }
  };

  const sinceReset = stats?.stats?.netProfit ?? 0;
  const counts = { positions: open.length, orders: pending.length };
  const s = stats?.stats;
  const extraStats = s
    ? [
        ["Liquidations", s.liquidations, "Positions that lost their whole margin"],
        ["Funding", signed(-(s.fundingPaid || 0)), "Paid (−) or received (+) in funding"],
        ["Longs / shorts", `${s.longs} / ${s.shorts}`, "Closed positions by side"],
      ]
    : [];

  return (
    <div className="pt">
      <header className="pt-bar">
        <div className="pt-market">
          <span className="pt-badge">Practice</span>
          {switcher}
          <select aria-label="Coin" value={pair} onChange={(e) => pick(e.target.value)}>
            {(account?.pairs || [{ symbol: "BTCUSDT", label: "BTC/USDT" }]).map((p) => <option key={p.symbol} value={p.symbol}>{p.label} perpetual</option>)}
          </select>
          <div className="pt-quote">
            <strong>{q ? `$${priceFmt(q.price)}` : "…"}</strong>
            {q && <small>Buy ${priceFmt(q.ask)} · Sell ${priceFmt(q.bid)}</small>}
          </div>
        </div>
        <div className="pt-figures">
          <div><small>Equity</small><b>${money(equity)}</b></div>
          <div><small>Available</small><b>${money(account?.balance)}</b></div>
          <div><small>Since reset</small><b className={sinceReset >= 0 ? "pt-up" : "pt-down"}>{signed(sinceReset)}</b></div>
          {account?.nextFundingAt && <div title="Longs pay shorts 0.01% of the position value every 8 hours"><small>Funding</small><b>in {countdown(account.nextFundingAt)}</b></div>}
        </div>
        <div className="pt-actions">
          {account?.sizes && (
            <label className="pt-reset">
              <RotateCcw size={14} aria-hidden="true" />
              <select aria-label="Start the futures balance again at" value="" onChange={(e) => e.target.value && reset(Number(e.target.value))} disabled={open.length > 0}>
                <option value="">Reset balance</option>
                {account.sizes.map((n) => <option key={n} value={n}>{sizeLabel(n)}</option>)}
              </select>
            </label>
          )}
          <button type="button" className="pt-icon" onClick={() => navigate("/dashboard/trade/analytics")} aria-label="Advanced Analytics: what works in your trading"><ChartColumn size={16} aria-hidden="true" /><span>Analytics</span></button>
          <button type="button" className="pt-icon" onClick={() => navigate("/dashboard/trade/replay")} aria-label="Market Replay: trade a past day"><Rewind size={16} aria-hidden="true" /><span>Replay</span></button>
          <button type="button" className="pt-icon" onClick={() => navigate("/dashboard/overview")} aria-label="Exit practice trading"><LogOut size={16} aria-hidden="true" /><span>Exit</span></button>
        </div>
      </header>

      <div className="pt-main">
        <TradeChart pair={pair} label={pairMeta.label} theme={theme} lines={lines} price={q?.price} onDrag={dragLine} />

        <form className="pt-ticket" onSubmit={placeOrder} aria-label="Futures order">
          <div className="pt-sides" role="radiogroup" aria-label="Direction">
            <button type="button" role="radio" aria-checked={long} className={`long ${long ? "on" : ""}`} onClick={() => setForm((f) => ({ ...f, side: "long", sl: "", tp: "" }))}>Long<small>Profit if it rises</small></button>
            <button type="button" role="radio" aria-checked={!long} className={`short ${!long ? "on" : ""}`} onClick={() => setForm((f) => ({ ...f, side: "short", sl: "", tp: "" }))}>Short<small>Profit if it falls</small></button>
          </div>

          <div className="pt-seg" role="tablist" aria-label="Order type">
            {[["market", "Market"], ["limit", "Limit"]].map(([k, l]) => (
              <button key={k} type="button" role="tab" aria-selected={form.type === k} className={form.type === k ? "on" : ""} onClick={() => setForm((f) => ({ ...f, type: k }))}>{l}</button>
            ))}
          </div>

          {form.type === "limit" && (
            <label className="pt-field">
              <span>{long ? "Open the long when the price falls to" : "Open the short when the price rises to"}</span>
              <input type="number" step="any" min="0" placeholder={q ? priceFmt(q.price * (long ? 0.99 : 1.01)).replace(/,/g, "") : ""} value={form.limit} onChange={set("limit")} required />
            </label>
          )}

          <div className="pt-lev">
            <div className="pt-amount-head"><span>Leverage</span><b className={lev > stopAbove ? "pt-down" : ""}>{lev}×</b></div>
            <input type="range" min="1" max={maxLev} step="1" value={lev} onChange={set("leverage")} aria-label="Leverage" />
            <div className="pt-chips">
              {LEVERAGES.filter((l) => l <= maxLev).map((l) => <button key={l} type="button" className={lev === l ? "on" : ""} onClick={() => setForm((f) => ({ ...f, leverage: l }))}>{l}×</button>)}
            </div>
          </div>

          <div className="pt-amount-head">
            <span>Margin (USD)</span>
            <label className="pt-risk-toggle"><input type="checkbox" checked={form.riskMode} onChange={set("riskMode")} /> <Calculator size={13} aria-hidden="true" /> Size from risk</label>
          </div>
          {form.riskMode ? (
            <div className="pt-risk">
              <div className="pt-chips">
                {["0.5", "1", "2"].map((p) => <button key={p} type="button" className={form.riskPct === p ? "on" : ""} onClick={() => setForm((f) => ({ ...f, riskPct: p }))}>Risk {p}%</button>)}
              </div>
              <p className="pt-muted">{riskMargin ? <>Uses <b>${money(riskMargin)}</b> of margin so that hitting your stop loses {form.riskPct}% of your equity (${money((equity * num(form.riskPct)) / 100)}).</> : `Set a stop-loss ${long ? "below" : "above"} the price to size from risk.`}</p>
            </div>
          ) : (
            <>
              <input className="pt-input" type="number" step="any" min="0" placeholder="0.00" value={form.margin} onChange={set("margin")} aria-label="Margin in US dollars" />
              <div className="pt-chips">
                {[0.1, 0.25, 0.5, 1].map((p) => <button key={p} type="button" onClick={() => fillPct(p)}>{p * 100}%</button>)}
              </div>
            </>
          )}

          <div className="pt-levels">
            <label className="pt-field"><span>Stop-loss{lev > stopAbove ? " (required)" : ""}</span><input type="number" step="any" min="0" placeholder={lev > stopAbove && !trail ? "Required" : "Optional"} value={form.sl} onChange={set("sl")} /></label>
            <label className="pt-field"><span>Take-profit</span><input type="number" step="any" min="0" placeholder="Optional" value={form.tp} onChange={set("tp")} /></label>
          </div>

          <label className="pt-trail-row">
            <span>Trailing stop</span>
            <input className="pt-input" type="number" step="any" min="0.1" max="20" placeholder="Optional: % from the best price" value={form.trail} onChange={set("trail")} aria-label="Trailing stop distance in percent" />
          </label>

          <dl className="pt-summary">
            <div><dt>Entry price</dt><dd>{entry ? `$${priceFmt(entry)}` : "–"}</dd></div>
            <div><dt>Position size</dt><dd>{size ? `$${money(size)} · ${qtyFmt(quantity)} ${coin}` : "–"}</dd></div>
            <div><dt>Fee to open (0.05%)</dt><dd>{openFee ? `$${money(openFee)}` : "–"}</dd></div>
            <div className="pt-liq"><dt>Liquidation price</dt><dd>{liq ? `$${priceFmt(liq)} (${long ? "−" : "+"}${liqPct.toFixed(1)}%)` : "–"}</dd></div>
            <div className="pt-be"><dt>Break-even after fees</dt><dd>{breakEven ? `$${priceFmt(breakEven)}` : "–"}</dd></div>
            <div><dt>Risk to stop</dt><dd className="pt-down">{riskUsd ? `-$${money(riskUsd)}` : "No stop"}</dd></div>
            <div><dt>Reward at target</dt><dd className="pt-up">{rewardUsd ? `+$${money(rewardUsd)}` : "No target"}</dd></div>
            <div><dt>Risk : reward</dt><dd className={rr != null && rr < 1 ? "pt-down" : ""}>{rr ? `1 : ${rr.toFixed(2)}` : "–"}</dd></div>
            <div><dt>Funding every 8h</dt><dd>{funding ? `${long ? "Pay" : "Receive"} ~$${money(funding)}` : "–"}</dd></div>
          </dl>
          {lev > stopAbove && <p className="pt-warn"><AlertTriangle size={13} aria-hidden="true" /> At {lev}× a {liqPct ? liqPct.toFixed(1) : (100 / lev).toFixed(1)}% move against you loses your whole margin. A stop-loss or trailing stop is required.</p>}
          {stopPastLiq && <p className="pt-warn">Your stop-loss is past the liquidation price: you'd be liquidated first. Move it closer or lower the leverage.</p>}
          {targetInsideFees && <p className="pt-warn">Your take-profit doesn't cover the fees: it would close at a loss.</p>}

          <label className="pt-field"><span><NotebookPen size={13} aria-hidden="true" /> Why this trade? (journal, your mentor can read it)</span><textarea rows={2} maxLength={1000} value={form.note} onChange={set("note")} placeholder="Setup, reason, plan" /></label>

          {message.err && <p className="pt-error" role="alert">{message.err}</p>}
          {message.ok && <p className="pt-ok">{message.ok}</p>}
          <button type="submit" className={`pt-buy ${long ? "" : "short"}`} disabled={busy || !q}>
            {busy ? "Placing…" : `${form.type === "limit" ? "Place limit " : "Open "}${form.side} ${coin} ${lev}×`}
          </button>
          <p className="pt-fine">Practice money at real prices, in a separate futures balance: it isn't money and can't be deposited, withdrawn or bought. Leverage multiplies losses as well as gains; a liquidated position loses its whole margin. Fills pay a 0.05% fee and a small spread; longs pay shorts funding every 8 hours.</p>
        </form>
      </div>

      <section className="pt-book" aria-label="Your futures trading">
        <div className="pt-tabs" role="tablist">
          {TABS.map(([k, l]) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>
              {l}{counts[k] ? <span className="pt-count">{counts[k]}</span> : null}
            </button>
          ))}
        </div>

        {tab === "positions" && (
          open.length ? (
            <div className="pt-table-wrap">
              <table className="pt-table">
                <thead><tr><th>Coin</th><th className="r">Size</th><th className="r">Entry</th><th className="r">Close price</th><th className="r">Liquidation</th><th className="r">Margin</th><th className="r">P/L after fees</th><th>Stop / target</th><th /></tr></thead>
                <tbody>
                  {open.map((p) => {
                    const m = markOf(p);
                    return (
                      <tr key={p._id}>
                        <td data-label="Coin"><b>{p.pair}</b> {sideTag(p)}</td>
                        <td className="r" data-label="Size">${money(p.size)}<small className="pt-togo">{qtyFmt(p.quantity)}{p.partials?.length ? ` · ${p.partials.length} part${p.partials.length > 1 ? "s" : ""} closed` : ""}</small></td>
                        <td className="r" data-label="Entry">${priceFmt(p.entryPrice)}</td>
                        <td className="r" data-label="Close price">{m ? `$${priceFmt(m.exit)}` : "–"}</td>
                        <td className={`r ${m?.liqGap != null && m.liqGap < 0.02 ? "pt-down" : ""}`} data-label="Liquidation">
                          ${priceFmt(p.liquidationPrice)}{m?.liqGap != null && <small className="pt-togo">{(m.liqGap * 100).toFixed(1)}% away</small>}
                        </td>
                        <td className="r" data-label="Margin" title={p.fundingPaid ? `Funding so far: ${signed(-p.fundingPaid)}` : undefined}>
                          ${money(p.margin)}{p.fundingPaid ? <small className="pt-togo">Funding {signed(-p.fundingPaid)}</small> : null}
                        </td>
                        <td className={`r ${m ? (m.total >= 0 ? "pt-up" : "pt-down") : ""}`} data-label="P/L">
                          {m ? <>{signed(m.total)}<small className="pt-togo">{p.realizedPnl ? `${signed(p.realizedPnl)} taken` : `${m.roe >= 0 ? "+" : ""}${m.roe.toFixed(1)}% of margin`}</small></> : "–"}
                        </td>
                        <td data-label="Stop / target">
                          <button type="button" className="pt-link" onClick={() => setDialog({ kind: "levels", position: p })}>
                            <Target size={13} aria-hidden="true" /> {p.stopLoss ? `$${priceFmt(p.stopLoss)}` : "No stop"} / {p.takeProfit ? `$${priceFmt(p.takeProfit)}` : "No target"}
                          </button>
                          <TrailTag of={p} />
                        </td>
                        <td className="r">
                          <button type="button" className="pt-link" onClick={() => setDialog({ kind: "journal", position: p })} aria-label="Journal"><BookOpen size={14} aria-hidden="true" /></button>
                          <button type="button" className="pt-btn sell" onClick={() => setDialog({ kind: "close", position: p })}>Close</button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : <p className="pt-empty">No open positions. Start at low leverage with a stop-loss: the liquidation price shows before you open.</p>
        )}

        {tab === "orders" && (
          pending.length ? (
            <div className="pt-table-wrap">
              <table className="pt-table">
                <thead><tr><th>Coin</th><th className="r">Open at</th><th className="r">Now</th><th className="r">Margin</th><th>Stop / target</th><th>Placed</th><th /></tr></thead>
                <tbody>
                  {pending.map((o) => (
                    <tr key={o._id}>
                      <td data-label="Coin"><b>{o.pair}</b> {sideTag(o)}</td>
                      <td className="r" data-label="Open at">${priceFmt(o.limitPrice)}</td>
                      <td className="r" data-label="Now">{quotes[o.pair] ? `$${priceFmt(o.side === "long" ? quotes[o.pair].ask : quotes[o.pair].bid)}` : "–"}</td>
                      <td className="r" data-label="Margin">${money(o.margin)}</td>
                      <td data-label="Stop / target">{o.stopLoss ? `$${priceFmt(o.stopLoss)}` : "No stop"} / {o.takeProfit ? `$${priceFmt(o.takeProfit)}` : "No target"}<TrailTag of={o} /></td>
                      <td data-label="Placed">{when(o.createdAt)}</td>
                      <td className="r"><button type="button" className="pt-btn" onClick={() => cancel(o)}>Cancel</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="pt-empty">No pending orders. A limit order opens a long below the price, or a short above it.</p>
        )}

        {tab === "history" && (
          closed.length ? (
            <div className="pt-table-wrap">
              <table className="pt-table">
                <thead><tr><th>Coin</th><th>How it closed</th><th className="r">Entry</th><th className="r">Exit</th><th className="r">Fees + funding</th><th className="r">Result</th><th>Closed</th><th>Journal</th></tr></thead>
                <tbody>
                  {closed.map((p) => (
                    <tr key={p._id}>
                      <td data-label="Coin"><b>{p.pair}</b> {sideTag(p)}</td>
                      <td data-label="How it closed"><span className={`pt-tag ${p.closeReason || ""}`}>{REASONS[p.closeReason] || "Closed"}</span>{p.partials?.length ? <small className="pt-togo">after {p.partials.length} partial close{p.partials.length > 1 ? "s" : ""}</small> : null}</td>
                      <td className="r" data-label="Entry">${priceFmt(p.entryPrice)}</td>
                      <td className="r" data-label="Exit">{p.exitPrice ? `$${priceFmt(p.exitPrice)}` : "–"}</td>
                      <td className="r" data-label="Fees + funding">{signed(-(feesOf(p) + fundingOf(p)))}</td>
                      <td className={`r ${num(p.profitLoss) >= 0 ? "pt-up" : "pt-down"}`} data-label="Result">{signed(p.profitLoss)}</td>
                      <td data-label="Closed">{when(p.closedAt)}</td>
                      <td data-label="Journal">
                        <button type="button" className="pt-link" onClick={() => setDialog({ kind: "journal", position: p })}>
                          <BookOpen size={13} aria-hidden="true" /> {p.note || p.review ? "Read / edit" : "Add notes"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="pt-empty">No closed futures trades yet.</p>
        )}

        {tab === "stats" && <StatsPanel stats={stats} extra={extraStats} />}
      </section>

      {dialog?.kind === "levels" && <LevelsDialog position={dialog.position} onClose={() => setDialog(null)} onSaved={() => { setDialog(null); loadAll(); }} />}
      {dialog?.kind === "close" && (
        <CloseDialog
          title={`Close ${dialog.position.pair} ${dialog.position.side}`}
          verb="Close"
          intro={`At the market price: ${dialog.position.side === "long" ? "the sell" : "the buy"} price, less the 0.05% fee. Close part to take some profit and keep the rest running.`}
          estimate={closeEstimate(dialog.position)}
          onConfirm={(pct) => close(dialog.position, pct)}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.kind === "journal" && <JournalDialog market="futures" trade={dialog.position} url={`${BASE}/positions/${dialog.position._id}`} onClose={() => setDialog(null)} onSaved={() => { setDialog(null); loadAll(); }} />}
    </div>
  );
}
