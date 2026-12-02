// src/mentorship/shared.jsx
// Pieces used by both the member and the owners' mentorship screens.
import React from "react";
import { BadgeCheck, Check, CircleAlert, X } from "lucide-react";
import { pct } from "./format";

export function RecordLabel({ verified, compact = false }) {
  return verified ? (
    <span className="mt-label verified">
      <BadgeCheck size={compact ? 13 : 15} aria-hidden="true" /> Verified real-money record
    </span>
  ) : (
    <span className="mt-label unverified">
      <CircleAlert size={compact ? 13 : 15} aria-hidden="true" /> Record not verified
    </span>
  );
}

/** Ratios only: win rate, profit factor, drawdown, position size, trades. */
export function StatTiles({ stats }) {
  if (!stats) return null;
  const months = stats.months ?? stats.monthlyTrades?.length;
  const tiles = [
    ["Win rate", pct(stats.winRate)],
    ["Profit factor", stats.profitFactor != null ? stats.profitFactor.toFixed(2) : stats.noLosses ? "No losses" : "–"],
    ["Max drawdown", pct(stats.maxDrawdown)],
    ["Avg position", stats.positionSize != null ? `${pct(stats.positionSize)} of account` : "–"],
    ["Trades", months ? `${stats.trades} in ${months} months` : String(stats.trades ?? "–")],
  ];
  return (
    <dl className="mt-tiles">
      {tiles.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Each standard with what's required, what was measured and whether it passed. */
export function ChecksTable({ checks }) {
  if (!checks?.length) return null;
  return (
    <div className="mt-table-wrap">
      <table className="mt-table">
        <thead>
          <tr>
            <th>Standard</th>
            <th>Required</th>
            <th>Measured</th>
            <th aria-label="Result" />
          </tr>
        </thead>
        <tbody>
          {checks.map((c) => (
            <tr key={c.id} className={c.passed ? "pass" : "fail"}>
              <td>{c.label}</td>
              <td>{c.required}</td>
              <td>{c.actual}</td>
              <td>
                {c.passed ? <Check size={16} aria-label="Passed" /> : <X size={16} aria-label="Not passed" />}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function StandardsList({ standards }) {
  if (!standards) return null;
  const items = [
    `${standards.minMonthlyTrades}+ trades in each of the last ${standards.months} months`,
    `${standards.minTrades}+ trades in total`,
    `Win rate of ${pct(standards.minWinRate, 0)} or more`,
    `Profit factor of ${standards.minProfitFactor} or more`,
    `Maximum drawdown of ${pct(standards.maxDrawdown, 0)} or less`,
    "Consistent risk per trade (steady position sizes)",
  ];
  return (
    <ul className="mt-checklist">
      {items.map((t) => (
        <li key={t}>
          <Check size={15} aria-hidden="true" /> {t}
        </li>
      ))}
    </ul>
  );
}
