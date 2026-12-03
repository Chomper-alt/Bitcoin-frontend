// src/mentorship/format.js
// Formatting helpers and labels for the mentorship screens.

export const errText = (err, fallback) => err?.response?.data?.message || fallback;
export const pct = (x, places = 1) => (x == null ? "–" : `${(x * 100).toFixed(places)}%`);
export const fmtDate = (v) => (v ? new Date(v).toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" }) : "");
// Calendar days entered without a time (stored as midnight UTC): show the same day everywhere.
export const fmtDay = (v) => (v ? new Date(v).toLocaleDateString([], { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }) : "");
export const fmtDateTime = (v) =>
  v ? new Date(v).toLocaleString([], { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "";

export const STATUS_LABELS = {
  submitted: "In review",
  interview: "Interview stage",
  appointed: "Appointed",
  rejected: "Not accepted",
  withdrawn: "Withdrawn",
};

export const EXCHANGE_LABELS = { binance: "Binance", bybit: "Bybit" };

// How the owners hired staff they add directly (same list as the server).
export const HIRE_METHODS = {
  employee: "Existing employee",
  "in-person": "In-person interview",
  seminar: "Met at a seminar or event",
  referral: "Referral",
  other: "Other",
};

// ---------- Schedules ----------
// Weekly times are stored as a weekday (0 = Sunday) and "HH:MM" in the student's time zone.
export const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const DAYS_SHORT = DAYS.map((d) => d.slice(0, 3));
export const MENTORSHIP_STATUS = {
  requested: "Waiting for the mentor",
  planning: "Mentor is building your plan",
  proposed: "Plan ready for you to review",
  "awaiting-payment": "Plan agreed: ready to pay",
  active: "Active",
  declined: "Declined",
  cancelled: "Cancelled",
  ended: "Ended",
};

export const localTimeZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
};

export const timeZones = () => {
  try {
    return Intl.supportedValuesOf("timeZone");
  } catch {
    return [localTimeZone(), "UTC"];
  }
};

export const toMinutes = (hhmm) => {
  const [h, m] = String(hhmm || "").split(":").map(Number);
  return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : null;
};
export const fromMinutes = (n) => `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
export const endTime = (start, minutes) => fromMinutes(Math.min(24 * 60 - 1, toMinutes(start) + minutes));
export const durationLabel = (m) => (m % 60 ? `${m} min` : `${m / 60} hour${m === 60 ? "" : "s"}`);

// Wall-clock parts of an instant in a time zone.
const partsIn = (date, timeZone) => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    weekday: "short",
  }).formatToParts(date);
  const get = (t) => parts.find((p) => p.type === t)?.value;
  return { y: +get("year"), m: +get("month"), d: +get("day"), h: +get("hour") % 24, min: +get("minute"), weekday: DAYS_SHORT.indexOf(get("weekday")) };
};

// The instant when it's y-m-d hh:mm in a time zone.
const instantIn = (y, m, d, minutes, timeZone) => {
  const guess = Date.UTC(y, m - 1, d, Math.floor(minutes / 60), minutes % 60);
  const p = partsIn(new Date(guess), timeZone);
  const offset = Date.UTC(p.y, p.m - 1, p.d, p.h, p.min) - guess;
  return new Date(guess - offset);
};

/** The weekly sessions as dated instants over the next `days` days, soonest first. */
export function upcomingSessions(sessions = [], timeZone = "UTC", { days = 14, from = new Date() } = {}) {
  const out = [];
  for (let i = 0; i < days; i++) {
    const p = partsIn(new Date(from.getTime() + i * 86400000), timeZone);
    for (const s of sessions) {
      if (s.day !== p.weekday) continue;
      const at = instantIn(p.y, p.m, p.d, toMinutes(s.start), timeZone);
      if (at.getTime() + s.minutes * 60000 > from.getTime()) out.push({ ...s, at, endsAt: new Date(at.getTime() + s.minutes * 60000) });
    }
  }
  return out.sort((a, b) => a.at - b.at);
}

export const fmtSession = (at, timeZone) =>
  at.toLocaleString([], { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", ...(timeZone ? { timeZone } : {}) });
export const fmtClock = (at, timeZone) => at.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", ...(timeZone ? { timeZone } : {}) });
