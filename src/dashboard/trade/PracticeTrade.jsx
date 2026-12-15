// src/dashboard/trade/PracticeTrade.jsx
// The practice trading terminal. Spot-style rules, priced and settled on the server
// (bitcoin-backend/services/practiceTrading.js): buy with a market or limit order, sell when
// you choose or at a stop-loss / take-profit the server watches with the page closed. Every
// fill pays a 0.1% fee and crosses a small spread. The practice balance isn't money.
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BookOpen, Calculator, LogOut, NotebookPen, RotateCcw, Target, X } from "lucide-react";
import api from "../../utils/axiosInstance";
import { useTheme } from "../../contexts/ThemeContext";
import "./PracticeTerminal.css";

const num = (v, fb = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fb;
};
const money = (v) => num(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const signed = (v) => `${num(v) >= 0 ? "+" : "-"}$${money(Math.abs(num(v)))}`;
const priceFmt = (v) => {
  const n = num(v);
  const digits = n >= 1000 ? 2 : n >= 1 ? 4 : 6;
  return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: digits });
};
const qtyFmt = (v) => num(v).toLocaleString("en-US", { maximumFractionDigits: 8 });
const sizeLabel = (n) => (n >= 1000 ? `$${n / 1000}k` : `$${n}`);
const when = (d) => (d ? new Date(d).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "");
const errText = (err, fb) => err?.response?.data?.message || fb;
const REASONS = { manual: "Sold", "stop-loss": "Stop-loss", "take-profit": "Take-profit" };
const TABS = [["positions", "Positions"], ["orders", "Orders"], ["history", "History"], ["stats", "Stats"]];

function useQuotes(pairs) {
  const [quotes, setQuotes] = useState({});
  const key = [...new Set(pairs)].sort().join(",");
  useEffect(() => {
    if (!key) return undefined;
    let live = true;
    const load = () =>
      api
        .get(`/api/practice/quotes?pairs=${key}`)
        .then((r) => live && setQuotes((q) => ({ ...q, ...r.data.quotes })))
        .catch(() => {});
    load();
    const t = setInterval(() => document.visibilityState === "visible" && load(), 3000);
    return () => {
      live = false;
      clearInterval(t);
    };
  }, [key]);
  return quotes;
}

function LevelsDialog({ trade, onClose, onSaved }) {
  const [sl, setSl] = useState(trade.stopLoss ?? "");
  const [tp, setTp] = useState(trade.takeProfit ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.put(`/api/practice/trades/${trade._id}`, { stopLoss: sl === "" ? null : Number(sl), takeProfit: tp === "" ? null : Number(tp) });
      onSaved();
    } catch (err) {
      setError(errText(err, "Couldn't save."));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="pt-modal" role="dialog" aria-modal="true" aria-labelledby="pt-levels-title">
      <button type="button" className="pt-backdrop" onClick={onClose} aria-label="Close" />
      <form className="pt-sheet" onSubmit={save}>
        <div className="pt-sheet-head"><h3 id="pt-levels-title">Stop-loss and take-profit</h3><button type="button" className="pt-x" onClick={onClose} aria-label="Close"><X size={18} /></button></div>
        <p className="pt-muted">{trade.pair} · bought at ${priceFmt(trade.openPrice)}. Leave a box empty to remove it.</p>
        <label className="pt-field"><span>Stop-loss price</span><input type="number" step="any" min="0" value={sl} onChange={(e) => setSl(e.target.value)} /></label>
        <label className="pt-field"><span>Take-profit price</span><input type="number" step="any" min="0" value={tp} onChange={(e) => setTp(e.target.value)} /></label>
        {error && <p className="pt-error" role="alert">{error}</p>}
        <button type="submit" className="pt-btn primary" disabled={busy}>{busy ? "Saving…" : "Save"}</button>
      </form>
    </div>
  );
}

