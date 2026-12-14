// src/dashboard/VipDashboard.jsx
// VIP: your trader prestige. Experience points from reading and practice, nine levels, a
// profile badge and an app theme for each level. VIP is learning progress only.
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, Check, Info, LineChart, Lock, Palette, ScrollText, Trophy, Zap } from "lucide-react";
import api from "../utils/axiosInstance";
import AppLoader from "../components/AppLoader";
import { useUser } from "../contexts/UserContext";
import VipBadge from "../vip/VipBadge";
import { VIP_LEVELS, applyVipTheme, vipLevel } from "../vip/levels";
import "./VipDashboard.css";

const fmt = (n) => Number(n || 0).toLocaleString("en-US");
const fmtDate = (d) => (d ? new Date(d).toLocaleDateString([], { year: "numeric", month: "short", day: "numeric" }) : "");

const EARN = [
  { key: "chapters", icon: ScrollText, label: "Read a chapter to the end", rate: "chapter", unit: ["chapter", "chapters"], to: "/dashboard/learn" },
  { key: "books", icon: BookOpen, label: "Finish a book", rate: "book", unit: ["book", "books"], to: "/dashboard/learn" },
  { key: "tracks", icon: Trophy, label: "Finish a whole track", rate: "track", unit: ["track", "tracks"], to: "/dashboard/learn" },
  { key: "practice", icon: LineChart, label: "Close a practice trade in profit", rate: "practiceWin", unit: ["trade", "trades"], to: "/dashboard/trade/demo" },
];
const ACTIVITY_ICONS = { chapter: ScrollText, book: BookOpen, track: Trophy, practice: LineChart };

