// src/admin/ManageReviews.jsx
// Members' reviews: owners can hide one that breaks the rules (abuse, contact details, spam)
// and show it again. They can't edit or delete what a member wrote.
import React, { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import api from "../utils/axiosInstance.js";
import AppLoader from "../components/AppLoader";
import "./Admin.css";

const FILTERS = [
  ["all", "All"],
  ["published", "Shown"],
  ["hidden", "Hidden"],
];
const errText = (err, fallback) => err?.response?.data?.message || fallback;
const when = (v) => (v ? new Date(v).toLocaleDateString([], { dateStyle: "medium" }) : "");
const stars = (n) => "★".repeat(n) + "☆".repeat(5 - n);

export default function ManageReviews() {
  const [reviews, setReviews] = useState(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState("");

  useEffect(() => {
    api
      .get("/api/reviews/admin")
      .then((res) => setReviews(res.data.reviews))
      .catch((err) => setError(errText(err, "Couldn't load reviews. Please try again.")));
  }, []);

  const act = async (r, what) => {
    let body = {};
    if (what === "hide") {
      const reason = window.prompt(
        `Hide ${r.name}'s review? Say which rule it breaks (abuse, contact details, spam...). A low rating on its own is not a reason.`
      );
      if (reason === null) return;
      body = { reason };
    }
    setBusy(`${r.id}:${what}`);
    setError("");
    try {
      const res = await api.post(`/api/reviews/admin/${r.id}/${what}`, body);
      setReviews(res.data.reviews);
    } catch (err) {
      setError(errText(err, "That didn't work. Please try again."));
    } finally {
      setBusy("");
    }
  };

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (reviews || []).filter((r) => {
      if (filter !== "all" && r.status !== filter) return false;
      if (!q) return true;
      return [r.name, r.email, r.comment].some((v) => String(v || "").toLowerCase().includes(q));
    });
  }, [reviews, filter, query]);

  return (
    <div className="ad-page">
      <header className="ad-head">
        <div>
          <h1>Reviews</h1>
          <p>
            Only members who finished the published books in Academy Tracks 1–5 can review. Hide a review only when it
            breaks the rules, never because the rating is low.
          </p>
        </div>
      </header>

      <div className="ad-toolbar">
        <label className="ad-search">
          <Search size={16} aria-hidden="true" />
          <input type="search" placeholder="Search name, email or text" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search reviews" />
        </label>
        <div className="ad-filters" role="tablist" aria-label="Filter reviews">
          {FILTERS.map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={filter === id} className={filter === id ? "on" : ""} onClick={() => setFilter(id)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {error && <p className="ad-error" role="alert">{error}</p>}
      {!reviews && !error && <AppLoader label="Loading reviews..." compact />}
      {reviews && (shown.length ? (
        <ul className="ad-list">
          {shown.map((r) => (
            <li key={r.id} className="ad-row">
              <div className="ad-row-top">
                <div className="ad-row-who">
                  <strong>{r.name} <span aria-label={`${r.rating} out of 5 stars`}>{stars(r.rating)}</span></strong>
                  <span>{r.email} · {when(r.createdAt)} · read {r.booksRead} books</span>
                </div>
                <span className={`ad-pill ${r.status === "hidden" ? "warn" : ""}`}>{r.status === "hidden" ? "Hidden" : "Shown"}</span>
              </div>
              <p className="ad-message">{r.comment}</p>
              {r.status === "hidden" && <p className="ad-muted">Hidden {when(r.hiddenAt)}: {r.hiddenReason}</p>}
              <div className="ad-actions">
                {r.status === "hidden" ? (
                  <button type="button" className="ad-btn" disabled={Boolean(busy)} onClick={() => act(r, "show")}>
                    {busy === `${r.id}:show` ? "Showing..." : "Show again"}
                  </button>
                ) : (
                  <button type="button" className="ad-btn" disabled={Boolean(busy)} onClick={() => act(r, "hide")}>
                    {busy === `${r.id}:hide` ? "Hiding..." : "Hide"}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="ad-empty">{reviews.length ? "No reviews match." : "No reviews yet."}</p>
      ))}
    </div>
  );
}