function JournalDialog({ trade, onClose, onSaved }) {
  const [note, setNote] = useState(trade.note || "");
  const [review, setReview] = useState(trade.review || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.put(`/api/practice/trades/${trade._id}`, { note, review });
      onSaved();
    } catch (err) {
      setError(errText(err, "Couldn't save."));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="pt-modal" role="dialog" aria-modal="true" aria-labelledby="pt-journal-title">
      <button type="button" className="pt-backdrop" onClick={onClose} aria-label="Close" />
      <form className="pt-sheet" onSubmit={save}>
        <div className="pt-sheet-head"><h3 id="pt-journal-title">Trade journal</h3><button type="button" className="pt-x" onClick={onClose} aria-label="Close"><X size={18} /></button></div>
        <p className="pt-muted">{trade.pair} · {when(trade.createdAt)}. Your mentor can read this.</p>
        <label className="pt-field"><span>Why I took this trade</span><textarea rows={3} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} /></label>
        {trade.status === "closed" && (
          <label className="pt-field"><span>What happened, and what I learned</span><textarea rows={3} maxLength={1000} value={review} onChange={(e) => setReview(e.target.value)} /></label>
        )}
        {error && <p className="pt-error" role="alert">{error}</p>}
        <button type="submit" className="pt-btn primary" disabled={busy}>{busy ? "Saving…" : "Save"}</button>
      </form>
    </div>
  );
}

function StatsPanel({ stats }) {
  if (!stats) return <p className="pt-empty">Loading…</p>;
  const s = stats.stats;
  if (!s.trades) return <p className="pt-empty">Close a trade to see your stats. They cover your current practice balance, since {when(stats.since)}.</p>;
  const cards = [
    ["Closed trades", s.trades, `${s.wins} won · ${s.losses} lost`],
    ["Win rate", s.winRate == null ? "–" : `${s.winRate}%`, "Share of trades closed in profit"],
    ["Average win", s.avgWin == null ? "–" : `$${money(s.avgWin)}`, `Average loss $${money(s.avgLoss || 0)}`],
    ["Win / loss size", s.payoff == null ? "–" : `${s.payoff}×`, "Average win ÷ average loss"],
    ["Average per trade", s.expectancy == null ? "–" : signed(s.expectancy), "After fees: your edge per trade"],
    ["Profit factor", s.profitFactor == null ? "–" : s.profitFactor, "Money won ÷ money lost (above 1 is profitable)"],
    ["Largest drop", `${s.maxDrawdownPct}%`, "From a peak in your balance"],
    ["Fees paid", `$${money(s.feesPaid)}`, `Net result ${signed(s.netProfit)}`],
  ];
  return (
    <div className="pt-stats">
      {cards.map(([label, value, sub]) => (
        <div key={label} className="pt-stat-card">
          <span>{label}</span>
          <strong>{value}</strong>
          <small>{sub}</small>
        </div>
      ))}
    </div>
  );
}

