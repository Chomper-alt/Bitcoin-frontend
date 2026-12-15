// src/mentorship/StudentJournal.jsx
// Mentors: a student's practice trading journal and stats (since their last balance reset),
// spot and futures.
// The server only answers for students the mentor teaches.
import React, { useEffect, useState } from "react";
import { BookOpen } from "lucide-react";
import api from "../utils/axiosInstance";

const money = (v) => Number(v || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const signed = (v) => `${Number(v) >= 0 ? "+" : "-"}$${money(Math.abs(Number(v)))}`;
const when = (d) => (d ? new Date(d).toLocaleDateString([], { day: "numeric", month: "short" }) : "");
const REASONS = { manual: "Sold", "stop-loss": "Stop-loss", "take-profit": "Take-profit", liquidation: "Liquidated" };

export default function StudentJournal({ studentId }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!studentId) return undefined;
    let live = true;
    api
      .get(`/api/practice/students/${studentId}/journal`)
      .then((r) => live && setData(r.data))
      .catch(() => live && setError("The practice journal couldn't be loaded."));
    return () => {
      live = false;
    };
  }, [studentId]);
  if (error) return <section className="mt-card"><p className="mt-muted">{error}</p></section>;
  if (!data) return null;
  const s = data.stats;
  return (
    <section className="mt-card" aria-labelledby="sj-title">
      <h3 id="sj-title"><BookOpen size={18} aria-hidden="true" /> Practice journal</h3>
      <div className="mt-stats">
        <div className="mt-stat"><small>Closed trades</small><b>{s.trades}</b></div>
        <div className="mt-stat"><small>Win rate</small><b>{s.winRate == null ? "–" : `${s.winRate}%`}</b></div>
        <div className="mt-stat"><small>Average per trade</small><b>{s.expectancy == null ? "–" : signed(s.expectancy)}</b></div>
        <div className="mt-stat"><small>Win / loss size</small><b>{s.payoff == null ? "–" : `${s.payoff}×`}</b></div>
        <div className="mt-stat"><small>Largest drop</small><b>{s.maxDrawdownPct}%</b></div>
      </div>
      <p className="mt-muted">Stats cover the student's current ${money(data.size)} spot practice balance. Their notes say why they took each trade and what they learned.</p>
      {data.futures && (
        <>
          <h4 className="sj-sub">Futures</h4>
          <div className="mt-stats">
            <div className="mt-stat"><small>Closed trades</small><b>{data.futures.stats.trades}</b></div>
            <div className="mt-stat"><small>Win rate</small><b>{data.futures.stats.winRate == null ? "–" : `${data.futures.stats.winRate}%`}</b></div>
            <div className="mt-stat"><small>Average per trade</small><b>{data.futures.stats.expectancy == null ? "–" : signed(data.futures.stats.expectancy)}</b></div>
            <div className="mt-stat"><small>Liquidations</small><b className={data.futures.stats.liquidations ? "mt-down" : ""}>{data.futures.stats.liquidations}</b></div>
            <div className="mt-stat"><small>Longs / shorts</small><b>{data.futures.stats.longs} / {data.futures.stats.shorts}</b></div>
          </div>
        </>
      )}
      {data.trades.length ? (
        <ul className="mt-list sj-list">
          {data.trades.map((t) => (
            <li key={t.id}>
              <div className="sj-row">
                <b>{t.pair}</b>
                {t.market === "futures" && <span className={`sj-tag ${t.side}`}>{t.side === "long" ? "Long" : "Short"} {t.leverage}×</span>}
                <span className="mt-muted">{when(t.openedAt)}{t.status === "closed" ? ` · ${t.market === "futures" && t.closeReason === "manual" ? "Closed" : REASONS[t.closeReason] || "Closed"} ${when(t.closedAt)}` : " · open"}</span>
                <span>{t.stopLoss ? `Stop $${t.stopLoss}` : "No stop"}{t.takeProfit ? ` · Target $${t.takeProfit}` : ""}</span>
                {t.profitLoss != null && <b className={t.profitLoss >= 0 ? "mt-up" : "mt-down"}>{signed(t.profitLoss)}</b>}
              </div>
              {t.note && <p className="sj-note"><b>Why:</b> {t.note}</p>}
              {t.review && <p className="sj-note"><b>Learned:</b> {t.review}</p>}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-muted">No trades with the new practice terminal yet.</p>
      )}
    </section>
  );
}
