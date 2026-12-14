// src/dashboard/Overview.jsx
// The dashboard overview: practice trading (balance, profit or loss, win rate, the last 30 days
// and recent trades) and the account value, which is the total the member has paid for
// learning: Academy plans, mentorship, HPDM and shop items (GET /api/overview).
import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowRight, BookOpen, Crown, GraduationCap, ShoppingBag } from "lucide-react";
import api from "../utils/axiosInstance";
import AppLoader from "../components/AppLoader";
import { useUser } from "../contexts/UserContext";
import { useTheme } from "../contexts/ThemeContext.jsx";
import "./Overview.css";

const num = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

const money = (value, { sign = false } = {}) => {
  const n = num(value);
  const text = Math.abs(n).toLocaleString("en-US", { style: "currency", currency: "USD" });
  if (!sign) return n < 0 ? `-${text}` : text;
  return `${n > 0 ? "+" : n < 0 ? "-" : ""}${text}`;
};

const pairLabel = (pair = "") => {
  const clean = String(pair).replace("BINANCE:", "").replace("/", "").toUpperCase();
  return clean.endsWith("USDT") ? `${clean.slice(0, -4)}/USDT` : clean;
};

const tone = (value) => (num(value) > 0 ? "up" : num(value) < 0 ? "down" : "");
const shortDate = (value) => (value ? new Date(value).toLocaleDateString([], { month: "short", day: "numeric" }) : "");
const dateTime = (value) =>
  value ? new Date(value).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "—";

const PRODUCT_ICONS = { academy: BookOpen, mentorship: GraduationCap, hpdm: Crown, shop: ShoppingBag };

