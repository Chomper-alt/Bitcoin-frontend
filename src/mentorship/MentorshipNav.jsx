// src/mentorship/MentorshipNav.jsx
// The menu across every mentorship page, so members can always reach their own panels:
// the program overview, their general mentorship, HPDM, and (for mentors) teaching.
// Each tab shows where the member stands, from GET /api/mentorship/summary.
import React, { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import { Crown, GraduationCap, LayoutGrid, Presentation } from "lucide-react";
import api from "../utils/axiosInstance";

const GENERAL_LABELS = {
  requested: "Waiting for mentor",
  planning: "Plan in progress",
  proposed: "Plan to review",
  "awaiting-payment": "Ready to pay",
  active: "Active",
};
const HPDM_LABELS = {
  requested: "Fee due",
  review: "Under review",
  offered: "Offer ready",
  planning: "Plan in progress",
  proposed: "Plan to review",
  signing: "Sign agreement",
  "awaiting-payment": "Ready to pay",
  active: "Active",
};
// Steps where the member has something to do.
const NEEDS_YOU = new Set(["proposed", "awaiting-payment", "requested-hpdm", "offered", "signing"]);

let cached = null;
function useMentorshipSummary() {
  const [summary, setSummary] = useState(cached);
  useEffect(() => {
    let live = true;
    api
      .get("/api/mentorship/summary")
      .then((r) => {
        cached = r.data;
        if (live) setSummary(r.data);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  return summary;
}

function badge(entry, labels, hpdm) {
  if (!entry) return null;
  if (hpdm && entry.refundDue && !labels[entry.status]) return { text: "Refund", tone: "warn" };
  if (entry.status === "active") return { text: entry.active ? "Active" : "Renew", tone: entry.active ? "good" : "warn" };
  const key = hpdm && entry.status === "requested" ? "requested-hpdm" : entry.status;
  return labels[entry.status] ? { text: labels[entry.status], tone: NEEDS_YOU.has(key) ? "act" : "" } : null;
}

export default function MentorshipNav() {
  const summary = useMentorshipSummary();
  const tabs = [
    { to: "/dashboard/mentorship", end: true, label: "Overview", icon: LayoutGrid },
    { to: "/dashboard/mentorship/student", label: "General mentorship", short: "General", icon: GraduationCap, badge: badge(summary?.general, GENERAL_LABELS, false), hide: summary?.isMentor },
    { to: "/dashboard/mentorship/hpdm", label: "HPDM", icon: Crown, badge: badge(summary?.hpdm, HPDM_LABELS, true), hide: summary?.isMentor },
    { to: "/dashboard/mentorship/teaching", label: "Teaching", icon: Presentation, hide: !summary?.isMentor },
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
    </nav>
  );
}

/** On the overview: a shortcut card for each program the member is in. */
export function YourPrograms() {
  const summary = useMentorshipSummary();
  if (!summary || summary.isMentor || (!summary.general && !summary.hpdm)) return null;
  const items = [
    summary.general && { to: "/dashboard/mentorship/student", title: "Your general mentorship", icon: GraduationCap, b: badge(summary.general, GENERAL_LABELS, false) },
    summary.hpdm && { to: "/dashboard/mentorship/hpdm", title: "Your HPDM program", icon: Crown, b: badge(summary.hpdm, HPDM_LABELS, true), premium: true },
  ].filter(Boolean);
  return (
    <section className="mtn-yours" aria-label="Your programs">
      {items.map((i) => (
        <NavLink key={i.to} to={i.to} className={`mtn-your ${i.premium ? "premium" : ""}`}>
          <span className="mtn-your-icon">{React.createElement(i.icon, { size: 20, "aria-hidden": true })}</span>
          <span className="mtn-your-text">
            <strong>{i.title}</strong>
            <span>{i.b?.text || "Open"}</span>
          </span>
          <span className="mtn-your-go" aria-hidden="true">Open →</span>
        </NavLink>
      ))}
    </section>
  );
}