export default function VipDashboard() {
  const { setUser } = useUser();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [theme, setTheme] = useState("classic");
  const [saving, setSaving] = useState("");

  useEffect(() => {
    api
      .get("/api/vip")
      .then((res) => {
        setData(res.data);
        setTheme(res.data.theme || "classic");
      })
      .catch((err) => setError(err?.response?.data?.message || "Your VIP status couldn't be loaded. Please try again."));
  }, []);

  const chooseTheme = async (t) => {
    if (t === theme || saving) return;
    const before = theme;
    setTheme(t);
    applyVipTheme(t); // show it straight away
    setSaving(t);
    setError("");
    try {
      await api.put("/api/vip/theme", { theme: t });
      setUser?.((u) => (u ? { ...u, vipTheme: t } : u));
    } catch (err) {
      setTheme(before);
      applyVipTheme(before);
      setError(err?.response?.data?.message || "That theme couldn't be saved. Please try again.");
    } finally {
      setSaving("");
    }
  };

  if (!data && !error) return <AppLoader label="Loading VIP status..." compact />;
  if (!data) return <p className="vip-error" role="alert">{error}</p>;

  const current = vipLevel(data.level);
  const next = data.next && vipLevel(data.next.level);
  const toNext = data.next ? Math.max(0, data.next.xp - data.xp) : 0;

  return (
    <div className="vip-page">
      <header className="vip-intro">
        <h2>VIP is your trader prestige</h2>
        <p>Track your progress in style. Earn experience as you read and practise, rise through nine levels, and unlock a profile badge and an app theme at each one.</p>
      </header>

      {error && <p className="vip-error" role="alert">{error}</p>}

      <section className="vip-hero" style={{ "--lvl": current.color }} aria-labelledby="vip-level-title">
        <div className="vip-hero-badge" aria-hidden="true">
          {React.createElement(current.icon, { size: 34 })}
        </div>
        <div className="vip-hero-main">
          <span className="vip-eyebrow">Level {current.level} of {VIP_LEVELS.length - 1}</span>
          <h3 id="vip-level-title">{current.name}</h3>
          <p className="vip-xp"><strong>{fmt(data.xp)}</strong> XP</p>
          {data.boost ? (
            <span className="vip-boost on"><Zap size={13} aria-hidden="true" /> {data.boost.multiplier}× EXP boost active</span>
          ) : (
            <Link to="/dashboard/catalogue/loyalty" className="vip-boost"><Zap size={13} aria-hidden="true" /> Get the EXP boost</Link>
          )}
        </div>
        <div className="vip-hero-progress">
          {next ? (
            <>
              <div className="vip-progress-labels">
                <span>Next: <strong>{next.name}</strong> at {fmt(next.xp)} XP</span>
                <span>{data.progress}%</span>
              </div>
              <div className="vip-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={data.progress} aria-label={`Progress to ${next.name}`}>
                <span style={{ width: `${data.progress}%` }} />
              </div>
              <p className="vip-muted">{fmt(toNext)} XP to go. {next.name} unlocks the {next.themeLabel} theme.</p>
            </>
          ) : (
            <p className="vip-muted">You've reached the highest level. Every theme is yours.</p>
          )}
        </div>
      </section>

      <section className="vip-card" aria-labelledby="vip-earn-title">
        <h3 id="vip-earn-title">How you earn XP</h3>
        <ul className="vip-earn">
          {EARN.map((e) => {
            const b = data.breakdown[e.key];
            return (
              <li key={e.key}>
                <Link to={e.to}>
                  <span className="vip-earn-icon">{React.createElement(e.icon, { size: 18, "aria-hidden": true })}</span>
                  <span className="vip-earn-text">
                    <strong>{e.label}</strong>
                    <span>
                      {b.count} {e.unit[b.count === 1 ? 0 : 1]} · {fmt(b.xp)} XP
                    </span>
                  </span>
                  <span className="vip-earn-rate">+{fmt(data.rates[e.rate])}</span>
                </Link>
              </li>
            );
          })}
        </ul>
        <p className="vip-muted vip-earn-note">
          A track counts once every book in it is published and you've read them all. Practice trades count for any profit, however small.
        </p>
      </section>

      <section className="vip-card" aria-labelledby="vip-themes-title">
        <h3 id="vip-themes-title"><Palette size={18} aria-hidden="true" /> Levels, badges and app themes</h3>
        <ul className="vip-levels">
          {data.levels.map((l) => {
            const meta = vipLevel(l.level);
            const chosen = theme === meta.theme;
            return (
              <li key={l.level} className={`${l.unlocked ? "unlocked" : "locked"} ${l.level === data.level ? "current" : ""}`} style={{ "--lvl": meta.color }}>
                <VipBadge level={l.level} />
                <span className="vip-level-xp">{l.level === 0 ? "Start" : `${fmt(l.xp)} XP`}</span>
                <span className="vip-swatch" aria-hidden="true" />
                <span className="vip-theme-name">{meta.themeLabel}</span>
                {l.unlocked ? (
                  <button type="button" className={`vip-theme-btn ${chosen ? "on" : ""}`} aria-pressed={chosen} disabled={Boolean(saving)} onClick={() => chooseTheme(meta.theme)}>
                    {chosen ? <><Check size={14} aria-hidden="true" /> In use</> : saving === meta.theme ? "Saving…" : "Use theme"}
                  </button>
                ) : (
                  <span className="vip-locked"><Lock size={13} aria-hidden="true" /> Locked</span>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section className="vip-card" aria-labelledby="vip-activity-title">
        <h3 id="vip-activity-title">Recent achievements</h3>
        {data.activity?.length ? (
          <ul className="vip-activity">
            {data.activity.map((a, i) => (
              <li key={`${a.type}-${a.at}-${i}`}>
                <span className={`vip-activity-icon ${a.type}`}>{React.createElement(ACTIVITY_ICONS[a.type] || Trophy, { size: 15, "aria-hidden": true })}</span>
                <span className="vip-activity-text">
                  <strong>{a.title}</strong>
                  <span>{[a.detail, fmtDate(a.at)].filter(Boolean).join(" · ")}</span>
                </span>
                <span className="vip-activity-xp">+{fmt(a.xp)} XP{a.boosted && <small> boosted</small>}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="vip-muted">
            Nothing yet. Read your first chapter in the <Link to="/dashboard/learn">Academy</Link> or close a{" "}
            <Link to="/dashboard/trade/demo">practice trade</Link> in profit to earn your first XP.
          </p>
        )}
      </section>

      <p className="vip-disclaimer">
        <Info size={16} aria-hidden="true" />
        <span>
          VIP is simply your learning progress. It gives no financial benefit, and doesn't unlock deposits, withdrawals,
          trading with real money, copy trading or signals. What you get is a profile badge and app themes. The shop's
          EXP boost triples the XP you earn from the day you buy it; more themes are in the catalogue.
        </span>
      </p>
    </div>
  );
}
