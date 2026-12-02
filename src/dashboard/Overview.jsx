// src/dashboard/Overview.jsx
// Portfolio overview: balance, P/L, open positions and recent trades,
// built from the wallet balance and the user's live-trade history.
import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowRight } from "lucide-react";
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

const shortDate = (value) =>
  value ? new Date(value).toLocaleDateString([], { month: "short", day: "numeric" }) : "";

const dateTime = (value) =>
  value
    ? new Date(value).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })
    : "—";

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
  }, [theme]);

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

  const [balance, setBalance] = useState(null);
  const [trades, setTrades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      const [balanceRes, tradesRes] = await Promise.allSettled([
        api.get("/api/wallet/balance"),
        api.get("/api/livetrading/mytrades"),
      ]);
      if (!active) return;
      if (balanceRes.status === "fulfilled") setBalance(num(balanceRes.value.data?.balance));
      if (tradesRes.status === "fulfilled") {
        const data = tradesRes.value.data;
        setTrades(Array.isArray(data) ? data : data?.trades || []);
      }
      if (balanceRes.status === "rejected" && tradesRes.status === "rejected") {
        setError("We couldn't load your account data. Please refresh to try again.");
      }
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const stats = useMemo(() => {
    const closed = trades
      .filter((t) => t.status === "closed")
      .sort((a, b) => new Date(a.closedAt || a.updatedAt) - new Date(b.closedAt || b.updatedAt));
    const open = trades.filter((t) => t.status === "open");

    const totalPnl = closed.reduce((sum, t) => sum + num(t.profitLoss), 0);
    const wins = closed.filter((t) => num(t.profitLoss) > 0).length;
    const volume = trades.reduce((sum, t) => sum + num(t.capital), 0);
    const openCapital = open.reduce((sum, t) => sum + num(t.capital), 0);

    const since30 = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const pnl30 = closed
      .filter((t) => new Date(t.closedAt || t.updatedAt).getTime() >= since30)
      .reduce((sum, t) => sum + num(t.profitLoss), 0);

    let running = 0;
    const curve = closed.map((t) => {
      running += num(t.profitLoss);
      return { date: shortDate(t.closedAt || t.updatedAt), pnl: Math.round(running * 100) / 100 };
    });

    const byPair = Object.values(
      trades.reduce((acc, t) => {
        const key = pairLabel(t.pair);
        acc[key] = acc[key] || { pair: key, volume: 0, pnl: 0, count: 0 };
        acc[key].volume += num(t.capital);
        acc[key].pnl += t.status === "closed" ? num(t.profitLoss) : 0;
        acc[key].count += 1;
        return acc;
      }, {})
    ).sort((a, b) => b.volume - a.volume);

    const recent = [...trades]
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 8);

    return {
      closedCount: closed.length,
      totalPnl,
      pnl30,
      winRate: closed.length ? (wins / closed.length) * 100 : null,
      wins,
      volume,
      open,
      openCapital,
      curve,
      byPair,
      recent,
    };
  }, [trades]);

  if (loading) return <AppLoader label="Loading overview..." compact />;

  const firstName = user?.firstName || user?.username || "";
  const accountValue = num(balance) + stats.openCapital;

  return (
    <div className="overview">
      <div className="ov-heading">
        <div>
          <h2>{firstName ? `Welcome back, ${firstName}` : "Welcome back"}</h2>
          <p>Here's how your account is doing.</p>
        </div>
        <Link to="/dashboard/trade/live" className="mx-btn mx-btn-primary">
          New trade <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>

      {error && <p className="ov-error">{error}</p>}

      <section className="ov-stats" aria-label="Account summary">
        <StatCard
          label="Account value"
          value={money(accountValue)}
          sub={stats.openCapital > 0 ? `${money(balance)} available · ${money(stats.openCapital)} in trades` : "All funds available"}
        />
        <StatCard
          label="Total profit / loss"
          value={money(stats.totalPnl, { sign: true })}
          valueTone={tone(stats.totalPnl)}
          sub={`Last 30 days: ${money(stats.pnl30, { sign: true })}`}
        />
        <StatCard
          label="Win rate"
          value={stats.winRate === null ? "—" : `${stats.winRate.toFixed(1)}%`}
          sub={`${stats.wins} of ${stats.closedCount} closed trades`}
        />
        <StatCard
          label="Volume traded"
          value={money(stats.volume)}
          sub={`${trades.length} trade${trades.length === 1 ? "" : "s"} in total`}
        />
      </section>

      <div className="ov-grid">
        <section className="ov-card ov-chart-card" aria-labelledby="ov-pnl-title">
          <div className="ov-card-head">
            <h3 id="ov-pnl-title">Cumulative profit / loss</h3>
            <span className={`ov-card-figure ${tone(stats.totalPnl)}`}>{money(stats.totalPnl, { sign: true })}</span>
          </div>
          {stats.curve.length > 1 ? (
            <div className="ov-chart">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats.curve} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                  <defs>
                    <linearGradient id="ovPnlFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={colors.accent} stopOpacity={0.25} />
                      <stop offset="100%" stopColor={colors.accent} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke={colors.grid} vertical={false} />
                  <XAxis dataKey="date" tick={{ fill: colors.text, fontSize: 12 }} tickLine={false} axisLine={false} minTickGap={24} />
                  <YAxis
                    tick={{ fill: colors.text, fontSize: 12 }}
                    tickLine={false}
                    axisLine={false}
                    width={64}
                    tickFormatter={(v) => `$${Number(v).toLocaleString("en-US")}`}
                  />
                  <Tooltip
                    formatter={(v) => [money(v, { sign: true }), "Cumulative P/L"]}
                    contentStyle={{ background: colors.card, border: `1px solid ${colors.grid}`, borderRadius: 8 }}
                    labelStyle={{ color: colors.text }}
                  />
                  <Area
                    type="monotone"
                    dataKey="pnl"
                    stroke={colors.accent}
                    strokeWidth={2}
                    fill="url(#ovPnlFill)"
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="ov-empty">
              <p>Your profit and loss chart appears after your first closed trades.</p>
              <Link to="/dashboard/trade/demo" className="mx-btn mx-btn-secondary">Try practice trading</Link>
            </div>
          )}
        </section>

        <section className="ov-card" aria-labelledby="ov-markets-title">
          <div className="ov-card-head">
            <h3 id="ov-markets-title">By market</h3>
          </div>
          {stats.byPair.length ? (
            <ul className="ov-pairs">
              {stats.byPair.map((p) => (
                <li key={p.pair}>
                  <div className="ov-pair-row">
                    <span className="ov-pair-name">{p.pair}</span>
                    <span className={`ov-num ${tone(p.pnl)}`}>{money(p.pnl, { sign: true })}</span>
                  </div>
                  <div className="ov-bar" aria-hidden="true">
                    <span style={{ width: `${stats.volume ? Math.max(4, (p.volume / stats.volume) * 100) : 0}%` }} />
                  </div>
                  <span className="ov-pair-meta">
                    {money(p.volume)} volume · {p.count} trade{p.count === 1 ? "" : "s"}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="ov-muted">No trades yet.</p>
          )}
        </section>
      </div>

      {stats.open.length > 0 && (
        <section className="ov-card" aria-labelledby="ov-open-title">
          <div className="ov-card-head">
            <h3 id="ov-open-title">Open positions</h3>
            <Link to="/dashboard/trade/live" className="ov-link">Go to live trading</Link>
          </div>
          <div className="ov-table-wrap">
            <table className="ov-table">
              <thead>
                <tr>
                  <th scope="col">Market</th>
                  <th scope="col">Side</th>
                  <th scope="col" className="ov-right">Amount</th>
                  <th scope="col" className="ov-right">Entry</th>
                  <th scope="col" className="ov-right">Closes</th>
                </tr>
              </thead>
              <tbody>
                {stats.open.map((t) => (
                  <tr key={t._id}>
                    <td className="ov-strong">{pairLabel(t.pair)}</td>
                    <td><span className={`ov-side ${t.direction}`}>{t.direction === "sell" ? "Sell" : "Buy"}</span></td>
                    <td className="ov-right ov-num">{money(t.capital)}</td>
                    <td className="ov-right ov-num">{money(t.openPrice)}</td>
                    <td className="ov-right">{dateTime(t.expiresAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="ov-card" aria-labelledby="ov-recent-title">
        <div className="ov-card-head">
          <h3 id="ov-recent-title">Recent trades</h3>
          <Link to="/dashboard/trade/live" className="ov-link">View all</Link>
        </div>
        {stats.recent.length ? (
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
                {stats.recent.map((t) => (
                  <tr key={t._id}>
                    <td className="ov-strong">{pairLabel(t.pair)}</td>
                    <td><span className={`ov-side ${t.direction}`}>{t.direction === "sell" ? "Sell" : "Buy"}</span></td>
                    <td className="ov-right ov-num">{money(t.capital)}</td>
                    <td className="ov-right ov-num">{money(t.openPrice)}</td>
                    <td className="ov-right ov-num">{t.status === "closed" ? money(t.closePrice) : "—"}</td>
                    <td className={`ov-right ov-num ${t.status === "closed" ? tone(t.profitLoss) : ""}`}>
                      {t.status === "closed" ? money(t.profitLoss, { sign: true }) : <span className="ov-badge">Open</span>}
                    </td>
                    <td className="ov-right ov-muted-cell">{dateTime(t.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="ov-empty">
            <p>You haven't placed any trades yet.</p>
            <div className="ov-empty-actions">
              <Link to="/dashboard/trade/demo" className="mx-btn mx-btn-secondary">Try practice trading</Link>
              <Link to="/dashboard/trade/live" className="mx-btn mx-btn-primary">Start live trading</Link>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

export default Overview;
