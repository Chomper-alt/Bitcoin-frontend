// src/dashboard/trade/TerminalParts.jsx
// Pieces shared by the spot and futures practice terminals.
import React, { useEffect, useState } from "react";
import { Check, X } from "lucide-react";
import api from "../../utils/axiosInstance";
import { errText, money, num, signed, when } from "./terminalUtils";
import "./analytics.css";

/** The Spot / Futures switch in the terminal's top bar. */
export function MarketSwitch({ market, onChange }) {
  return (
    <div className="pt-switch" role="tablist" aria-label="Market">
      {[["spot", "Spot"], ["futures", "Futures"]].map(([k, l]) => (
        <button key={k} type="button" role="tab" aria-selected={market === k} className={market === k ? "on" : ""} onClick={() => onChange(k)}>{l}</button>
      ))}
    </div>
  );
}

/**
 * Close all or part of a position. `estimate(share)` gives { value, pl } for that share (0-1) at
 * the current price; `onConfirm(percent)` closes it (100 = everything).
 */
export function CloseDialog({ title, verb, intro, estimate, onConfirm, onClose }) {
  const [pct, setPct] = useState(100);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const est = estimate(pct / 100);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await onConfirm(pct);
    } catch (err) {
      setError(errText(err, "Couldn't close the position."));
      setBusy(false);
    }
  };
  return (
    <div className="pt-modal" role="dialog" aria-modal="true" aria-labelledby="pt-close-title">
      <button type="button" className="pt-backdrop" onClick={onClose} aria-label="Close" />
      <form className="pt-sheet" onSubmit={submit}>
        <div className="pt-sheet-head"><h3 id="pt-close-title">{title}</h3><button type="button" className="pt-x" onClick={onClose} aria-label="Close"><X size={18} /></button></div>
        <p className="pt-muted">{intro}</p>
        <div className="pt-amount-head"><span>How much</span><b>{pct}%</b></div>
        <input type="range" min="5" max="100" step="5" value={pct} onChange={(e) => setPct(Number(e.target.value))} aria-label="Share of the position to close" />
        <div className="pt-chips">
          {[25, 50, 75, 100].map((n) => <button key={n} type="button" className={pct === n ? "on" : ""} onClick={() => setPct(n)}>{n === 100 ? "All" : `${n}%`}</button>)}
        </div>
        <dl className="pt-summary">
          <div><dt>Worth now</dt><dd>{est ? `$${money(est.value)}` : "–"}</dd></div>
          <div><dt>Result of this part, after fees</dt><dd className={num(est?.pl) >= 0 ? "pt-up" : "pt-down"}>{est ? signed(est.pl) : "–"}</dd></div>
        </dl>
        {pct < 100 && <p className="pt-muted">The rest stays open with the same stop-loss and take-profit.</p>}
        {error && <p className="pt-error" role="alert">{error}</p>}
        <button type="submit" className="pt-btn primary" disabled={busy}>{busy ? "Closing…" : pct === 100 ? `${verb} all` : `${verb} ${pct}%`}</button>
      </form>
    </div>
  );
}

/** "Trailing 2%" for a position or order with a trailing stop. */
export function TrailTag({ of: t }) {
  if (!t?.trailPct) return null;
  return <span className="pt-trail" title="The stop follows the price and only tightens">Trailing {+(t.trailPct * 100).toFixed(2)}%</span>;
}

/** Choose setup tags: the member's own and suggested ones, or a new one. */
export function TagPicker({ tags, known, max, onChange }) {
  const [draft, setDraft] = useState("");
  const same = (a, b) => a.toLowerCase() === b.toLowerCase();
  const has = (t) => tags.some((x) => same(x, t));
  const toggle = (t) => onChange(has(t) ? tags.filter((x) => !same(x, t)) : [...tags, t]);
  const add = () => {
    const t = draft.replace(/\s+/g, " ").trim();
    if (t && !has(t) && tags.length < max) onChange([...tags, known.find((k) => same(k, t)) || t]);
    setDraft("");
  };
  const shown = [...known, ...tags.filter((t) => !known.some((k) => same(k, t)))];
  const full = tags.length >= max;
  return (
    <fieldset className="pt-tags">
      <legend>Setup tags (up to {max})</legend>
      <div className="pt-tag-list">
        {shown.map((t) => (
          <button key={t} type="button" aria-pressed={has(t)} className={has(t) ? "on" : ""} disabled={full && !has(t)} onClick={() => toggle(t)}>{has(t) && <Check size={12} aria-hidden="true" />} {t}</button>
        ))}
      </div>
      <div className="pt-tag-add">
        <input value={draft} maxLength={24} placeholder="Your own tag" aria-label="Your own tag" disabled={full} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }} />
        <button type="button" className="pt-btn" onClick={add} disabled={full || !draft.trim()}>Add</button>
      </div>
    </fieldset>
  );
}

/**
 * A trade's journal: why it was taken and, once closed, what happened. Saved to `url`. Members
 * with Advanced Analytics can also tag the setup (`market`: "spot" or "futures").
 */
export function JournalDialog({ trade, url, market, onClose, onSaved }) {
  const [tagging, setTagging] = useState(null); // { tags: known, max } with Advanced Analytics
  const [tags, setTags] = useState(trade.tags || []);
  useEffect(() => {
    if (!market) return undefined;
    let live = true;
    api.get("/api/analytics/tags").then((r) => live && r.data?.owned && setTagging(r.data)).catch(() => {});
    return () => {
      live = false;
    };
  }, [market]);
  const [note, setNote] = useState(trade.note || "");
  const [review, setReview] = useState(trade.review || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.put(url, { note, review });
      if (tagging && tags.join("|") !== (trade.tags || []).join("|")) await api.put(`/api/analytics/trades/${market}/${trade._id}/tags`, { tags });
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
        {tagging && <TagPicker tags={tags} known={tagging.tags} max={tagging.max} onChange={setTags} />}
        {error && <p className="pt-error" role="alert">{error}</p>}
        <button type="submit" className="pt-btn primary" disabled={busy}>{busy ? "Saving…" : "Save"}</button>
      </form>
    </div>
  );
}

/** Stats cards for a practice balance; `extra` adds cards (label, value, sub). */
export function StatsPanel({ stats, extra = [] }) {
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
    ...extra,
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
