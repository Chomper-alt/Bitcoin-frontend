// src/admin/ManageTickets.jsx
// Support tickets: read, reply (each ticket has its own reply box) and close.
import React, { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import api from "../utils/axiosInstance.js";
import AppLoader from "../components/AppLoader";
import "./Admin.css";

const FILTERS = [
  ["open", "Open"],
  ["closed", "Closed"],
  ["all", "All"],
];
const isClosed = (t) => /closed|resolved/i.test(t.status || "");
const statusPill = (t) => (isClosed(t) ? "" : /progress/i.test(t.status || "") ? "info" : "warn");
const errText = (err, fallback) => err?.response?.data?.message || fallback;
const when = (v) => (v ? new Date(v).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }) : "");

export default function ManageTickets() {
  const [tickets, setTickets] = useState(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("open");
  const [query, setQuery] = useState("");
  const [drafts, setDrafts] = useState({});
  const [busy, setBusy] = useState("");

  useEffect(() => {
    api
      .get("/api/admin/tickets")
      .then((res) => setTickets(Array.isArray(res.data) ? res.data : res.data?.tickets || []))
      .catch((err) => setError(errText(err, "Couldn't load tickets. Please try again.")));
  }, []);

  const replace = (updated) => setTickets((prev) => prev.map((t) => (t._id === updated._id ? updated : t)));

  const reply = async (t) => {
    const message = (drafts[t._id] || "").trim();
    if (!message) return;
    setBusy(`${t._id}:reply`);
    setError("");
    try {
      const res = await api.patch(`/api/admin/tickets/${t._id}/reply`, { message });
      replace(res.data);
      setDrafts((d) => ({ ...d, [t._id]: "" }));
    } catch (err) {
      setError(errText(err, "The reply wasn't saved. Please try again."));
    } finally {
      setBusy("");
    }
  };

  const close = async (t) => {
    if (!window.confirm(`Close ${t.name}'s ticket?`)) return;
    setBusy(`${t._id}:close`);
    setError("");
    try {
      const res = await api.put(`/api/admin/tickets/${t._id}/close`, {});
      replace(res.data);
    } catch (err) {
      setError(errText(err, "That didn't work. Please try again."));
    } finally {
      setBusy("");
    }
  };

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (tickets || []).filter((t) => {
      if (filter === "open" && isClosed(t)) return false;
      if (filter === "closed" && !isClosed(t)) return false;
      if (!q) return true;
      return [t.name, t.email, t.issue].some((v) => String(v || "").toLowerCase().includes(q));
    });
  }, [tickets, filter, query]);

  return (
    <div className="ad-page">
      <header className="ad-head">
        <div>
          <h1>Support tickets</h1>
          <p>Replies are saved on the ticket. Email the member as well if they need an answer quickly.</p>
        </div>
      </header>

      <div className="ad-toolbar">
        <label className="ad-search">
          <Search size={16} aria-hidden="true" />
          <input type="search" placeholder="Search name, email or message" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search tickets" />
        </label>
        <div className="ad-filters" role="tablist" aria-label="Filter tickets">
          {FILTERS.map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={filter === id} className={filter === id ? "on" : ""} onClick={() => setFilter(id)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {error && <p className="ad-error" role="alert">{error}</p>}
      {!tickets && !error && <AppLoader label="Loading tickets..." compact />}
      {tickets && (shown.length ? (
        <ul className="ad-list">
          {shown.map((t) => (
            <li key={t._id} className="ad-row">
              <div className="ad-row-top">
                <div className="ad-row-who">
                  <strong>{t.name}</strong>
                  <span><a href={`mailto:${t.email}`}>{t.email}</a> · {when(t.createdAt)}</span>
                </div>
                <span className={`ad-pill ${statusPill(t)}`}>{t.status || "open"}</span>
              </div>
              <p className="ad-message">{t.issue}</p>
              {t.replies?.length > 0 && (
                <ol className="ad-replies" aria-label="Replies">
                  {t.replies.map((r, i) => (
                    <li key={r._id || i}>
                      <span>{r.message}</span>
                      <span className="ad-muted">Admin reply · {when(r.date)}</span>
                    </li>
                  ))}
                </ol>
              )}
              {!isClosed(t) && (
                <>
                  <div className="ad-reply-box">
                    <input
                      className="ad-input"
                      placeholder="Write a reply..."
                      value={drafts[t._id] || ""}
                      onChange={(e) => setDrafts((d) => ({ ...d, [t._id]: e.target.value }))}
                      onKeyDown={(e) => e.key === "Enter" && reply(t)}
                      aria-label={`Reply to ${t.name}`}
                    />
                    <button type="button" className="ad-btn primary" disabled={Boolean(busy) || !(drafts[t._id] || "").trim()} onClick={() => reply(t)}>
                      {busy === `${t._id}:reply` ? "Sending..." : "Reply"}
                    </button>
                  </div>
                  <div className="ad-actions">
                    <button type="button" className="ad-btn" disabled={Boolean(busy)} onClick={() => close(t)}>
                      {busy === `${t._id}:close` ? "Closing..." : "Close ticket"}
                    </button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="ad-empty">{filter === "open" ? "No open tickets." : "No tickets here."}</p>
      ))}
    </div>
  );
}