export default function PracticeTrade() {
  const navigate = useNavigate();
  const { theme } = useTheme();
  const [account, setAccount] = useState(null);
  const [trades, setTrades] = useState([]);
  const [orders, setOrders] = useState([]);
  const [stats, setStats] = useState(null);
  const [pair, setPair] = useState("BTCUSDT");
  const [tab, setTab] = useState("positions");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState({ ok: "", err: "" });
  const [dialog, setDialog] = useState(null); // { kind: "levels" | "journal", trade }
  const [form, setForm] = useState({ type: "market", amount: "", limit: "", sl: "", tp: "", note: "", riskMode: false, riskPct: "1" });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  const loadAll = useCallback(async () => {
    try {
      const [a, t, o, s] = await Promise.all([
        api.get("/api/practice/account"),
        api.get("/api/practice/trades"),
        api.get("/api/practice/orders"),
        api.get("/api/practice/stats"),
      ]);
      setAccount(a.data);
      setTrades(Array.isArray(t.data) ? t.data : []);
      setOrders(o.data.orders || []);
      setStats(s.data);
    } catch (err) {
      setMessage({ ok: "", err: errText(err, "Practice trading couldn't load. Check your connection.") });
    }
  }, []);
  useEffect(() => {
    loadAll();
    // Stop-losses, take-profits and limit orders are filled by the server: refresh to show them.
    const t = setInterval(() => document.visibilityState === "visible" && loadAll(), 10000);
    return () => clearInterval(t);
  }, [loadAll]);

  const open = useMemo(() => trades.filter((t) => t.status === "open"), [trades]);
  const closed = useMemo(() => trades.filter((t) => t.status === "closed"), [trades]);
  const pending = useMemo(() => orders.filter((o) => o.status === "open"), [orders]);
  const quotes = useQuotes([pair, ...open.map((t) => t.pair), ...pending.map((o) => o.pair)]);
  const q = quotes[pair];
  const fee = num(account?.fee, 0.001);
  const pairMeta = (account?.pairs || []).find((p) => p.symbol === pair) || { label: pair, name: "" };

  // Open positions valued at the current sell price, after the fee on selling.
  const valueOf = (t) => {
    const bid = quotes[t.pair]?.bid;
    if (t.kind !== "spot" || !bid) return null;
    const v = t.quantity * bid;
    // The sell price at which selling gives back the cost plus both fees.
    const breakEven = t.quantity ? (t.capital + (t.entryFee || 0)) / (t.quantity * (1 - fee)) : null;
    return { value: v, pl: v - v * fee - t.capital - (t.entryFee || 0), bid, breakEven, toGo: breakEven ? (breakEven / bid - 1) * 100 : null };
  };
  const marked = open.reduce((s, t) => s + (valueOf(t)?.value ?? t.capital), 0);
  const equity = num(account?.balance) + marked + num(account?.inOrders);

  // Order ticket maths (estimates; the server prices the fill).
  const entry = form.type === "limit" ? num(form.limit) : num(q?.ask);
  const stop = num(form.sl, null);
  const target = num(form.tp, null);
  const riskAmount = form.riskMode && entry && stop && stop < entry ? (equity * num(form.riskPct) / 100) / ((entry - stop) / entry + 2 * fee) : null;
  const amount = form.riskMode ? riskAmount : num(form.amount);
  const quantity = amount && entry ? amount / entry : 0;
  const buyFee = amount ? amount * fee : 0;
  const riskUsd = amount && stop && stop < entry ? quantity * (entry - stop) + buyFee + quantity * stop * fee : null;
  const rewardUsd = amount && target && target > entry ? quantity * (target - entry) - buyFee - quantity * target * fee : null;
  const rr = riskUsd && rewardUsd ? rewardUsd / riskUsd : null;
  // Fees both ways: the sell price must reach entry × (1 + fee) / (1 − fee) to break even.
  const breakEven = entry ? (entry * (1 + fee)) / (1 - fee) : null;
  const tpBelowBreakEven = Boolean(target && breakEven && target > entry && target < breakEven);

  const pick = (p) => {
    setPair(p);
    setForm((f) => ({ ...f, limit: "", sl: "", tp: "" }));
  };
  const fillPct = (pct) => setForm((f) => ({ ...f, riskMode: false, amount: String(Math.floor(((num(account?.balance) * pct) / (1 + fee)) * 100) / 100) }));

  const placeOrder = async (e) => {
    e.preventDefault();
    if (!amount || amount < num(account?.minOrder, 10)) return setMessage({ ok: "", err: `Enter an amount of at least $${account?.minOrder || 10}.` });
    setBusy(true);
    setMessage({ ok: "", err: "" });
    try {
      await api.post("/api/practice/orders", {
        pair,
        type: form.type,
        amountUsd: Math.floor(amount * 100) / 100,
        ...(form.type === "limit" ? { limitPrice: num(form.limit) } : {}),
        ...(form.sl ? { stopLoss: num(form.sl) } : {}),
        ...(form.tp ? { takeProfit: num(form.tp) } : {}),
        note: form.note,
      });
      setMessage({ ok: form.type === "limit" ? "Limit order placed. It buys when the price reaches it." : `Bought ${pairMeta.label.split("/")[0]}.`, err: "" });
      setForm((f) => ({ ...f, amount: "", limit: "", sl: "", tp: "", note: "" }));
      setTab(form.type === "limit" ? "orders" : "positions");
      await loadAll();
    } catch (err) {
      setMessage({ ok: "", err: errText(err, "The order couldn't be placed.") });
    } finally {
      setBusy(false);
    }
  };

  const sell = async (t) => {
    if (!window.confirm(`Sell your ${t.pair} position at the market price?`)) return;
    try {
      await api.put(`/api/practice/trades/${t._id}/close`, {});
      await loadAll();
    } catch (err) {
      setMessage({ ok: "", err: errText(err, "Couldn't sell.") });
    }
  };
  const cancel = async (o) => {
    try {
      await api.post(`/api/practice/orders/${o._id}/cancel`, {});
      await loadAll();
    } catch (err) {
      setMessage({ ok: "", err: errText(err, "Couldn't cancel.") });
    }
  };
  const reset = async (size) => {
    if (!window.confirm(`Start again with a ${sizeLabel(size)} practice balance? Pending orders are cancelled; your history stays.`)) return;
    try {
      await api.post("/api/practice/account/reset", { size });
      await loadAll();
    } catch (err) {
      setMessage({ ok: "", err: errText(err, "Couldn't reset the balance.") });
    }
  };

  const tvSrc = `https://s.tradingview.com/widgetembed/?symbol=BINANCE:${pair}&interval=60&theme=${theme}&style=1&toolbarbg=${theme === "light" ? "ffffff" : "111823"}&hide_side_toolbar=0`;
  const sinceReset = stats?.stats?.netProfit ?? 0;
  const counts = { positions: open.length, orders: pending.length };

  return (
    <div className="pt">
      <header className="pt-bar">
        <div className="pt-market">
          <span className="pt-badge">Practice</span>
          <select aria-label="Coin" value={pair} onChange={(e) => pick(e.target.value)}>
            {(account?.pairs || [{ symbol: "BTCUSDT", label: "BTC/USDT" }]).map((p) => <option key={p.symbol} value={p.symbol}>{p.label}</option>)}
          </select>
          <div className="pt-quote">
            <strong>{q ? `$${priceFmt(q.price)}` : "…"}</strong>
            {q && <small>Buy ${priceFmt(q.ask)} · Sell ${priceFmt(q.bid)}</small>}
          </div>
        </div>
        <div className="pt-figures">
          <div><small>Equity</small><b>${money(equity)}</b></div>
          <div><small>Cash</small><b>${money(account?.balance)}</b></div>
          <div><small>Since reset</small><b className={sinceReset >= 0 ? "pt-up" : "pt-down"}>{signed(sinceReset)}</b></div>
        </div>
        <div className="pt-actions">
          {account?.sizes && (
            <label className="pt-reset">
              <RotateCcw size={14} aria-hidden="true" />
              <select aria-label="Start again with a practice balance of" value="" onChange={(e) => e.target.value && reset(Number(e.target.value))} disabled={open.length > 0}>
                <option value="">Reset balance</option>
                {account.sizes.map((n) => <option key={n} value={n}>{sizeLabel(n)}</option>)}
              </select>
            </label>
          )}
          <button type="button" className="pt-icon" onClick={() => navigate("/dashboard/overview")} aria-label="Exit practice trading"><LogOut size={16} aria-hidden="true" /><span>Exit</span></button>
        </div>
      </header>

      <div className="pt-main">
        <section className="pt-chart" aria-label={`${pairMeta.label} chart`}>
          <iframe title="TradingView chart" src={tvSrc} frameBorder="0" scrolling="no" />
        </section>

        <form className="pt-ticket" onSubmit={placeOrder} aria-label="Buy order">
          <div className="pt-seg" role="tablist" aria-label="Order type">
            {[["market", "Market"], ["limit", "Limit"]].map(([k, l]) => (
              <button key={k} type="button" role="tab" aria-selected={form.type === k} className={form.type === k ? "on" : ""} onClick={() => setForm((f) => ({ ...f, type: k }))}>{l}</button>
            ))}
          </div>

          {form.type === "limit" && (
            <label className="pt-field">
              <span>Buy when the price falls to</span>
              <input type="number" step="any" min="0" placeholder={q ? priceFmt(q.price * 0.99).replace(/,/g, "") : ""} value={form.limit} onChange={set("limit")} required />
            </label>
          )}

          <div className="pt-amount-head">
            <span>Amount (USD)</span>
            <label className="pt-risk-toggle"><input type="checkbox" checked={form.riskMode} onChange={set("riskMode")} /> <Calculator size={13} aria-hidden="true" /> Size from risk</label>
          </div>
          {form.riskMode ? (
            <div className="pt-risk">
              <div className="pt-chips">
                {["0.5", "1", "2"].map((p) => (
                  <button key={p} type="button" className={form.riskPct === p ? "on" : ""} onClick={() => setForm((f) => ({ ...f, riskPct: p }))}>Risk {p}%</button>
                ))}
              </div>
              <p className="pt-muted">{stop && stop < entry ? <>Buys <b>${money(riskAmount)}</b> so that hitting your stop loses {form.riskPct}% of your equity (${money(equity * num(form.riskPct) / 100)}).</> : "Set a stop-loss below the buy price to size from risk."}</p>
            </div>
          ) : (
            <>
              <input className="pt-input" type="number" step="any" min="0" placeholder="0.00" value={form.amount} onChange={set("amount")} aria-label="Amount in US dollars" />
              <div className="pt-chips">
                {[0.1, 0.25, 0.5, 1].map((p) => <button key={p} type="button" onClick={() => fillPct(p)}>{p * 100}%</button>)}
              </div>
            </>
          )}

          <div className="pt-levels">
            <label className="pt-field"><span>Stop-loss</span><input type="number" step="any" min="0" placeholder="Optional" value={form.sl} onChange={set("sl")} /></label>
            <label className="pt-field"><span>Take-profit</span><input type="number" step="any" min="0" placeholder="Optional" value={form.tp} onChange={set("tp")} /></label>
          </div>

          <dl className="pt-summary">
            <div><dt>Buy price</dt><dd>{entry ? `$${priceFmt(entry)}` : "–"}</dd></div>
            <div><dt>You get</dt><dd>{quantity ? `${qtyFmt(quantity)} ${pairMeta.label.split("/")[0]}` : "–"}</dd></div>
            <div><dt>Fee (0.1%)</dt><dd>{buyFee ? `$${money(buyFee)}` : "–"}</dd></div>
            <div className="pt-be"><dt>Break-even after fees</dt><dd>{breakEven ? `$${priceFmt(breakEven)} (+${(((breakEven / entry) - 1) * 100).toFixed(2)}%)` : "–"}</dd></div>
            <div><dt>Risk to stop</dt><dd className="pt-down">{riskUsd ? `-$${money(riskUsd)}` : "No stop"}</dd></div>
            <div><dt>Reward at target</dt><dd className="pt-up">{rewardUsd ? `+$${money(rewardUsd)}` : "No target"}</dd></div>
            <div><dt>Risk : reward</dt><dd className={rr != null && rr < 1 ? "pt-down" : ""}>{rr ? `1 : ${rr.toFixed(2)}` : "–"}</dd></div>
          </dl>
          {tpBelowBreakEven && <p className="pt-warn">Your take-profit is below break-even: it would sell at a loss after fees.</p>}

          <label className="pt-field"><span><NotebookPen size={13} aria-hidden="true" /> Why this trade? (journal, your mentor can read it)</span><textarea rows={2} maxLength={1000} value={form.note} onChange={set("note")} placeholder="Setup, reason, plan" /></label>

          {message.err && <p className="pt-error" role="alert">{message.err}</p>}
          {message.ok && <p className="pt-ok">{message.ok}</p>}
          <button type="submit" className="pt-buy" disabled={busy || !q}>
            {busy ? "Placing…" : form.type === "limit" ? `Place limit buy` : `Buy ${pairMeta.label.split("/")[0]}`}
          </button>
          <p className="pt-fine">Practice money at real prices: it isn't money and can't be deposited, withdrawn or bought. Spot trading only: buy now, sell later. Fills pay a 0.1% fee and a small spread.</p>
        </form>
      </div>

      <section className="pt-book" aria-label="Your trading">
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
                <thead><tr><th>Coin</th><th className="r">Amount</th><th className="r">Bought at</th><th className="r">Sell price</th><th className="r">Value</th><th className="r">Break-even</th><th className="r">P/L after fees</th><th>Stop / target</th><th /></tr></thead>
                <tbody>
                  {open.map((t) => {
                    const v = valueOf(t);
                    return (
                      <tr key={t._id}>
                        <td data-label="Coin"><b>{t.pair}</b>{t.kind !== "spot" && <span className="pt-tag">Timed (old)</span>}</td>
                        <td className="r" data-label="Amount">{t.kind === "spot" ? qtyFmt(t.quantity) : `$${money(t.capital)}`}</td>
                        <td className="r" data-label="Bought at">${priceFmt(t.openPrice)}</td>
                        <td className="r" data-label="Sell price">{v ? `$${priceFmt(v.bid)}` : "–"}</td>
                        <td className="r" data-label="Value">{v ? `$${money(v.value)}` : `$${money(t.capital)}`}</td>
                        <td className="r" data-label="Break-even" title="The sell price where this trade covers both fees">
                          {v?.breakEven ? <>${priceFmt(v.breakEven)}<small className="pt-togo">{v.toGo > 0 ? `${v.toGo.toFixed(2)}% to go` : "Above it"}</small></> : "–"}
                        </td>
                        <td className={`r ${v ? (v.pl >= 0 ? "pt-up" : "pt-down") : ""}`} data-label="P/L">{v ? signed(v.pl) : "–"}</td>
                        <td data-label="Stop / target">
                          {t.kind === "spot" ? (
                            <button type="button" className="pt-link" onClick={() => setDialog({ kind: "levels", trade: t })}>
                              <Target size={13} aria-hidden="true" /> {t.stopLoss ? `$${priceFmt(t.stopLoss)}` : "No stop"} / {t.takeProfit ? `$${priceFmt(t.takeProfit)}` : "No target"}
                            </button>
                          ) : "–"}
                        </td>
                        <td className="r">
                          <button type="button" className="pt-link" onClick={() => setDialog({ kind: "journal", trade: t })} aria-label="Journal"><BookOpen size={14} aria-hidden="true" /></button>
                          <button type="button" className="pt-btn sell" onClick={() => sell(t)}>Sell</button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : <p className="pt-empty">No open positions. Buy a coin above; set a stop-loss to practise managing risk.</p>
        )}

        {tab === "orders" && (
          pending.length ? (
            <div className="pt-table-wrap">
              <table className="pt-table">
                <thead><tr><th>Coin</th><th className="r">Buy at</th><th className="r">Now</th><th className="r">Amount</th><th>Stop / target</th><th>Placed</th><th /></tr></thead>
                <tbody>
                  {pending.map((o) => (
                    <tr key={o._id}>
                      <td data-label="Coin"><b>{o.pair}</b></td>
                      <td className="r" data-label="Buy at">${priceFmt(o.limitPrice)}</td>
                      <td className="r" data-label="Now">{quotes[o.pair] ? `$${priceFmt(quotes[o.pair].ask)}` : "–"}</td>
                      <td className="r" data-label="Amount">${money(o.amountUsd)}</td>
                      <td data-label="Stop / target">{o.stopLoss ? `$${priceFmt(o.stopLoss)}` : "No stop"} / {o.takeProfit ? `$${priceFmt(o.takeProfit)}` : "No target"}</td>
                      <td data-label="Placed">{when(o.createdAt)}</td>
                      <td className="r"><button type="button" className="pt-btn" onClick={() => cancel(o)}>Cancel</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="pt-empty">No pending orders. Use a limit order to buy only if the price falls to your level.</p>
        )}

        {tab === "history" && (
          closed.length ? (
            <div className="pt-table-wrap">
              <table className="pt-table">
                <thead><tr><th>Coin</th><th>How it closed</th><th className="r">Bought</th><th className="r">Sold</th><th className="r">Fees</th><th className="r">Result</th><th>Closed</th><th>Journal</th></tr></thead>
                <tbody>
                  {closed.map((t) => (
                    <tr key={t._id}>
                      <td data-label="Coin"><b>{t.pair}</b></td>
                      <td data-label="How it closed"><span className={`pt-tag ${t.closeReason || "timed"}`}>{t.kind === "spot" ? REASONS[t.closeReason] || "Sold" : "Timer (old)"}</span></td>
                      <td className="r" data-label="Bought">${priceFmt(t.openPrice)}</td>
                      <td className="r" data-label="Sold">{t.closePrice ? `$${priceFmt(t.closePrice)}` : "–"}</td>
                      <td className="r" data-label="Fees">{t.kind === "spot" ? `$${money((t.entryFee || 0) + (t.exitFee || 0))}` : "–"}</td>
                      <td className={`r ${num(t.profitLoss) >= 0 ? "pt-up" : "pt-down"}`} data-label="Result">{signed(t.profitLoss)}</td>
                      <td data-label="Closed">{when(t.closedAt)}</td>
                      <td data-label="Journal">
                        <button type="button" className="pt-link" onClick={() => setDialog({ kind: "journal", trade: t })}>
                          <BookOpen size={13} aria-hidden="true" /> {t.note || t.review ? "Read / edit" : "Add notes"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="pt-empty">No closed trades yet.</p>
        )}

        {tab === "stats" && <StatsPanel stats={stats} />}
      </section>

      {dialog?.kind === "levels" && <LevelsDialog trade={dialog.trade} onClose={() => setDialog(null)} onSaved={() => { setDialog(null); loadAll(); }} />}
      {dialog?.kind === "journal" && <JournalDialog trade={dialog.trade} onClose={() => setDialog(null)} onSaved={() => { setDialog(null); loadAll(); }} />}
    </div>
  );
}
