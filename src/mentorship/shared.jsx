// src/mentorship/shared.jsx
// Pieces used by both the member and the owners' mentorship screens.
import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { BadgeCheck, BookOpen, Check, CircleAlert, ClipboardCheck, Radio, X } from "lucide-react";
import { normalizeImageUrl } from "../utils/normalizeImageUrl";
import { DAYS, durationLabel, endTime, fmtClock, fmtSession, pct, upcomingSessions } from "./format";

/** The mentor's profile picture, so students can recognise someone they've seen elsewhere;
 *  their initial when there's no picture (or it doesn't load). */
export function MentorAvatar({ name = "", photo, large = false }) {
  const [broken, setBroken] = useState(false);
  const src = !broken && normalizeImageUrl(photo);
  return (
    <span className={`mt-avatar ${large ? "mt-avatar-lg" : ""}`} aria-hidden="true">
      {src ? <img src={src} alt="" loading="lazy" onError={() => setBroken(true)} /> : name.slice(0, 1)}
    </span>
  );
}

// Who checked a mentor's trading record, strongest first. `level` comes from the server
// ("exchange" | "reviewed" | "none"); `verified` is the older yes/no form.
const RECORD_LABELS = {
  exchange: { cls: "verified", Icon: BadgeCheck, text: "Exchange-verified record", title: "Measured by MetaTrader X from a read-only exchange connection" },
  reviewed: { cls: "reviewed", Icon: ClipboardCheck, text: "Record reviewed by MetaTrader X", title: "The owners checked this mentor's statements themselves" },
  none: { cls: "unverified", Icon: CircleAlert, text: "Record not verified", title: "No trading record has been checked yet" },
};

export function RecordLabel({ level, verified, compact = false }) {
  const l = RECORD_LABELS[level || (verified ? "exchange" : "none")] || RECORD_LABELS.none;
  return (
    <span className={`mt-label ${l.cls}`} title={l.title}>
      <l.Icon size={compact ? 13 : 15} aria-hidden="true" /> {l.text}
    </span>
  );
}

/** What the owners checked, for a record they reviewed themselves. */
export function ReviewNote({ review }) {
  if (!review) return null;
  const d = (x) => new Date(x).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  return (
    <p className="mt-muted mt-review-note">
      Reviewed by the owners: {review.checked} ({d(review.from)} to {d(review.to)}).
    </p>
  );
}

/** How the mentor trades (in their own words), so students know what they'd be learning.
 *  Long descriptions are cut to a few lines with a "Read more" toggle. */
export function TradingStyle({ text, short = false }) {
  const [open, setOpen] = useState(false);
  if (!text) {
    return <p className="mt-muted mt-style-missing">This mentor hasn't described their trading style yet.</p>;
  }
  const long = text.length > (short ? 140 : 220);
  return (
    <div className="mt-style">
      <span className="mt-style-title">Trading style</span>
      <p className={long && !open ? "mt-style-text clamp" : "mt-style-text"}>{text}</p>
      {long && (
        <button
          type="button"
          className="mt-link-btn"
          aria-expanded={open}
          onClick={(e) => {
            e.preventDefault(); // inside a mentor pick card, don't select the mentor
            setOpen((o) => !o);
          }}
        >
          {open ? "Show less" : "Read more"}
        </button>
      )}
    </div>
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

export function SessionKind({ kind }) {
  return kind === "live" ? (
    <span className="mt-kind live"><Radio size={13} aria-hidden="true" /> Live session</span>
  ) : (
    <span className="mt-kind"><BookOpen size={13} aria-hidden="true" /> Trade class</span>
  );
}

/** The agreed weekly plan, in the student's time zone. */
export function WeeklyPlan({ sessions = [], timezone }) {
  const sorted = [...sessions].sort((a, b) => a.day - b.day || a.start.localeCompare(b.start));
  return (
    <div className="mt-table-wrap">
      <table className="mt-table">
        <caption className="mt-caption">Every week · times in {timezone}</caption>
        <thead>
          <tr><th>Day</th><th>Time</th><th>Type</th><th>Topic</th></tr>
        </thead>
        <tbody>
          {sorted.map((s, i) => (
            <tr key={i}>
              <td>{DAYS[s.day]}</td>
              <td>{s.start}–{endTime(s.start, s.minutes)} <span className="mt-muted">({durationLabel(s.minutes)})</span></td>
              <td><SessionKind kind={s.kind} /></td>
              <td>{s.topic || <span className="mt-muted">Set by your mentor</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Course outline topics, linking any Academy book attached to them. */
export function OutlineList({ outline = [], books = [] }) {
  return (
    <ol className="mt-outline">
      {outline.map((o, i) => {
        const book = o.bookId && books.find((b) => b.id === o.bookId);
        return (
          <li key={i}>
            <strong>{o.title}</strong>
            {o.detail && <p>{o.detail}</p>}
            {book && (
              <Link to={`/dashboard/learn/${book.id}`} className="mt-book-link">
                <BookOpen size={14} aria-hidden="true" /> Book {book.number}: {book.title}
              </Link>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** The next two weeks of sessions as a dated list. `localZone` adds the viewer's own time. */
export function SessionCalendar({ sessions = [], timezone, localZone, days = 14, empty = "No sessions in the next two weeks." }) {
  const list = useMemo(() => upcomingSessions(sessions, timezone, { days }), [sessions, timezone, days]);
  if (!list.length) return <p className="mt-empty">{empty}</p>;
  const showLocal = localZone && localZone !== timezone;
  return (
    <ul className="mt-calendar">
      {list.map((s) => (
        <li key={`${s.at.getTime()}-${s.kind}`} className={s.kind === "live" ? "live" : ""}>
          <time dateTime={s.at.toISOString()}>
            <strong>{fmtSession(s.at, timezone)}–{fmtClock(s.endsAt, timezone)}</strong>
            <span className="mt-muted">
              {timezone}
              {showLocal ? ` · starts ${fmtClock(s.at, localZone)} your time` : ""}
            </span>
          </time>
          <div>
            <SessionKind kind={s.kind} />
            {s.topic && <span className="mt-calendar-topic">{s.topic}</span>}
            {s.student && <span className="mt-muted">with {s.student}</span>}
          </div>
        </li>
      ))}
    </ul>
  );
}
