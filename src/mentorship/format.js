// src/mentorship/format.js
// Formatting helpers and labels for the mentorship screens.

export const errText = (err, fallback) => err?.response?.data?.message || fallback;
export const pct = (x, places = 1) => (x == null ? "–" : `${(x * 100).toFixed(places)}%`);
export const fmtDate = (v) => (v ? new Date(v).toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" }) : "");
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
