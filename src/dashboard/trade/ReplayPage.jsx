// src/dashboard/trade/ReplayPage.jsx
// Market Replay, a Shop tool: pick a past market day (or a famous one) and trade it candle by
// candle at 1x to 10x speed, with the practice terminal's rules (replayEngine.js). The server
// serves the day's candles to owners and keeps finished replays (bitcoin-backend
// services/replay.js). Results never count towards practice stats, mentorship or VIP XP.
import React, { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Check, EyeOff, FastForward, History, Lock, Pause, Play, Rewind, SkipForward, StepForward, Target, Trash2, X } from "lucide-react";
import api from "../../utils/axiosInstance";
import { useTheme } from "../../contexts/ThemeContext";
import { loadCart, saveCart } from "../../shop/cart";
import { errText, money, num, priceFmt, qtyFmt, signed, sizeLabel } from "./terminalUtils";
import * as E from "./replayEngine";
import ReplayChart from "./ReplayChart";
import "./PracticeTerminal.css";
import "./replay.css";

const SPEEDS = [1, 2, 5, 10]; // candles (market minutes) per second
const REASONS = { manual: "Closed", "stop-loss": "Stop-loss", "trailing-stop": "Trailing stop", "take-profit": "Take-profit", liquidation: "Liquidated", end: "End of day" };
const TABS = [["positions", "Positions"], ["orders", "Orders"], ["history", "History"]];
const usd = (n) => `$${Number(n).toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
const utcTime = (t) => new Date(t * 1000).toISOString().slice(11, 16);
const dayLabel = (d) => new Date(`${d}T00:00:00Z`).toLocaleDateString([], { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

// ---------- Not owned: what it is ----------
function Pitch({ home }) {
  const navigate = useNavigate();
  const [inCart, setInCart] = useState(() => loadCart().includes(home.item.id));
  const add = () => {
    if (!loadCart().includes(home.item.id)) saveCart([...loadCart(), home.item.id]);
    setInCart(true);
    navigate("/dashboard/shop/loyalty");
  };
  return (
    <div className="rp rp-pitch">
      <Link to="/dashboard/trade" className="rp-back"><ArrowLeft size={16} aria-hidden="true" /> Practice trading</Link>
      <header className="rp-hero">
        <span className="rp-eyebrow"><Rewind size={14} aria-hidden="true" /> Shop tool</span>
        <h2>Market Replay</h2>
        <p>Trade a past market day candle by candle, at 1× to 10× speed. Pause whenever you like, place orders, set stops and targets, and see how your plan would have played out, with the practice terminal's fees, spread and futures leverage.</p>
        <div className="rp-buy">
          <span className="rp-price">{usd(home.item.priceUsd)}</span>
          <span className="pt-muted">one payment, yours to keep</span>
          <button type="button" className="mx-btn mx-btn-primary" onClick={add}><Lock size={14} aria-hidden="true" /> {inCart ? "In your cart: go to the shop" : "Add to cart"}</button>
        </div>
      </header>
      <section className="rp-card">
        <h3>What you can do</h3>
        <ul className="rp-list">
          <li>Replay any day since {dayLabel(home.firstDay)} on {home.pairs.length} coins, minute by minute.</li>
          <li>Spot or futures: long or short, up to {home.rules.maxLeverage}× leverage, with liquidation and funding like the practice terminal.</li>
          <li>Hide the date to trade a day without knowing what happened next.</li>
          <li>See your results at the end: win rate, fees and the largest drop, and keep a note on what you learned.</li>
        </ul>
        <p className="pt-muted">Replays use practice money. Results are for your own learning and never count towards practice stats, mentorship or XP. Past prices don't predict future ones.</p>
      </section>
      <section className="rp-card">
        <h3>Famous days included</h3>
        <ul className="rp-famous">
          {home.famous.map((f) => (
            <li key={f.id}><strong>{f.title}</strong><small>{dayLabel(f.date)} · {f.pair.replace("USDT", "")}</small><span>{f.note}</span></li>
          ))}
        </ul>
      </section>
    </div>
  );
}

// ---------- Choosing a day ----------
function Setup({ home, onStart, onDelete, loading, error }) {
  const [form, setForm] = useState(() => ({ mode: "spot", pair: "BTCUSDT", date: home.famous[0]?.date || home.lastDay, famous: home.famous[0]?.id || "", size: 10000, blind: false }));
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value, ...(k === "date" || k === "pair" ? { famous: "" } : {}) }));
  const pickFamous = (f) => setForm((x) => ({ ...x, pair: f.pair, date: f.date, famous: f.id }));
  const surprise = () => {
    const from = Date.parse(`${home.firstDay}T00:00:00Z`);
    const to = Date.parse(`${home.lastDay}T00:00:00Z`);
    const day = new Date(from + Math.floor(Math.random() * ((to - from) / 86400000 + 1)) * 86400000).toISOString().slice(0, 10);
    setForm((x) => ({ ...x, date: day, famous: "", blind: true }));
  };
  const submit = (e) => {
    e.preventDefault();
    onStart({ ...form, size: Number(form.size) });
  };
  return (
    <div className="rp">
      <Link to="/dashboard/trade" className="rp-back"><ArrowLeft size={16} aria-hidden="true" /> Practice trading</Link>
      <header className="rp-hero compact">
        <span className="rp-eyebrow"><Rewind size={14} aria-hidden="true" /> Market Replay</span>
        <h2>Choose a day to replay</h2>
        <p>The day plays from 00:00 UTC, one minute per candle. Pause, step and speed up whenever you like.</p>
      </header>
      <div className="rp-setup-grid">
        <form className="rp-card rp-setup" onSubmit={submit}>
          <div className="pt-seg" role="tablist" aria-label="Market">
            {[["spot", "Spot"], ["futures", "Futures"]].map(([k, l]) => (
              <button key={k} type="button" role="tab" aria-selected={form.mode === k} className={form.mode === k ? "on" : ""} onClick={() => setForm((f) => ({ ...f, mode: k }))}>{l}</button>
            ))}
          </div>
          <label className="pt-field"><span>Coin</span>
            <select value={form.pair} onChange={set("pair")}>{home.pairs.map((p) => <option key={p.pair} value={p.pair}>{p.label}</option>)}</select>
          </label>
          <label className="pt-field"><span>Day (UTC)</span>
            <input type="date" min={home.firstDay} max={home.lastDay} value={form.date} onChange={set("date")} required />
          </label>
          <button type="button" className="pt-link rp-surprise" onClick={surprise}>Surprise me: a random day, date hidden</button>
          <label className="pt-field"><span>Starting balance (practice money)</span>
            <select value={form.size} onChange={set("size")}>{home.sizes.map((n) => <option key={n} value={n}>{sizeLabel(n)}</option>)}</select>
          </label>
          <label className="rp-check"><input type="checkbox" checked={form.blind} onChange={set("blind")} /> <EyeOff size={14} aria-hidden="true" /> Hide the date until the end</label>
          {error && <p className="pt-error" role="alert">{error}</p>}
          <button type="submit" className="pt-buy" disabled={loading}>{loading ? "Loading the day…" : <><Play size={16} aria-hidden="true" /> Start the replay</>}</button>
          <p className="pt-fine">{form.mode === "futures" ? `Futures: long or short, 1× to ${home.rules.maxLeverage}×, ${(home.rules.futuresFee * 100).toFixed(2)}% fee per fill, liquidation and funding.` : `Spot: buy and sell later, ${(home.rules.spotFee * 100).toFixed(1)}% fee per fill.`} Practice money only.</p>
        </form>
        <section className="rp-card">
          <h3>Famous days</h3>
          <ul className="rp-famous pick">
            {home.famous.map((f) => (
              <li key={f.id}>
                <button type="button" className={form.famous === f.id ? "on" : ""} onClick={() => pickFamous(f)} aria-pressed={form.famous === f.id}>
                  <strong>{f.title}</strong><small>{dayLabel(f.date)} · {f.pair.replace("USDT", "")}</small><span>{f.note}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
      {home.sessions.length > 0 && (
        <section className="rp-card">
          <h3><History size={16} aria-hidden="true" /> Your replays</h3>
          <div className="pt-table-wrap">
            <table className="pt-table">
              <thead><tr><th>Day</th><th>Coin</th><th>Market</th><th className="r">Trades</th><th className="r">Result</th><th>Note</th><th /></tr></thead>
              <tbody>
                {home.sessions.map((s) => (
                  <tr key={s.id}>
                    <td data-label="Day">{dayLabel(s.date)}{s.famous && <small className="pt-togo">{home.famous.find((f) => f.id === s.famous)?.title}</small>}</td>
                    <td data-label="Coin">{s.pair}</td>
                    <td data-label="Market">{s.mode === "futures" ? "Futures" : "Spot"}</td>
                    <td className="r" data-label="Trades">{s.trades.length}</td>
                    <td className={`r ${s.result >= 0 ? "pt-up" : "pt-down"}`} data-label="Result">{signed(s.result)} <small className="pt-togo">{((s.result / s.startBalance) * 100).toFixed(2)}%</small></td>
                    <td data-label="Note" className="rp-note-cell">{s.note || "–"}</td>
                    <td className="r"><button type="button" className="pt-link" onClick={() => onDelete(s)} aria-label={`Delete the replay of ${s.date}`}><Trash2 size={14} aria-hidden="true" /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="pt-muted">Replay results are yours alone and don't count towards practice stats, mentorship or XP.</p>
        </section>
      )}
    </div>
  );
}

// ---------- The replay ----------
function reducer(st, a) {
  switch (a.type) {
    case "advance": {
      let { eng, idx } = st;
      const events = [];
      const n = Math.min(a.n, st.day.length - idx);
      for (let i = 0; i < n; i++) {
        eng = E.step(eng, st.day[idx]);
        idx += 1;
        events.push(...eng.events.map((e) => ({ ...e, at: st.day[idx - 1][0] })));
        if (a.stopOnEvent && eng.events.some((e) => e.kind !== "funding")) break;
      }
      const done = idx >= st.day.length;
      if (done) eng = E.finish(eng, st.day[st.day.length - 1]);
      return { ...st, eng, idx, done, log: [...events.reverse(), ...st.log].slice(0, 30) };
    }
    case "engine":
      return { ...st, eng: a.eng };
    case "finish":
      return { ...st, eng: E.finish(st.eng, st.day[st.idx - 1]), done: true };
    default:
      return st;
  }
}

function LevelsDialog({ pos, price, eng, onSave, onClose }) {
  const [sl, setSl] = useState(pos.sl ?? "");
  const [tp, setTp] = useState(pos.tp ?? "");
  const [trail, setTrail] = useState(pos.trailPct ? String(+(pos.trailPct * 100).toFixed(2)) : "");
  const [error, setError] = useState("");
  const save = (e) => {
    e.preventDefault();
    const r = E.setLevels(eng, pos.id, { sl, tp, trailPct: trail }, price);
    if (r.error) setError(r.error);
    else onSave(r.state);
  };
  return (
    <div className="pt-modal" role="dialog" aria-modal="true" aria-labelledby="rp-levels-title">
      <button type="button" className="pt-backdrop" onClick={onClose} aria-label="Close" />
      <form className="pt-sheet" onSubmit={save}>
        <div className="pt-sheet-head"><h3 id="rp-levels-title">Stop-loss and take-profit</h3><button type="button" className="pt-x" onClick={onClose} aria-label="Close"><X size={18} /></button></div>
        <p className="pt-muted">The replay is paused while this is open. Leave a box empty to remove it.</p>
        <label className="pt-field"><span>Stop-loss price</span><input type="number" step="any" min="0" value={sl} onChange={(e) => setSl(e.target.value)} /></label>
        <label className="pt-field"><span>Take-profit price</span><input type="number" step="any" min="0" value={tp} onChange={(e) => setTp(e.target.value)} /></label>
        <label className="pt-field"><span>Trailing stop, % from the best price (optional)</span><input type="number" step="any" min="0.1" max="20" value={trail} onChange={(e) => setTrail(e.target.value)} /></label>
        {error && <p className="pt-error" role="alert">{error}</p>}
        <button type="submit" className="pt-btn primary">Save</button>
      </form>
    </div>
  );
}

function Results({ run, eng, onSaved, onAgain, onNew }) {
  const s = E.summary(eng);
  const [note, setNote] = useState("");
  const [state, setState] = useState({ busy: false, saved: false, error: "" });
  const save = async () => {
    setState({ busy: true, saved: false, error: "" });
    try {
      const trades = [...eng.closed].reverse().map((t) => ({ ...t, openedAt: new Date(t.openedAt * 1000).toISOString(), closedAt: new Date(t.closedAt * 1000).toISOString() }));
      await api.post("/api/replay/sessions", { pair: run.pair, date: run.date, famous: run.famous, mode: run.mode, startBalance: run.size, endBalance: s.endBalance, trades, note });
      setState({ busy: false, saved: true, error: "" });
      onSaved();
    } catch (err) {
      setState({ busy: false, saved: false, error: errText(err, "Couldn't save this replay.") });
    }
  };
  const rows = [
    ["Trades", s.trades],
    ["Win rate", s.winRate == null ? "–" : `${s.winRate.toFixed(0)}%`],
    ["Average win", s.avgWin == null ? "–" : signed(s.avgWin)],
    ["Average loss", s.avgLoss == null ? "–" : signed(s.avgLoss)],
    ["Fees paid", `$${money(s.fees)}`],
    ...(run.mode === "futures" ? [["Funding", signed(-s.funding)], ["Liquidations", s.liquidations]] : []),
    ["Largest drop from a peak", `${s.maxDrawdownPct.toFixed(2)}%`],
  ];
  return (
    <div className="pt-modal" role="dialog" aria-modal="true" aria-labelledby="rp-done-title">
      <div className="pt-backdrop" aria-hidden="true" />
      <div className="pt-sheet rp-done">
        <div className="pt-sheet-head"><h3 id="rp-done-title">Replay finished</h3></div>
        <p className="rp-reveal">{run.blind ? "The day was " : ""}<strong>{dayLabel(run.date)}</strong> · {run.label} · {run.mode === "futures" ? "Futures" : "Spot"}</p>
        <div className="rp-result">
          <span>${money(s.startBalance)} → <b>${money(s.endBalance)}</b></span>
          <strong className={s.result >= 0 ? "pt-up" : "pt-down"}>{signed(s.result)} ({s.resultPct >= 0 ? "+" : ""}{s.resultPct.toFixed(2)}%)</strong>
        </div>
        <dl className="pt-summary">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        <label className="pt-field"><span>What did you learn? (kept with this replay)</span><textarea rows={3} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} disabled={state.saved} /></label>
        {state.error && <p className="pt-error" role="alert">{state.error}</p>}
        {state.saved ? <p className="pt-ok"><Check size={14} aria-hidden="true" /> Saved to your replays.</p> : <button type="button" className="pt-btn primary" onClick={save} disabled={state.busy}>{state.busy ? "Saving…" : "Save this replay"}</button>}
        <div className="rp-done-actions">
          <button type="button" className="pt-btn" onClick={onAgain}><Rewind size={14} aria-hidden="true" /> Replay this day again</button>
          <button type="button" className="pt-btn" onClick={onNew}>Choose another day</button>
        </div>
        <p className="pt-fine">Practice money. This result doesn't count towards practice stats, mentorship or XP, and past prices don't predict future ones.</p>
      </div>
    </div>
  );
}

const EMPTY_FORM = { side: "long", type: "market", amount: "", leverage: 2, limit: "", sl: "", tp: "", trail: "" };

function Terminal({ run, data, onExit, onAgain, onSaved }) {
  const { theme } = useTheme();
  const [st, dispatch] = useReducer(reducer, null, () => ({
    day: data.day,
    idx: 1,
    eng: E.createReplay({ mode: run.mode, startBalance: run.size, spread: run.spread }),
    done: false,
    log: [],
  }));
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(2);
  const [pauseOnEvent, setPauseOnEvent] = useState(true);
  const [tab, setTab] = useState("positions");
  const [form, setForm] = useState(EMPTY_FORM);
  const [msg, setMsg] = useState({ ok: "", err: "" });
  const [dialog, setDialog] = useState(null);
  const candle = data.day[st.idx - 1];
  const price = candle[E.C];
  const q = E.sidesAt(st.eng, price);
  const eng = st.eng;
  const futures = run.mode === "futures";
  const coin = run.label.split("/")[0];

  // Play: one candle every 1/speed seconds. Stops at the end, and (optionally) when a stop,
  // target, liquidation or limit fill happens, so you can see it.
  const pausedRef = useRef(false);
  pausedRef.current = Boolean(dialog);
  useEffect(() => {
    if (!playing || st.done) return undefined;
    const t = setInterval(() => {
      if (pausedRef.current || document.visibilityState !== "visible") return;
      dispatch({ type: "advance", n: 1, stopOnEvent: pauseOnEvent });
    }, 1000 / speed);
    return () => clearInterval(t);
  }, [playing, speed, st.done, pauseOnEvent]);
  const lastEventAt = st.log[0]?.at;
  useEffect(() => {
    if (pauseOnEvent && lastEventAt && st.log[0]?.kind !== "funding") setPlaying(false);
  }, [lastEventAt, pauseOnEvent]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (st.done) setPlaying(false);
  }, [st.done]);

  // Keyboard: space plays and pauses, right arrow steps one minute.
  useEffect(() => {
    const key = (e) => {
      if (["INPUT", "TEXTAREA", "SELECT"].includes(e.target.tagName) || dialog) return;
      if (e.code === "Space") {
        e.preventDefault();
        setPlaying((p) => !p);
      } else if (e.code === "ArrowRight") dispatch({ type: "advance", n: 1 });
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [dialog]);

  const rows = useMemo(() => [...data.history, ...data.day.slice(0, st.idx)], [data, st.idx]);
  const lines = useMemo(() => {
    const out = [];
    for (const p of eng.positions) {
      const name = futures ? `${p.side === "long" ? "Long" : "Short"} ${p.leverage}×` : "Bought";
      out.push({ id: `e${p.id}`, price: p.entry, kind: "entry", title: name });
      const stop = E.trailedStop(p);
      if (stop) out.push({ id: `s${p.id}`, price: stop, kind: "stop", title: p.trailPct ? "Trailing stop" : "Stop" });
      if (p.tp) out.push({ id: `t${p.id}`, price: p.tp, kind: "target", title: "Target" });
      if (futures) out.push({ id: `l${p.id}`, price: E.liquidationPrice(p), kind: "liq", title: "Liquidation" });
    }
    for (const o of eng.orders) out.push({ id: `o${o.id}`, price: o.limitPrice, kind: "order", title: `Limit ${o.side === "long" ? "buy" : "sell"}` });
    return out;
  }, [eng.positions, eng.orders, futures]);

  const equity = E.equityAt(eng, price);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const amountPct = (pct) => {
    const lev = futures ? num(form.leverage, 1) : 1;
    const max = eng.cash / (1 + lev * eng.fee);
    setForm((f) => ({ ...f, amount: String(Math.floor(max * pct * 100) / 100) }));
  };
  const place = (e) => {
    e.preventDefault();
    const r = E.placeOrder(eng, { side: form.side, type: form.type, amount: form.amount, leverage: form.leverage, limitPrice: form.limit, sl: form.sl, tp: form.tp, trailPct: form.trail }, candle);
    if (r.error) return setMsg({ ok: "", err: r.error });
    dispatch({ type: "engine", eng: r.state });
    setMsg({ ok: form.type === "limit" ? "Limit order placed." : `${futures ? (form.side === "long" ? "Long" : "Short") + " opened" : "Bought"} at $${priceFmt(form.side === "long" ? q.ask : q.bid)}.`, err: "" });
    setForm((f) => ({ ...EMPTY_FORM, side: f.side, type: f.type, leverage: f.leverage }));
  };
  const close = (p) => {
    const r = E.closePosition(eng, p.id, price, candle[E.T]);
    if (!r.error) dispatch({ type: "engine", eng: r.state });
  };
  const cancel = (o) => {
    const r = E.cancelOrder(eng, o.id);
    if (!r.error) dispatch({ type: "engine", eng: r.state });
  };

  // Order preview.
  const amount = num(form.amount);
  const lev = futures ? num(form.leverage, 1) : 1;
  const entry = form.type === "limit" ? num(form.limit) : form.side === "long" ? q.ask : q.bid;
  const size = amount * lev;
  const preview = amount > 0 && entry > 0 ? { size, fee: size * eng.fee, liq: futures ? E.liquidationPrice({ side: form.side, qty: size / entry, entry, margin: amount, fundingPaid: 0, leverage: lev }) : null } : null;
  const progress = (st.idx / data.day.length) * 100;
  const timeNow = utcTime(candle[E.T]);
  const counts = { positions: eng.positions.length, orders: eng.orders.length, history: eng.closed.length };

  return (
    <div className="pt rp-term">
      <header className="pt-bar">
        <div className="pt-market">
          <span className="pt-badge rp-badge"><Rewind size={12} aria-hidden="true" /> Replay</span>
          <div className="rp-when">
            <strong>{run.label}</strong>
            <small>{run.blind ? "Date hidden" : dayLabel(run.date)} · {futures ? "Futures" : "Spot"}</small>
          </div>
          <div className="pt-quote">
            <strong>${priceFmt(price)}</strong>
            <small>Buy ${priceFmt(q.ask)} · Sell ${priceFmt(q.bid)}</small>
          </div>
        </div>
        <div className="pt-figures">
          <div><small>Equity</small><b>${money(equity)}</b></div>
          <div><small>Cash</small><b>${money(eng.cash)}</b></div>
          <div><small>Result</small><b className={equity - run.size >= 0 ? "pt-up" : "pt-down"}>{signed(equity - run.size)}</b></div>
        </div>
        <div className="pt-actions">
          <button type="button" className="pt-icon" onClick={onExit} aria-label="Leave the replay"><X size={16} aria-hidden="true" /><span>Leave</span></button>
        </div>
      </header>

      <div className="rp-controls" role="group" aria-label="Replay controls">
        <button type="button" className={`rp-play ${playing ? "on" : ""}`} onClick={() => setPlaying((p) => !p)} disabled={st.done} aria-label={playing ? "Pause" : "Play"}>
          {playing ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
        </button>
        <button type="button" className="pt-btn" onClick={() => dispatch({ type: "advance", n: 1 })} disabled={st.done} title="Next minute (→)"><StepForward size={15} aria-hidden="true" /> 1 min</button>
        <button type="button" className="pt-btn" onClick={() => dispatch({ type: "advance", n: 15, stopOnEvent: true })} disabled={st.done}><SkipForward size={15} aria-hidden="true" /> 15 min</button>
        <button type="button" className="pt-btn" onClick={() => dispatch({ type: "advance", n: 60, stopOnEvent: true })} disabled={st.done}><FastForward size={15} aria-hidden="true" /> 1 hour</button>
        <div className="pt-seg rp-speed" role="radiogroup" aria-label="Speed">
          {SPEEDS.map((v) => (
            <button key={v} type="button" role="radio" aria-checked={speed === v} className={speed === v ? "on" : ""} onClick={() => setSpeed(v)}>{v}×</button>
          ))}
        </div>
        <label className="rp-check small"><input type="checkbox" checked={pauseOnEvent} onChange={(e) => setPauseOnEvent(e.target.checked)} /> Pause when an order fills or a stop is hit</label>
        <div className="rp-progress" aria-label={`Replay time ${timeNow} UTC`}>
          <span className="rp-clock">{timeNow} UTC</span>
          <div className="rp-bar"><span style={{ width: `${progress}%` }} /></div>
          <button type="button" className="pt-link" onClick={() => dispatch({ type: "finish" })} disabled={st.done}>End now</button>
        </div>
      </div>
      <p className="rp-speed-note">1× is one minute of market time per second; 10× plays an hour in 6 seconds. Space plays or pauses, → steps one minute.</p>

      {st.log.length > 0 && (
        <ul className="rp-log" aria-live="polite">
          {st.log.slice(0, 3).map((e, i) => <li key={`${e.at}-${i}`} className={e.kind}><b>{utcTime(e.at)}</b> {e.text}</li>)}
        </ul>
      )}

      <div className="pt-main">
        <ReplayChart rows={rows} lines={lines} theme={theme} blind={run.blind} label={run.label} />

        <form className="pt-ticket" onSubmit={place} aria-label="Replay order">
          {futures && (
            <div className="pt-seg rp-side" role="tablist" aria-label="Direction">
              <button type="button" role="tab" aria-selected={form.side === "long"} className={`${form.side === "long" ? "on long" : ""}`} onClick={() => setForm((f) => ({ ...f, side: "long" }))}>Long</button>
              <button type="button" role="tab" aria-selected={form.side === "short"} className={`${form.side === "short" ? "on short" : ""}`} onClick={() => setForm((f) => ({ ...f, side: "short" }))}>Short</button>
            </div>
          )}
          <div className="pt-seg" role="tablist" aria-label="Order type">
            {[["market", "Market"], ["limit", "Limit"]].map(([k, l]) => (
              <button key={k} type="button" role="tab" aria-selected={form.type === k} className={form.type === k ? "on" : ""} onClick={() => setForm((f) => ({ ...f, type: k }))}>{l}</button>
            ))}
          </div>
          {form.type === "limit" && (
            <label className="pt-field"><span>{form.side === "long" ? "Buy when the price falls to" : "Sell when the price rises to"}</span>
              <input type="number" step="any" min="0" value={form.limit} onChange={set("limit")} required />
            </label>
          )}
          {futures && (
            <label className="pt-field"><span>Leverage: {form.leverage}×{num(form.leverage) > E.STOP_REQUIRED_ABOVE ? " (stop-loss required)" : ""}</span>
              <input type="range" min="1" max={E.RULES.futures.maxLeverage} step="1" value={form.leverage} onChange={set("leverage")} />
            </label>
          )}
          <label className="pt-field"><span>{futures ? "Margin (USD)" : "Amount (USD)"}</span>
            <input className="pt-input" type="number" step="any" min="0" placeholder="0.00" value={form.amount} onChange={set("amount")} required />
          </label>
          <div className="pt-chips">{[0.1, 0.25, 0.5, 1].map((p) => <button key={p} type="button" onClick={() => amountPct(p)}>{p * 100}%</button>)}</div>
          <div className="pt-levels">
            <label className="pt-field"><span>Stop-loss</span><input type="number" step="any" min="0" placeholder="Optional" value={form.sl} onChange={set("sl")} /></label>
            <label className="pt-field"><span>Take-profit</span><input type="number" step="any" min="0" placeholder="Optional" value={form.tp} onChange={set("tp")} /></label>
          </div>
          <label className="pt-field"><span>Trailing stop % (optional)</span><input type="number" step="any" min="0.1" max="20" value={form.trail} onChange={set("trail")} /></label>
          <dl className="pt-summary">
            <div><dt>{futures ? "Position size" : "You buy"}</dt><dd>{preview ? `$${money(preview.size)} (${qtyFmt(preview.size / entry)} ${coin})` : "–"}</dd></div>
            <div><dt>Fee</dt><dd>{preview ? `$${money(preview.fee)}` : "–"}</dd></div>
            {futures && <div><dt>Liquidation price</dt><dd className="pt-down">{preview?.liq ? `$${priceFmt(preview.liq)}` : "–"}</dd></div>}
          </dl>
          {msg.err && <p className="pt-error" role="alert">{msg.err}</p>}
          {msg.ok && <p className="pt-ok">{msg.ok}</p>}
          <button type="submit" className={`pt-buy ${futures && form.side === "short" ? "short" : ""}`} disabled={st.done}>
            {form.type === "limit" ? "Place limit order" : futures ? `${form.side === "long" ? "Long" : "Short"} ${coin}` : `Buy ${coin}`}
          </button>
          <p className="pt-fine">Replay of a past day with practice money. Orders fill on the next candles: limit orders, stops and targets when a candle reaches them. Within one candle a stop is assumed to come before a target.</p>
        </form>
      </div>

      <section className="pt-book" aria-label="Your replay trades">
        <div className="pt-tabs" role="tablist">
          {TABS.map(([k, l]) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>
              {l}{counts[k] ? <span className="pt-count">{counts[k]}</span> : null}
            </button>
          ))}
        </div>
        {tab === "positions" && (eng.positions.length ? (
          <div className="pt-table-wrap">
            <table className="pt-table">
              <thead><tr><th>Side</th><th className="r">Amount</th><th className="r">Entry</th><th className="r">Break-even</th><th className="r">P/L after fees</th><th>Stop / target</th>{futures && <th className="r">Liquidation</th>}<th /></tr></thead>
              <tbody>
                {eng.positions.map((p) => {
                  const v = E.valueAt(eng, p, price);
                  const stop = E.trailedStop(p);
                  return (
                    <tr key={p.id}>
                      <td data-label="Side"><b className={p.side === "long" ? "pt-up" : "pt-down"}>{futures ? `${p.side === "long" ? "Long" : "Short"} ${p.leverage}×` : "Bought"}</b></td>
                      <td className="r" data-label="Amount">{qtyFmt(p.qty)} {coin}</td>
                      <td className="r" data-label="Entry">${priceFmt(p.entry)}</td>
                      <td className="r" data-label="Break-even">${priceFmt(E.breakEven(eng, p))}</td>
                      <td className={`r ${v.pnl >= 0 ? "pt-up" : "pt-down"}`} data-label="P/L">{signed(v.pnl)}</td>
                      <td data-label="Stop / target">
                        <button type="button" className="pt-link" onClick={() => { setPlaying(false); setDialog({ pos: p }); }}>
                          <Target size={13} aria-hidden="true" /> {stop ? `$${priceFmt(stop)}` : "No stop"} / {p.tp ? `$${priceFmt(p.tp)}` : "No target"}
                        </button>
                        {p.trailPct ? <span className="pt-tag">Trailing {+(p.trailPct * 100).toFixed(2)}%</span> : null}
                      </td>
                      {futures && <td className="r" data-label="Liquidation">${priceFmt(E.liquidationPrice(p))}</td>}
                      <td className="r"><button type="button" className="pt-btn sell" onClick={() => close(p)}>Close</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : <p className="pt-empty">No open positions. Press play, watch the chart, and place an order when you see your setup.</p>)}
        {tab === "orders" && (eng.orders.length ? (
          <div className="pt-table-wrap">
            <table className="pt-table">
              <thead><tr><th>Order</th><th className="r">Price</th><th className="r">{futures ? "Margin" : "Amount"}</th><th>Stop / target</th><th>Placed</th><th /></tr></thead>
              <tbody>
                {eng.orders.map((o) => (
                  <tr key={o.id}>
                    <td data-label="Order">Limit {o.side === "long" ? "buy" : "sell"}{futures ? ` ${o.leverage}×` : ""}</td>
                    <td className="r" data-label="Price">${priceFmt(o.limitPrice)}</td>
                    <td className="r" data-label="Amount">${money(o.amount)}</td>
                    <td data-label="Stop / target">{o.sl ? `$${priceFmt(o.sl)}` : "No stop"} / {o.tp ? `$${priceFmt(o.tp)}` : "No target"}</td>
                    <td data-label="Placed">{utcTime(o.placedAt)}</td>
                    <td className="r"><button type="button" className="pt-btn" onClick={() => cancel(o)}>Cancel</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="pt-empty">No pending orders.</p>)}
        {tab === "history" && (eng.closed.length ? (
          <div className="pt-table-wrap">
            <table className="pt-table">
              <thead><tr><th>Side</th><th>How it closed</th><th className="r">Entry</th><th className="r">Exit</th><th className="r">Fees</th><th className="r">Result</th><th>Time</th></tr></thead>
              <tbody>
                {eng.closed.map((t) => (
                  <tr key={`${t.id}-${t.closedAt}`}>
                    <td data-label="Side">{futures ? `${t.side === "long" ? "Long" : "Short"} ${t.leverage}×` : "Spot"}</td>
                    <td data-label="How it closed"><span className={`pt-tag ${t.reason}`}>{REASONS[t.reason] || t.reason}</span></td>
                    <td className="r" data-label="Entry">${priceFmt(t.entryPrice)}</td>
                    <td className="r" data-label="Exit">${priceFmt(t.exitPrice)}</td>
                    <td className="r" data-label="Fees">${money(t.fees)}</td>
                    <td className={`r ${t.profitLoss >= 0 ? "pt-up" : "pt-down"}`} data-label="Result">{signed(t.profitLoss)}</td>
                    <td data-label="Time">{utcTime(t.openedAt)}–{utcTime(t.closedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="pt-empty">No closed trades yet.</p>)}
      </section>

      {dialog && (
        <LevelsDialog
          pos={dialog.pos}
          price={price}
          eng={eng}
          onClose={() => setDialog(null)}
          onSave={(next) => { dispatch({ type: "engine", eng: next }); setDialog(null); }}
        />
      )}
      {st.done && <Results run={run} eng={eng} onSaved={onSaved} onAgain={onAgain} onNew={onExit} />}
    </div>
  );
}

export default function ReplayPage() {
  const [home, setHome] = useState(null);
  const [error, setError] = useState("");
  const [run, setRun] = useState(null); // { pair, date, mode, size, blind, famous, label, spread }
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [startError, setStartError] = useState("");
  const [attempt, setAttempt] = useState(0);

  const loadHome = useCallback(() => {
    api.get("/api/replay").then((r) => setHome(r.data)).catch((err) => setError(errText(err, "Couldn't load Market Replay.")));
  }, []);
  useEffect(loadHome, [loadHome]);

  const start = async (f) => {
    setLoading(true);
    setStartError("");
    try {
      const r = await api.get(`/api/replay/candles?pair=${encodeURIComponent(f.pair)}&date=${encodeURIComponent(f.date)}`);
      const p = home.pairs.find((x) => x.pair === f.pair);
      setRun({ ...f, label: p?.label || f.pair, spread: p?.spread || 0.0005 });
      setData(r.data);
      setAttempt((a) => a + 1);
      window.scrollTo({ top: 0 });
    } catch (err) {
      setStartError(errText(err, "Couldn't load that day. Try another one."));
    } finally {
      setLoading(false);
    }
  };
  const remove = async (s) => {
    try {
      await api.delete(`/api/replay/sessions/${s.id}`);
      loadHome();
    } catch {
      /* stays in the list */
    }
  };
  const exit = () => {
    setRun(null);
    setData(null);
    loadHome();
  };

  if (error) return <div className="rp"><p className="pt-error" role="alert">{error}</p></div>;
  if (!home) return <div className="rp"><p className="pt-muted">Loading…</p></div>;
  if (!home.owned) return <Pitch home={home} />;
  if (run && data) return <Terminal key={attempt} run={run} data={data} onExit={exit} onAgain={() => setAttempt((a) => a + 1)} onSaved={loadHome} />;
  return <Setup home={home} onStart={start} onDelete={remove} loading={loading} error={startError} />;
}
