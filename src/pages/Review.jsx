// src/pages/Review.jsx
// Reviews page: the app download (Android app, iPhone home screen), what members learn with,
// and real reviews from members who finished the published books in Academy Tracks 1–5.
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { FiDownload, FiExternalLink, FiGlobe, FiShare, FiSmartphone } from "react-icons/fi";
import { FaBookOpen, FaChartLine, FaShieldAlt } from "react-icons/fa";
import { BookOpen, GraduationCap, LifeBuoy, LineChart } from "lucide-react";
import api from "../utils/axiosInstance";
import { normalizeImageUrl } from "../utils/normalizeImageUrl";
import { useUser } from "../contexts/UserContext";
import "../styles/Review.css";

const errText = (err, fallback) => err?.response?.data?.message || fallback;
const day = (v) => new Date(v).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

function Stars({ value, label }) {
  return (
    <span className="stars" role="img" aria-label={label || `${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={i <= Math.round(value) ? "star" : "star empty"} aria-hidden="true">
          {i <= Math.round(value) ? "★" : "☆"}
        </span>
      ))}
    </span>
  );
}

function Avatar({ name, photo }) {
  const [broken, setBroken] = useState(false);
  const src = photo && !broken ? normalizeImageUrl(photo) : null;
  return src ? (
    <img className="avatar" src={src} alt="" onError={() => setBroken(true)} />
  ) : (
    <span className="avatar avatar-initial" aria-hidden="true">{(name || "?").charAt(0)}</span>
  );
}

// ---------- Download: Android app, iPhone home screen ----------
const isIOS = () =>
  typeof navigator !== "undefined" &&
  (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));

function DownloadCard({ isNativeApp }) {
  const ios = useMemo(isIOS, []);
  const [showIphone, setShowIphone] = useState(ios);

  if (isNativeApp) {
    return (
      <section className="review-download-card web-platform-card" aria-label="Open MetaTrader X web platform">
        <div className="review-download-brand">
          <div className="review-download-logo-shell">
            <FiGlobe className="review-download-platform-icon" aria-hidden="true" />
          </div>
          <div>
            <p className="review-download-kicker">Web Platform</p>
            <h2>Open Web Platform</h2>
            <p>Use MetaTrader X in your browser: the Academy library, practice trading and mentorship.</p>
          </div>
        </div>
        <div className="review-download-actions">
          <a className="review-download-btn primary" href="https://metaxtrader.com" target="_blank" rel="noopener noreferrer">
            <FiExternalLink /> Open Web Platform
          </a>
        </div>
      </section>
    );
  }

  const android = (
    <a key="android" className={`review-download-btn ${ios ? "secondary" : "primary"}`} href="/downloads/MetaTraderX.apk" download>
      <FiDownload /> Download on Android
    </a>
  );
  const iphone = (
    <button
      key="iphone"
      type="button"
      className={`review-download-btn ${ios ? "primary" : "secondary"}`}
      aria-expanded={showIphone}
      aria-controls="iphone-steps"
      onClick={() => setShowIphone((s) => !s)}
    >
      <FiSmartphone /> Download on iPhone
    </button>
  );

  return (
    <section className="review-download-card mobile-download-card" aria-label="Get the MetaTrader X app">
      <div className="review-download-brand">
        <div className="review-download-logo-shell">
          <img src="/logos/MetaC.png" alt="MetaTrader X" className="review-download-logo" />
        </div>
        <div>
          <p className="review-download-kicker">Mobile App</p>
          <h2>Get MetaTrader X</h2>
          <p>Learn and practise anywhere: the Academy library, practice trading, your mentor and advanced charts on your phone.</p>
        </div>
      </div>

      <div className="review-download-features">
        <span><FaChartLine /> Advanced charts</span>
        <span><FaShieldAlt /> Secure crypto transactions</span>
        <span><FaBookOpen /> Academy library collection</span>
      </div>

      <div className="review-download-actions">{ios ? [iphone, android] : [android, iphone]}</div>

      {showIphone && (
        <ol id="iphone-steps" className="review-iphone-steps">
          <li>Open <strong>metaxtrader.com</strong> in <strong>Safari</strong> on your iPhone.</li>
          <li>Tap the <strong>Share</strong> button <FiShare aria-label="(the square with an arrow)" /> at the bottom of the screen.</li>
          <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
          <li>Tap <strong>Add</strong>. MetaTrader X now opens from your home screen like an app.</li>
        </ol>
      )}

      <p className="review-download-note">
        Android: version 1.1. Installed the app before 4 December 2026? Uninstall the old version first, then install this
        one: the app is now signed with a new key. Your account and progress are kept; just sign in again.
      </p>
    </section>
  );
}

// ---------- What members learn with ----------
const HIGHLIGHTS = [
  { icon: BookOpen, title: "Academy library", text: "Books in ten tracks, from the foundations to professional trading, with new books added as they're published." },
  { icon: LineChart, title: "Practice mode", text: "Trade live prices with a practice balance, so you learn from mistakes without losing money." },
  { icon: GraduationCap, title: "Mentors", text: "Experienced traders hired by the owners, with labels showing who checked each mentor's record." },
  { icon: LifeBuoy, title: "Support", text: "Questions go to real people through support tickets, inside the site." },
];

function Highlights() {
  return (
    <section className="review-highlights" aria-labelledby="highlights-title">
      <h2 id="highlights-title">What members learn with</h2>
      <div className="review-highlight-grid">
        {HIGHLIGHTS.map((h) => (
          <div key={h.title} className="review-highlight">
            {React.createElement(h.icon, { size: 20, "aria-hidden": true })}
            <strong>{h.title}</strong>
            <span>{h.text}</span>
          </div>
        ))}
      </div>
    </section>
  );
}

// ---------- Summary ----------
function Summary({ summary, requirement }) {
  const { count, average, distribution } = summary;
  return (
    <div className="overall-wrap">
      <div className="overall-card">
        <div className="avg-block">
          <div className="avg-number">{count ? average.toFixed(1) : "–"}</div>
          {count > 0 && <div className="avg-stars"><Stars value={average} /></div>}
          <div className="avg-votes">{count === 1 ? "1 review" : `${count} reviews`}</div>
        </div>
        <div className="distribution">
          {[5, 4, 3, 2, 1].map((star) => {
            const pct = count ? Math.round((distribution[star] / count) * 100) : 0;
            return (
              <div key={star} className="dist-row">
                <div className="star-label">{star} <span className="small-star">★</span></div>
                <div className="bar"><div className="bar-fill" style={{ width: `${pct}%` }} /></div>
                <div className="pct">{pct}%</div>
              </div>
            );
          })}
          <p className="review-rule">
            Every review comes from a member who read all {requirement.books} published books in Academy Tracks 1–{requirement.tracks}.
          </p>
        </div>
      </div>
    </div>
  );
}

// ---------- Writing your own review ----------
function WriteReview({ onSaved }) {
  const { user } = useUser();
  const [state, setState] = useState({ loading: true, error: "", data: null });
  const [form, setForm] = useState({ rating: 0, comment: "" });
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await api.get("/api/reviews/mine");
      setState({ loading: false, error: "", data: res.data });
      const r = res.data.review;
      setForm({ rating: r?.rating || 0, comment: r?.comment || "" });
      setEditing(!r);
    } catch (err) {
      setState({ loading: false, error: errText(err, "We couldn't load your review."), data: null });
    }
  }, []);

  useEffect(() => {
    if (user) load();
  }, [user, load]);

  if (!user) {
    return (
      <section className="review-write" aria-labelledby="write-title">
        <h2 id="write-title">Write a review</h2>
        <p>Reviews come from members who've read the Academy books. <Link to="/login">Sign in</Link> to see if you can write one.</p>
      </section>
    );
  }
  if (state.loading) return null;
  if (state.error) return <section className="review-write"><p className="review-error">{state.error}</p></section>;

  const { eligibility, review } = state.data;
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.put("/api/reviews/mine", form);
      await load();
      onSaved();
    } catch (err) {
      setError(errText(err, "Your review wasn't saved. Please try again."));
    } finally {
      setBusy(false);
    }
  };
  const remove = async () => {
    if (!window.confirm("Delete your review? You can write a new one later.")) return;
    setBusy(true);
    try {
      await api.delete("/api/reviews/mine");
      await load();
      onSaved();
    } catch (err) {
      setError(errText(err, "That didn't work. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  if (eligibility.staff) {
    return (
      <section className="review-write">
        <h2>Write a review</h2>
        <p>Owners and mentors can't review MetaTrader X, so the reviews stay with the members who learn here.</p>
      </section>
    );
  }

  if (!eligibility.eligible && !review) {
    const { books } = eligibility;
    const pct = books.required ? Math.round((books.finished / books.required) * 100) : 0;
    return (
      <section className="review-write" aria-labelledby="write-title">
        <h2 id="write-title">Write a review</h2>
        <p>
          Reviews open once you've read every published book in Academy Tracks 1–{books.tracks}, so every review comes
          from someone who really used the Academy.
        </p>
        <div className="review-progress" role="progressbar" aria-valuenow={books.finished} aria-valuemin={0} aria-valuemax={books.required} aria-label="Books read">
          <div style={{ width: `${pct}%` }} />
        </div>
        <p className="review-muted">{books.finished} of {books.required} books read.</p>
        {books.next.length > 0 && (
          <p className="review-muted">
            Next:{" "}
            {books.next.map((b, i) => (
              <React.Fragment key={b.id}>
                {i > 0 && ", "}
                <Link to={`/dashboard/learn/${b.id}`}>Book {b.number}: {b.title}</Link>
              </React.Fragment>
            ))}
          </p>
        )}
      </section>
    );
  }

  return (
    <section className="review-write" aria-labelledby="write-title">
      <h2 id="write-title">{review ? "Your review" : "Write a review"}</h2>
      {review?.status === "hidden" && (
        <p className="review-error">The owners hid this review because: {review.hiddenReason}. Others can't see it.</p>
      )}
      {!editing && review ? (
        <>
          <Stars value={review.rating} />
          <p className="comment">{review.comment}</p>
          <div className="review-write-actions">
            {eligibility.eligible && <button type="button" className="review-download-btn secondary" onClick={() => setEditing(true)}>Edit</button>}
            <button type="button" className="review-download-btn secondary" disabled={busy} onClick={remove}>Delete</button>
          </div>
        </>
      ) : (
        <form onSubmit={save}>
          <fieldset className="review-star-pick">
            <legend>Your rating</legend>
            {[1, 2, 3, 4, 5].map((n) => (
              <label key={n} className={n <= form.rating ? "on" : ""}>
                <input type="radio" name="rating" value={n} checked={form.rating === n} onChange={() => setForm((f) => ({ ...f, rating: n }))} />
                <span aria-hidden="true">★</span>
                <span className="review-sr">{n} star{n > 1 ? "s" : ""}</span>
              </label>
            ))}
          </fieldset>
          <label className="review-field">
            <span>Your review</span>
            <textarea
              rows={4}
              maxLength={1000}
              value={form.comment}
              onChange={(e) => setForm((f) => ({ ...f, comment: e.target.value }))}
              placeholder="What did you learn? How were the books, practice mode, your mentor or support?"
              required
            />
            <span className="review-muted">
              {form.comment.trim().length < 30 ? `${30 - form.comment.trim().length} more characters needed` : `${form.comment.length}/1000`}. No links or contact details.
            </span>
          </label>
          {error && <p className="review-error" role="alert">{error}</p>}
          <div className="review-write-actions">
            <button type="submit" className="review-download-btn primary" disabled={busy || !form.rating || form.comment.trim().length < 30}>
              {busy ? "Saving..." : review ? "Save changes" : "Post review"}
            </button>
            {review && <button type="button" className="review-download-btn secondary" disabled={busy} onClick={() => setEditing(false)}>Cancel</button>}
          </div>
        </form>
      )}
    </section>
  );
}

// ---------- One review ----------
function ReviewCard({ r }) {
  const [open, setOpen] = useState(false);
  const long = r.comment.length > 220;
  return (
    <article className="review-card">
      <div className="left"><Avatar name={r.name} photo={r.photo} /></div>
      <div className="right">
        <div className="rhead">
          <div className="name">{r.name}</div>
          <div className="meta">
            <span className="registered">{day(r.createdAt)}{r.edited ? " (edited)" : ""}</span>
            <span className="review-books"><FaBookOpen aria-hidden="true" /> Read {r.booksRead} Academy books</span>
          </div>
        </div>
        <div className="rating-row">
          <Stars value={r.rating} />
          <span className="rating-num">{r.rating}.0</span>
        </div>
        <p className="comment">{open || !long ? r.comment : `${r.comment.slice(0, 220)}...`}</p>
        {long && (
          <button type="button" className="read-toggle" onClick={() => setOpen((o) => !o)}>
            {open ? "Show less" : "Read more"}
          </button>
        )}
      </div>
    </article>
  );
}

export default function Reviews() {
  const [page, setPage] = useState(1);
  const [state, setState] = useState({ loading: true, error: "", data: null });

  const isNativeApp = useMemo(() => {
    if (typeof window === "undefined") return false;
    const capacitor = window.Capacitor;
    if (capacitor?.isNativePlatform?.()) return true;
    const platform = capacitor?.getPlatform?.();
    return window.location.protocol === "capacitor:" || platform === "android" || platform === "ios";
  }, []);

  const load = useCallback(async () => {
    try {
      const res = await api.get("/api/reviews", { params: { page } });
      setState({ loading: false, error: "", data: res.data });
    } catch (err) {
      setState((s) => ({ ...s, loading: false, error: errText(err, "We couldn't load the reviews. Please try again.") }));
    }
  }, [page]);

  useEffect(() => {
    load();
  }, [load]);

  const data = state.data;

  return (
    <div className="reviews-page">
      <h1>What our members say</h1>

      <div className="review-top-grid">
        <DownloadCard isNativeApp={isNativeApp} />
        {data ? <Summary summary={data.summary} requirement={data.requirement} /> : <div className="overall-wrap" />}
      </div>

      <Highlights />
      <WriteReview onSaved={load} />

      <div className="list-wrap">
        {state.error && <p className="review-error" role="alert">{state.error}</p>}
        {data && data.reviews.length === 0 && (
          <p className="review-empty">
            No reviews yet. The first ones will come from members who finish the Academy books in Tracks 1–{data.requirement.tracks}.
          </p>
        )}
        {data?.reviews.map((r) => <ReviewCard key={r.id} r={r} />)}

        {data && data.pages > 1 && (
          <div className="pagination">
            <button type="button" onClick={() => setPage(1)} disabled={page === 1}>« First</button>
            <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>‹ Prev</button>
            <span>Page {data.page} of {data.pages}</span>
            <button type="button" onClick={() => setPage((p) => Math.min(data.pages, p + 1))} disabled={page === data.pages}>Next ›</button>
            <button type="button" onClick={() => setPage(data.pages)} disabled={page === data.pages}>Last »</button>
          </div>
        )}
      </div>
    </div>
  );
}
