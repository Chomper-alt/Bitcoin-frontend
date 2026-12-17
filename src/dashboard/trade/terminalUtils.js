// src/dashboard/trade/terminalUtils.js
// Formatting and live prices shared by the spot and futures practice terminals.
import { useEffect, useState } from "react";
import api from "../../utils/axiosInstance";

export const num = (v, fb = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fb;
};
export const money = (v) => num(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const signed = (v) => `${num(v) >= 0 ? "+" : "-"}$${money(Math.abs(num(v)))}`;
export const priceFmt = (v) => {
  const n = num(v);
  const digits = n >= 1000 ? 2 : n >= 1 ? 4 : 6;
  return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: digits });
};
export const qtyFmt = (v) => num(v).toLocaleString("en-US", { maximumFractionDigits: 8 });
export const sizeLabel = (n) => (n >= 1000 ? `$${n / 1000}k` : `$${n}`);
export const when = (d) => (d ? new Date(d).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "");
export const errText = (err, fb) => err?.response?.data?.message || fb;
/** What a closed position paid in fees and funding, including the parts closed earlier. */
export const feesOf = (t) => (t.entryFee || 0) + (t.exitFee || 0) + (t.partials || []).reduce((s, x) => s + (x.entryFeeShare || 0), 0);
export const fundingOf = (t) => (t.fundingPaid || 0) + (t.partials || []).reduce((s, x) => s + (x.fundingShare || 0), 0);
export const tvSrc = (pair, theme) =>
  `https://s.tradingview.com/widgetembed/?symbol=BINANCE:${pair}&interval=60&theme=${theme}&style=1&toolbarbg=${theme === "light" ? "ffffff" : "111823"}&hide_side_toolbar=0`;

/** Buy and sell prices for these pairs, refreshed every 3 seconds while the page is visible. */
export function useQuotes(pairs) {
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
