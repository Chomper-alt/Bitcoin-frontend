// src/mentorship/MentorshipNav.jsx
// The menu across the public mentorship pages in the dashboard: the program overview and the
// pages to join general mentorship or HPDM. Members who are in a program, and mentors, also get
// a button into their mentorship panel. Inside the panel itself this menu isn't shown: the
// panel has its own.
import React from "react";
import { Link, NavLink } from "react-router-dom";
import { ArrowRight, Crown, GraduationCap, LayoutGrid } from "lucide-react";
import { GENERAL_LABELS, HPDM_LABELS, PANEL, badge, hasPanel, useInPanel, useMentorshipSummary } from "./summary";

export default function MentorshipNav() {
  const inPanel = useInPanel();
  const summary = useMentorshipSummary();
  if (inPanel) return null;
  const tabs = [
    { to: "/dashboard/mentorship", end: true, label: "Overview", icon: LayoutGrid },
    { to: "/dashboard/mentorship/student", label: "General mentorship", short: "General", icon: GraduationCap, badge: badge(summary?.general, GENERAL_LABELS, false), hide: summary?.isMentor },
    { to: "/dashboard/mentorship/hpdm", label: "HPDM", icon: Crown, badge: badge(summary?.hpdm, HPDM_LABELS, true), hide: summary?.isMentor },
  ].filter((t) => !t.hide);
  return (
    <nav className="mtn" aria-label="Mentorship">
      {tabs.map((t) => (
        <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => `mtn-tab ${isActive ? "on" : ""}`}>
          {React.createElement(t.icon, { size: 16, "aria-hidden": true })}
          {t.short ? (
            <>
              <span className="mtn-long">{t.label}</span>
              <span className="mtn-short">{t.short}</span>
            </>
          ) : (
            <span>{t.label}</span>
          )}
          {t.badge && <span className={`mtn-badge ${t.badge.tone}`}>{t.badge.text}</span>}
        </NavLink>
      ))}
      {hasPanel(summary) && (
        <Link to={PANEL.home} className="mtn-panel">
          <span className="mtn-long">Mentorship panel</span>
          <span className="mtn-short">Panel</span>
          <ArrowRight size={15} aria-hidden="true" />
        </Link>
      )}
    </nav>
  );
}

/** On the overview: a shortcut card for each program the member is in, into the panel. */
export function YourPrograms() {
  const summary = useMentorshipSummary();
  if (!summary || summary.isMentor || (!summary.general && !summary.hpdm)) return null;
  const items = [
    summary.general && { to: PANEL.general, title: "Your general mentorship", icon: GraduationCap, b: badge(summary.general, GENERAL_LABELS, false) },
    summary.hpdm && { to: PANEL.hpdm, title: "Your HPDM program", icon: Crown, b: badge(summary.hpdm, HPDM_LABELS, true), premium: true },
  ].filter(Boolean);
  return (
    <section className="mtn-yours" aria-label="Your programs">
      {items.map((i) => (
        <Link key={i.to} to={i.to} className={`mtn-your ${i.premium ? "premium" : ""}`}>
          <span className="mtn-your-icon">{React.createElement(i.icon, { size: 20, "aria-hidden": true })}</span>
          <span className="mtn-your-text">
            <strong>{i.title}</strong>
            <span>{i.b?.text || "Open"}</span>
          </span>
          <span className="mtn-your-go" aria-hidden="true">Open →</span>
        </Link>
      ))}
    </section>
  );
}
