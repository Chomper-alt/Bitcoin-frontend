// src/mentorship/panel/MentorshipPanel.jsx
// The mentorship panel: its own area of the site, like the admin panel, for members with a
// mentorship role. Students (anyone in a general mentorship or an HPDM program) and mentors
// open it at /mentorship; everyone else is sent to the mentorship overview to join.
// Desktop: a sidebar. Phones and the app: a top bar with a row of section tabs.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, NavLink, Navigate, Outlet, useLocation } from "react-router-dom";
import { ArrowLeft, Crown, GraduationCap, Info, LayoutDashboard, MessageSquare, Presentation, UserRound } from "lucide-react";
import AppLoader from "../../components/AppLoader";
import { useUser } from "../../contexts/UserContext";
import { GENERAL_LABELS, HPDM_LABELS, PANEL, PanelContext, badge, fetchSummary, hasPanel } from "../summary";
import "../mentorship.css";
import "./panel.css";

function sectionsFor(s) {
  return [
    { to: PANEL.home, end: true, label: "Home", icon: LayoutDashboard },
    { to: PANEL.messages, label: "Messages", icon: MessageSquare, badge: s.unread ? { text: String(s.unread), tone: "act" } : null },
    s.general && { to: PANEL.general, label: "General mentorship", short: "General", icon: GraduationCap, badge: badge(s.general, GENERAL_LABELS, false) },
    s.hpdm && { to: PANEL.hpdm, label: "HPDM", icon: Crown, badge: badge(s.hpdm, HPDM_LABELS, true), premium: true },
    s.isMentor && { to: PANEL.teaching, label: "Teaching", icon: Presentation },
    s.isMentor && { to: PANEL.profile, label: "Mentor profile", short: "Profile", icon: UserRound },
  ].filter(Boolean);
}

const isIn = (path, s) => (s.end ? path === s.to : path === s.to || path.startsWith(`${s.to}/`));

export default function MentorshipPanel() {
  const { user } = useUser();
  const { pathname } = useLocation();
  const [summary, setSummary] = useState(null);
  const [failed, setFailed] = useState(false);
  const tabsRef = useRef(null);

  // Fresh on every page change, so the menu and its badges follow the member's progress.
  const load = useCallback(() => {
    fetchSummary()
      .then((s) => {
        setSummary(s);
        setFailed(false);
      })
      .catch(() => setFailed(true));
  }, []);
  useEffect(load, [load, pathname]);
  // And every 30 seconds, for the unread messages badge.
  useEffect(() => {
    const t = setInterval(() => document.visibilityState === "visible" && load(), 30000);
    return () => clearInterval(t);
  }, [load]);

  useEffect(() => {
    tabsRef.current?.querySelector(".active")?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [pathname, summary]);

  if (!summary) {
    if (failed) {
      return (
        <div className="mp-gate">
          <p className="mt-error" role="alert">Couldn't open your mentorship panel. Check your connection and try again.</p>
          <button type="button" className="mx-btn mx-btn-secondary" onClick={load}>Try again</button>
          <Link to="/dashboard/mentorship" className="mx-btn mx-btn-secondary">Back to mentorship</Link>
        </div>
      );
    }
    return <AppLoader label="Opening your mentorship panel..." />;
  }
  if (!hasPanel(summary)) return <Navigate to="/dashboard/mentorship" replace />;

  const sections = sectionsFor(summary);
  const current = sections.filter((s) => isIn(pathname, s)).pop();
  const role = summary.isMentor ? "Mentor" : "Student";
  const name = user?.firstName || user?.username || "";

  const links = sections.map((s) => (
    <NavLink key={s.to} to={s.to} end={s.end} className={() => `${current === s ? "active" : ""} ${s.premium ? "premium" : ""}`} aria-current={current === s ? "page" : undefined}>
      {React.createElement(s.icon, { size: 17, "aria-hidden": true })}
      {s.short ? (
        <>
          <span className="mp-long">{s.label}</span>
          <span className="mp-short">{s.short}</span>
        </>
      ) : (
        <span>{s.label}</span>
      )}
      {s.badge && <span className={`mp-badge ${s.badge.tone}`}>{s.badge.text}</span>}
    </NavLink>
  ));

  return (
    <PanelContext.Provider value={true}>
      <div className="mp-layout">
        {/* Desktop */}
        <aside className="mp-sidebar" aria-label="Mentorship panel">
          <Link to="/dashboard" className="mp-back">
            <ArrowLeft size={16} aria-hidden="true" /> Back to dashboard
          </Link>
          <div className="mp-brand">
            <span className="mp-brand-mark" aria-hidden="true"><GraduationCap size={20} /></span>
            <span>
              <strong>Mentorship</strong>
              <small>MetaTrader X</small>
            </span>
          </div>
          <div className="mp-who">
            <span className="mp-who-name">{name}</span>
            <span className={`mp-role ${summary.isMentor ? "mentor" : ""}`}>{role}</span>
          </div>
          <nav className="mp-nav">{links}</nav>
          {!summary.isMentor && (
            <Link to="/dashboard/mentorship" className="mp-foot-link">
              <Info size={16} aria-hidden="true" /> Programs and prices
            </Link>
          )}
        </aside>

        {/* Phones and the app */}
        <header className="mp-topbar">
          <div className="mp-topbar-row">
            <Link to="/dashboard" className="mp-topbar-back" aria-label="Back to dashboard">
              <ArrowLeft size={20} aria-hidden="true" />
            </Link>
            <div className="mp-topbar-title">
              <span>Mentorship · {role}</span>
              <strong>{current?.label || "Mentorship"}</strong>
            </div>
          </div>
          <nav className="mp-tabs" aria-label="Mentorship sections" ref={tabsRef}>
            {links}
          </nav>
        </header>

        <main className="mp-content">
          <Outlet context={{ summary }} />
        </main>
      </div>
    </PanelContext.Provider>
  );
}

/** Old /dashboard/mentorship/teaching links (bookmarks, emails) open the same page in the panel. */
export function ToPanel() {
  const { pathname, search } = useLocation();
  return <Navigate to={`${pathname.replace(/^\/dashboard\/mentorship/, "/mentorship")}${search}`} replace />;
}
