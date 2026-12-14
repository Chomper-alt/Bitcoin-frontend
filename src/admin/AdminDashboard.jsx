// src/admin/AdminDashboard.jsx
// Admin overview: a few counts and shortcuts to each section.
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, DollarSign, Receipt, UserCheck, Users } from "lucide-react";
import api from "../utils/axiosInstance";
import AppLoader from "../components/AppLoader";
import { ADMIN_SECTIONS } from "./sections";
import "./Admin.css";

const num = (v) => (Number.isFinite(Number(v)) ? Number(v).toLocaleString() : "–");

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/api/admin/stats")
      .then(({ data }) => setStats(data?.stats || data || {}))
      .catch(() => setError("Couldn't load the numbers. Please try again."));
  }, []);

  const tiles = [
    { label: "Users", value: stats?.totalUsers, icon: Users },
    { label: "Active users", value: stats?.activeUsers, icon: UserCheck },
    { label: "Paid invoices", value: stats?.paidInvoices, icon: Receipt },
    {
      label: stats?.testMode ? "Revenue (test network)" : "Revenue",
      value: stats?.revenueUsd == null ? undefined : `$${Number(stats.revenueUsd).toLocaleString("en-US", { maximumFractionDigits: 2 })}`,
      icon: DollarSign,
    },
  ];

  return (
    <div className="ad-page">
      <header className="ad-head">
        <div>
          <h1>Overview</h1>
          <p>MetaTrader X at a glance.</p>
        </div>
      </header>

      {error && <p className="ad-error" role="alert">{error}</p>}
      {!stats && !error && <AppLoader label="Loading..." compact />}
      {stats && (
        <div className="ad-stats">
          {tiles.map(({ label, value, icon, to }) => {
            const body = (
              <>
                <span>{React.createElement(icon, { size: 16, "aria-hidden": true })} {label}</span>
                <strong>{num(value)}</strong>
              </>
            );
            return to ? (
              <Link key={label} to={to} className="ad-stat ad-stat-link">{body}</Link>
            ) : (
              <div key={label} className="ad-stat">{body}</div>
            );
          })}
        </div>
      )}

      <nav className="ad-shortcuts" aria-label="Sections">
        {ADMIN_SECTIONS.slice(1).map(({ to, label, icon }) => (
          <Link key={to} to={to}>
            {React.createElement(icon, { size: 18, "aria-hidden": true })}
            <span>{label}</span>
            <ChevronRight size={16} aria-hidden="true" />
          </Link>
        ))}
      </nav>
    </div>
  );
}
