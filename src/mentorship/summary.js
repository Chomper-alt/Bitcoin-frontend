// src/mentorship/summary.js
// Where the member stands in mentorship (GET /api/mentorship/summary): whether they're a
// mentor, and their open general mentorship and HPDM program. It decides who can open the
// mentorship panel, and feeds the status badges in the menus.
import { createContext, useContext, useEffect, useState } from "react";
import api from "../utils/axiosInstance";

let cached = null;
let pending = null;

export function fetchSummary() {
  if (pending) return pending;
  pending = api
    .get("/api/mentorship/summary")
    .then((r) => {
      cached = r.data;
      return r.data;
    })
    .finally(() => {
      pending = null;
    });
  return pending;
}

/** The summary, refreshed on mount: the last one known until then, `null` if none yet, `false` if it failed. */
export function useMentorshipSummary() {
  const [summary, setSummary] = useState(cached);
  useEffect(() => {
    let live = true;
    fetchSummary()
      .then((s) => live && setSummary(s))
      .catch(() => live && setSummary((s) => s || false));
    return () => {
      live = false;
    };
  }, []);
  return summary;
}

/** Mentors, and members with a general mentorship or HPDM program, have the mentorship panel. */
export const hasPanel = (s) => Boolean(s && (s.isMentor || s.general || s.hpdm));

// Pages read this to know whether they're shown inside the mentorship panel.
export const PanelContext = createContext(false);
export const useInPanel = () => useContext(PanelContext);

// Panel paths.
export const PANEL = {
  home: "/mentorship",
  messages: "/mentorship/messages",
  general: "/mentorship/general",
  hpdm: "/mentorship/hpdm",
  teaching: "/mentorship/teaching",
  profile: "/mentorship/profile",
};

// ---------- Status badges ----------
export const GENERAL_LABELS = {
  requested: "Waiting for mentor",
  planning: "Plan in progress",
  proposed: "Plan to review",
  "awaiting-payment": "Ready to pay",
  active: "Active",
};
export const HPDM_LABELS = {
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

export function badge(entry, labels, hpdm) {
  if (!entry) return null;
  if (hpdm && entry.refundDue && !labels[entry.status]) return { text: "Refund", tone: "warn" };
  if (entry.status === "active") return { text: entry.active ? "Active" : "Renew", tone: entry.active ? "good" : "warn" };
  const key = hpdm && entry.status === "requested" ? "requested-hpdm" : entry.status;
  return labels[entry.status] ? { text: labels[entry.status], tone: NEEDS_YOU.has(key) ? "act" : "" } : null;
}

