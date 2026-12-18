// src/dashboard/trade/AnalyticsPage.jsx
// Advanced Analytics, a Shop tool: what works and what doesn't in a member's own closed spot and
// futures practice trades. All figures come from the server (bitcoin-backend services/analytics.js).
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ChartColumn, Lock, Tag, X } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import api from "../../utils/axiosInstance";
import { loadCart, saveCart } from "../../shop/cart";
import { errText, money, num, signed, when } from "./terminalUtils";
import { TagPicker } from "./TerminalParts";
import "./PracticeTerminal.css";
import "./replay.css";
import "./analytics.css";

const PERIODS = [["reset", "Since my last reset"], ["30", "Last 30 days"], ["90", "Last 90 days"], ["all", "All time"]];
const MARKETS = [["all", "All"], ["spot", "Spot"], ["futures", "Futures"]];
const REASONS = { manual: "Closed by you", "stop-loss": "Stop-loss", "trailing-stop": "Trailing stop", "take-profit": "Take-profit", liquidation: "Liquidated" };
const DAYS = { Mon: "Monday", Tue: "Tuesday", Wed: "Wednesday", Thu: "Thursday", Fri: "Friday", Sat: "Saturday", Sun: "Sunday" };
const hh = (h) => `${String(h).padStart(2, "0")}:00`;
const GROUPS = [
  ["byCoin", "Coin", (k) => k.replace("USDT", "/USDT")],
  ["byTag", "Setup tag", (k) => k],
  ["byWeekday", "Weekday", (k) => DAYS[k] || k],
  ["byHour", "Hour", (k) => `${hh(k)}–${hh((k + 1) % 24)}`],
  ["bySide", "Long or short", (k) => (k === "long" ? "Long" : "Short")],
  ["byReason", "How it closed", (k) => REASONS[k] || k],
];
const rFmt = (v) => (v == null ? "–" : `${v > 0 ? "+" : ""}${v.toFixed(2)}R`);
const pct = (v) => (v == null ? "–" : `${v}%`);
const tone = (v) => (v == null || v === 0 ? "" : v > 0 ? "pt-up" : "pt-down");

function Pitch({ home }) {
  const navigate = useNavigate();
  const add = () => {
    const cart = loadCart();
    if (!cart.includes(home.item.id)) saveCart([...cart, home.item.id]);
    navigate("/dashboard/shop/loyalty");
  };
  return (
    <div className="rp">
      <Link to="/dashboard/trade" className="rp-back"><ArrowLeft size={16} aria-hidden="true" /> Practice trading</Link>
      <header className="rp-hero">
        <span className="rp-eyebrow"><ChartColumn size={14} aria-hidden="true" /> Shop tool</span>
        <h2>{home.item.label}</h2>
        <p>Find out which of your trades work, and which cost you. It reads the practice trades you've already closed, so there's nothing to set up.</p>
        <div className="rp-buy">
          <span className="rp-price">${home.item.priceUsd}</span>
          <span className="pt-muted">one payment, yours to keep</span>
          <button type="button" className="mx-btn mx-btn-primary" onClick={add}><Lock size={14} aria-hidden="true" /> {loadCart().includes(home.item.id) ? "In your cart: go to the shop" : "Add to cart"}</button>
        </div>
      </header>
      <section className="rp-card">
        <h3>What you'll see</h3>
        <ul className="rp-list">
          <li><strong>Your results curve:</strong> how your closed trades add up over time.</li>
          <li><strong>Results by group:</strong> coin, setup tag, weekday, hour, long or short, and how each trade closed.</li>
          <li><strong>Results in R:</strong> each result compared with the risk you took, so small and large trades can be compared fairly.</li>
          <li><strong>Best and worst point:</strong> how far each trade went for and against you before it closed.</li>
          <li><strong>Setup tags:</strong> label trades (Breakout, Pullback or your own) and compare them.</li>
        </ul>
        <p className="pt-muted">It looks back at practice trades only. Past results don't predict future ones, and it gives no trading signals.</p>
      </section>
    </div>
  );
}

function CurveTip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div className="an-tip">
      <strong>{signed(p.total)}</strong>
      <span>After trade {p.n}{p.at ? ` · ${when(p.at)}` : ""}</span>
      {p.at && <span>This trade: {signed(p.result)}</span>}
    </div>
  );
}

