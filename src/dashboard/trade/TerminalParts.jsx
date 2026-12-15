// src/dashboard/trade/TerminalParts.jsx
// Pieces shared by the spot and futures practice terminals.
import React, { useState } from "react";
import { X } from "lucide-react";
import api from "../../utils/axiosInstance";
import { errText, money, signed, when } from "./terminalUtils";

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

/** A trade's journal: why it was taken and, once closed, what happened. Saved to `url`. */
export function JournalDialog({ trade, url, onClose, onSaved }) {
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