// Chart colours come from the theme's CSS variables (SVG attributes can't use var()).
const useChartColors = (theme) =>
  useMemo(() => {
    const css = getComputedStyle(document.documentElement);
    const read = (name, fallback) => css.getPropertyValue(name).trim() || fallback;
    return {
      accent: read("--accent", "#2f8cff"),
      grid: read("--border-color", "rgba(148,163,184,0.14)"),
      text: read("--text-secondary", "#94a3b8"),
      card: read("--card-bg-strong", "#151d2a"),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme, document.documentElement.dataset.accent]);

const StatCard = ({ label, value, sub, valueTone }) => (
  <div className="ov-stat">
    <span className="ov-stat-label">{label}</span>
    <span className={`ov-stat-value ${valueTone || ""}`}>{value}</span>
    {sub && <span className="ov-stat-sub">{sub}</span>}
  </div>
);

const Overview = () => {
  const { user } = useUser();
  const { theme } = useTheme();
  const colors = useChartColors(theme);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api
      .get("/api/overview")
      .then((res) => active && setData(res.data))
      .catch((err) => active && setError(err?.response?.data?.message || "Your overview couldn't be loaded. Please try again."));
    return () => {
      active = false;
    };
  }, []);

  if (!data && !error) return <AppLoader label="Loading your overview..." compact />;

  const firstName = user?.firstName || user?.username || "";
  const p = data?.practice;
  const v = data?.accountValue;
  const maxProduct = Math.max(1, ...(v?.byProduct || []).map((b) => b.usd));

  return (
    <div className="overview">
      <div className="ov-heading">
        <div>
          <h2>{firstName ? `Welcome back, ${firstName}` : "Welcome back"}</h2>
          <p className="ov-muted">Your practice trading and your learning on MetaTrader X.</p>
        </div>
        <Link to="/dashboard/trade" className="mx-btn mx-btn-primary">
          Practice trading <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>

      {error && <p className="ov-error">{error}</p>}

      {data && (
        <>
          <section className="ov-stats" aria-label="Account summary">
            <StatCard
              label="Account value"
              value={money(v.totalUsd)}
              sub={v.purchases ? `Paid for learning · ${v.purchases} purchase${v.purchases === 1 ? "" : "s"}` : "Paid for learning: Academy, mentorship, shop"}
            />
            <StatCard label="Practice balance" value={money(p.equity)} sub={`Started at ${money(p.size)}${p.open ? ` · ${money(p.inTrades)} in an open trade` : ""}`} />
            <StatCard
              label="Practice profit / loss"
              value={money(p.profitLoss, { sign: true })}
              valueTone={tone(p.profitLoss)}
              sub={`${p.profitLossPct > 0 ? "+" : ""}${p.profitLossPct}% since ${shortDate(p.since)}`}
            />
            <StatCard
              label="Win rate"
              value={p.winRate == null ? "—" : `${p.winRate}%`}
              sub={p.trades ? `${p.wins} won · ${p.losses} lost · ${p.trades} closed` : "No closed practice trades yet"}
            />
          </section>

          <div className="ov-grid">
            <section className="ov-card ov-chart-card" aria-labelledby="ov-balance-title">
              <div className="ov-card-head">
                <h3 id="ov-balance-title">Practice balance, last 30 days</h3>
                <span className={`ov-card-figure ${tone(p.profitLoss)}`}>{money(p.profitLoss, { sign: true })}</span>
              </div>
              {p.trades ? (
                <div className="ov-chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={p.curve} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="ovBalance" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={colors.accent} stopOpacity={0.35} />
                          <stop offset="100%" stopColor={colors.accent} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke={colors.grid} vertical={false} />
                      <XAxis dataKey="day" tickFormatter={shortDate} tick={{ fill: colors.text, fontSize: 11 }} axisLine={false} tickLine={false} minTickGap={24} />
                      <YAxis tickFormatter={(x) => `$${Math.round(x).toLocaleString()}`} tick={{ fill: colors.text, fontSize: 11 }} axisLine={false} tickLine={false} width={72} domain={["auto", "auto"]} />
                      <Tooltip
                        contentStyle={{ background: colors.card, border: `1px solid ${colors.grid}`, borderRadius: 10 }}
                        labelFormatter={shortDate}
                        formatter={(x) => [money(x), "Balance"]}
                      />
                      <Area type="monotone" dataKey="balance" stroke={colors.accent} strokeWidth={2} fill="url(#ovBalance)" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="ov-empty">
                  <p>No closed practice trades yet. Practice uses real market prices with a free balance.</p>
                  <Link to="/dashboard/trade" className="mx-btn mx-btn-secondary">Start practice trading</Link>
                </div>
              )}
            </section>

            <section className="ov-card" aria-labelledby="ov-value-title">
              <div className="ov-card-head">
                <h3 id="ov-value-title">Account value</h3>
                <Link to="/dashboard/purchases" className="ov-link">Receipts</Link>
              </div>
              <ul className="ov-pairs">
                {v.byProduct.map((b) => (
                  <li key={b.key}>
                    <div className="ov-pair-row">
                      <span className="ov-pair-name">
                        {React.createElement(PRODUCT_ICONS[b.key] || BookOpen, { size: 15, "aria-hidden": true, className: "ov-pair-icon" })} {b.label}
                      </span>
                      <span className="ov-num">{money(b.usd)}</span>
                    </div>
                    <div className="ov-bar" aria-hidden="true">
                      <span style={{ width: `${(b.usd / maxProduct) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
              <p className="ov-muted ov-value-note">
                The total you've paid for learning on MetaTrader X. It isn't a balance: it can't be withdrawn or
                traded.
              </p>
            </section>
          </div>

          <section className="ov-card" aria-labelledby="ov-recent-title">
            <div className="ov-card-head">
              <h3 id="ov-recent-title">Recent practice trades</h3>
              <Link to="/dashboard/trade" className="ov-link">Open practice trading</Link>
            </div>
            {p.recent.length ? (
              <div className="ov-table-wrap">
                <table className="ov-table">
                  <thead>
                    <tr>
                      <th scope="col">Market</th>
                      <th scope="col">Side</th>
                      <th scope="col" className="ov-right">Amount</th>
                      <th scope="col" className="ov-right">Entry</th>
                      <th scope="col" className="ov-right">Exit</th>
                      <th scope="col" className="ov-right">Result</th>
                      <th scope="col" className="ov-right">Opened</th>
                    </tr>
                  </thead>
                  <tbody>
                    {p.recent.map((t) => (
                      <tr key={t._id}>
                        <td className="ov-strong">{pairLabel(t.pair)}</td>
                        <td><span className={`ov-side ${t.direction}`}>{t.direction === "sell" ? "Sell" : "Buy"}</span></td>
                        <td className="ov-right ov-num">{money(t.capital)}</td>
                        <td className="ov-right ov-num">{money(t.openPrice)}</td>
                        <td className="ov-right ov-num">{t.status === "open" ? "Open" : money(t.closePrice)}</td>
                        <td className={`ov-right ov-num ${t.status === "open" ? "" : tone(t.profitLoss)}`}>{t.status === "open" ? "—" : money(t.profitLoss, { sign: true })}</td>
                        <td className="ov-right">{dateTime(t.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="ov-muted">No practice trades yet.</p>
            )}
          </section>
        </>
      )}
    </div>
  );
};

export default Overview;