function Curve({ curve }) {
  const data = [{ n: 0, total: 0 }, ...curve.map((c, i) => ({ ...c, n: i + 1 }))];
  const last = data.at(-1).total;
  return (
    <section className="rp-card">
      <h3>Results curve</h3>
      <p className="pt-muted an-sub">Your closed trades added up, after fees. Now {signed(last)} over {curve.length} trade{curve.length === 1 ? "" : "s"}.</p>
      <div className="an-curve" role="img" aria-label={`Results curve: ${signed(last)} after ${curve.length} trades`}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--border-color)" />
            <XAxis dataKey="n" type="number" domain={[0, "dataMax"]} allowDecimals={false} tick={{ fill: "var(--text-secondary)", fontSize: 12 }} tickLine={false} axisLine={false} />
            <YAxis width={64} tick={{ fill: "var(--text-secondary)", fontSize: 12 }} tickLine={false} axisLine={false} tickFormatter={(v) => `${v < 0 ? "-" : ""}$${Math.abs(v).toLocaleString("en-US", { notation: "compact" })}`} />
            <ReferenceLine y={0} stroke="var(--border-strong)" />
            <Tooltip content={<CurveTip />} cursor={{ stroke: "var(--text-secondary)", strokeWidth: 1 }} />
            <Area type="linear" dataKey="total" baseValue={0} stroke="var(--accent)" strokeWidth={2} fill="var(--accent)" fillOpacity={0.1} dot={false} activeDot={{ r: 4, stroke: "var(--card-bg)", strokeWidth: 2 }} isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <p className="an-axis">Trade number, oldest to newest</p>
    </section>
  );
}

/** Net result as a bar from a centre line: right for a gain, left for a loss. */
function NetBar({ value, max }) {
  const w = max ? (Math.abs(value) / max) * 50 : 0;
  return <span className="an-bar" aria-hidden="true"><span className={value >= 0 ? "up" : "down"} style={{ width: `${w}%` }} /></span>;
}

function Groups({ data }) {
  const [by, setBy] = useState("byCoin");
  const [, label, name] = GROUPS.find(([k]) => k === by);
  const rows = data[by];
  const max = Math.max(...rows.map((g) => Math.abs(g.net)), 0);
  return (
    <section className="rp-card">
      <h3>Results by group</h3>
      <div className="an-pick" role="group" aria-label="Group trades by">
        {GROUPS.map(([k, l]) => <button key={k} type="button" aria-pressed={by === k} className={by === k ? "on" : ""} onClick={() => setBy(k)}>{l}</button>)}
      </div>
      <div className="pt-table-wrap">
        <table className="pt-table an-groups">
          <thead><tr><th>{label}</th><th className="r">Trades</th><th className="r">Win rate</th><th className="r">Average</th><th className="r">Average R</th><th className="r">Net result</th><th aria-hidden="true" className="an-bar-cell" /></tr></thead>
          <tbody>
            {rows.map((g) => (
              <tr key={g.key} className={g.few ? "few" : ""}>
                <td data-label={label}><b>{name(g.key)}</b></td>
                <td className="r" data-label="Trades">{g.trades}{g.few ? <span title={`Fewer than ${data.few} trades`}>*</span> : null}</td>
                <td className="r" data-label="Win rate">{pct(g.winRate)}</td>
                <td className="r" data-label="Average">{signed(g.average)}</td>
                <td className="r" data-label="Average R">{rFmt(g.averageR)}</td>
                <td className={`r ${tone(g.net)}`} data-label="Net result">{signed(g.net)}</td>
                <td className="an-bar-cell"><NetBar value={g.net} max={max} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.some((g) => g.few) && <p className="pt-muted">* Fewer than {data.few} trades: too few to tell a pattern from luck.</p>}
      {(by === "byWeekday" || by === "byHour") && <p className="pt-muted">By when the trade was opened, in your time zone ({data.tz}).</p>}
      {by === "byTag" && <p className="pt-muted">A trade with two tags counts in both. Add tags in the trade list below, or in a trade's journal.</p>}
    </section>
  );
}

function RCard({ r }) {
  const max = Math.max(...r.bands.map((b) => b.trades), 0);
  return (
    <section className="rp-card">
      <h3>Results in R</h3>
      <p className="pt-muted an-sub">1R is what you stood to lose at your first stop-loss. Losing the planned amount is -1R; making twice that is +2R.</p>
      {r.trades ? (
        <>
          <dl className="an-facts">
            <div><dt>Average per trade</dt><dd className={tone(r.average)}>{rFmt(r.average)}</dd></div>
            <div><dt>Total</dt><dd className={tone(r.total)}>{rFmt(r.total)}</dd></div>
            <div><dt>Best</dt><dd>{rFmt(r.best)}</dd></div>
            <div><dt>Worst</dt><dd>{rFmt(r.worst)}</dd></div>
          </dl>
          <ul className="an-bands" aria-label="Trades by result in R">
            {r.bands.map((b) => (
              <li key={b.label}><span>{b.label}</span><span className="an-band" aria-hidden="true"><span style={{ width: `${max ? (b.trades / max) * 100 : 0}%` }} /></span><b>{b.trades}</b></li>
            ))}
          </ul>
        </>
      ) : <p className="pt-empty">Set a stop-loss on your trades to see results in R.</p>}
      {r.withoutStop > 0 && <p className="pt-muted">{r.withoutStop} trade{r.withoutStop === 1 ? " isn't" : "s aren't"} counted here: no known first stop-loss, so the risk isn't known.</p>}
      {r.estimated > 0 && <p className="pt-muted">{r.estimated} older trade{r.estimated === 1 ? " uses" : "s use"} the last stop-loss set, because the first one wasn't kept back then.</p>}
    </section>
  );
}

function MovesCard({ m, left }) {
  const cols = [["Winners", m.winners], ["Losers", m.losers]];
  return (
    <section className="rp-card">
      <h3>Before they closed</h3>
      <p className="pt-muted an-sub">The furthest the price went for and against your trades while they were open, on average.</p>
      {m.measured ? (
        <>
          <div className="pt-table-wrap">
            <table className="pt-table">
              <thead><tr><th /><th className="r">Trades</th><th className="r">For you</th><th className="r">Against you</th></tr></thead>
              <tbody>
                {cols.map(([l, c]) => (
                  <tr key={l}>
                    <td data-label="Trades that were"><b>{l}</b></td>
                    <td className="r" data-label="Trades">{c.trades}</td>
                    <td className="r" data-label="For you">{pct(c.forPct)}{c.forR != null && <small className="pt-togo">{c.forR}R</small>}</td>
                    <td className="r" data-label="Against you">{pct(c.againstPct)}{c.againstR != null && <small className="pt-togo">{c.againstR}R</small>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="rp-list an-reads">
            {m.winnersKept != null && <li>Your winners closed with <b>{Math.round(m.winnersKept)}%</b> of their best move, on average.</li>}
            {m.losersWithR > 0 && <li><b>{m.losersOnceUp1R}</b> of {m.losersWithR} losing trades had been up 1R or more first.</li>}
          </ul>
          <p className="pt-muted">From market candles during each trade, so the first and last moments can be missed.</p>
        </>
      ) : left ? null : <p className="pt-empty">Past prices aren't available right now. Open this page again later.</p>}
      {left > 0 && <p className="pt-muted" role="status">Checking past prices: {left} trade{left === 1 ? "" : "s"} to go.</p>}
    </section>
  );
}

function TagsDialog({ trade, known, max, onClose, onSaved }) {
  const [tags, setTags] = useState(trade.tags);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.put(`/api/analytics/trades/${trade.market}/${trade.id}/tags`, { tags });
      onSaved();
    } catch (err) {
      setError(errText(err, "Couldn't save the tags."));
      setBusy(false);
    }
  };
  return (
    <div className="pt-modal" role="dialog" aria-modal="true" aria-labelledby="an-tags-title">
      <button type="button" className="pt-backdrop" onClick={onClose} aria-label="Close" />
      <form className="pt-sheet" onSubmit={save}>
        <div className="pt-sheet-head"><h3 id="an-tags-title">Setup tags</h3><button type="button" className="pt-x" onClick={onClose} aria-label="Close"><X size={18} /></button></div>
        <p className="pt-muted">{trade.pair} · {when(trade.openedAt)} · {signed(trade.result)}</p>
        <TagPicker tags={tags} known={known} max={max} onChange={setTags} />
        {error && <p className="pt-error" role="alert">{error}</p>}
        <button type="submit" className="pt-btn primary" disabled={busy}>{busy ? "Saving…" : "Save"}</button>
      </form>
    </div>
  );
}

function TradeList({ data, onTag }) {
  return (
    <section className="rp-card">
      <h3>Your trades</h3>
      <div className="pt-table-wrap">
        <table className="pt-table">
          <thead><tr><th>Coin</th><th>Opened</th><th>How it closed</th><th className="r">For / against</th><th className="r">R</th><th className="r">Result</th><th>Tags</th></tr></thead>
          <tbody>
            {data.list.map((t) => (
              <tr key={`${t.market}-${t.id}`}>
                <td data-label="Coin"><b>{t.pair}</b><small className="pt-togo">{t.market === "spot" ? "Spot" : `${t.side === "long" ? "Long" : "Short"} ${t.leverage}×`}</small></td>
                <td data-label="Opened">{when(t.openedAt)}</td>
                <td data-label="How it closed">{REASONS[t.reason] || t.reason}</td>
                <td className="r" data-label="For / against">{t.best ? `${t.best.forPct}% / ${t.best.againstPct}%` : "–"}</td>
                <td className="r" data-label="R">{rFmt(t.r)}</td>
                <td className={`r ${tone(t.result)}`} data-label="Result">{signed(t.result)}</td>
                <td data-label="Tags"><button type="button" className="pt-link" onClick={() => onTag(t)}><Tag size={13} aria-hidden="true" /> {t.tags.length ? t.tags.join(", ") : "Add tags"}</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data.summary.trades > data.list.length && <p className="pt-muted">The latest {data.list.length} of {data.summary.trades} trades. The figures above use all of them.</p>}
    </section>
  );
}

export default function AnalyticsPage() {
  const [filter, setFilter] = useState({ market: "all", period: "reset" });
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [left, setLeft] = useState(0);
  const [tagging, setTagging] = useState(null);
  const latest = useRef(0); // only the newest request may change the page

  const load = useCallback(async () => {
    const run = ++latest.current;
    const current = () => run === latest.current;
    const get = async () => {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
      const r = await api.get(`/api/analytics?market=${filter.market}&period=${filter.period}&tz=${encodeURIComponent(tz)}`);
      if (current()) setData(r.data);
      return r.data;
    };
    try {
      setError("");
      const first = await get();
      let todo = first.owned ? first.unmeasured : 0;
      if (current()) setLeft(todo);
      // Best and worst prices are looked up a few trades at a time, then kept.
      let any = false;
      while (todo > 0 && current()) {
        const r = await api.post("/api/analytics/measure", filter).catch(() => null);
        if (!r?.data?.measured) break;
        any = true;
        todo = r.data.remaining;
        if (current()) setLeft(todo);
      }
      if (any && current()) await get();
    } catch (err) {
      if (current()) setError(errText(err, "Couldn't load your analytics."));
    } finally {
      if (current()) setLeft(0);
    }
  }, [filter]);
  useEffect(() => {
    load();
    return () => {
      latest.current += 1;
    };
  }, [load]);

  if (!data) return <div className="rp">{error ? <p className="pt-error" role="alert">{error}</p> : <p className="pt-muted">Loading…</p>}</div>;
  if (!data.owned) return <Pitch home={data} />;
  const s = data.summary;
  const cards = [
    ["Closed trades", s.trades],
    ["Win rate", pct(s.winRate)],
    ["Net result", signed(s.netProfit), tone(s.netProfit)],
    ["Average per trade", s.expectancy == null ? "–" : signed(s.expectancy), tone(s.expectancy)],
    ["Profit factor", s.profitFactor ?? "–"],
    ["Fees paid", `$${money(s.feesPaid)}`],
  ];
  return (
    <div className="rp an">
      <Link to="/dashboard/trade" className="rp-back"><ArrowLeft size={16} aria-hidden="true" /> Practice trading</Link>
      <header className="an-head">
        <h2>Advanced Analytics</h2>
        <div className="an-filters">
          <div className="pt-seg" role="group" aria-label="Market">
            {MARKETS.map(([k, l]) => <button key={k} type="button" aria-pressed={filter.market === k} className={filter.market === k ? "on" : ""} onClick={() => setFilter((f) => ({ ...f, market: k }))}>{l}</button>)}
          </div>
          <select aria-label="Period" value={filter.period} onChange={(e) => setFilter((f) => ({ ...f, period: e.target.value }))}>
            {PERIODS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </div>
      </header>
      {error && <p className="pt-error" role="alert">{error}</p>}
      {num(s.trades) === 0 ? (
        <section className="rp-card"><p className="pt-empty">No closed trades here yet. Close a practice trade, or choose a longer period.</p></section>
      ) : (
        <>
          <div className="pt-stats">{cards.map(([l, v, c]) => <div key={l} className="pt-stat-card"><span>{l}</span><strong className={c || ""}>{v}</strong></div>)}</div>
          <Curve curve={data.curve} />
          <Groups data={data} />
          <div className="an-two"><RCard r={data.r} /><MovesCard m={data.moves} left={left} /></div>
          <TradeList data={data} onTag={setTagging} />
        </>
      )}
      <p className="pt-muted">Practice trades only. Older timed trades and Market Replay aren't included. Past results don't predict future ones.</p>
      {tagging && <TagsDialog trade={tagging} known={data.tags} max={5} onClose={() => setTagging(null)} onSaved={() => { setTagging(null); load(); }} />}
    </div>
  );
}
