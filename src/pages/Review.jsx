// src/pages/Review.jsx
// Reviews page: the app download (Android app, iPhone home screen), what members learn with,
// and the reviews in components/ReviewData.js.
import React, { useMemo, useState } from "react";
import { FiDownload, FiExternalLink, FiGlobe, FiShare, FiSmartphone } from "react-icons/fi";
import { FaBookOpen, FaChartLine, FaShieldAlt } from "react-icons/fa";
import { BookOpen, GraduationCap, LifeBuoy, LineChart } from "lucide-react";
import { reviewsData } from "../components/ReviewData";
import "../styles/Review.css";

const PER_PAGE = 10;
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
  const src = photo && !broken ? photo : null;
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
        Android: version 1.2, with spot and futures practice trading. Already have the app? Uninstall it first, then install
        this one: version 1.2 is signed with a new key, so it can't install over an older version. Your account and progress
        are kept; just sign in again.
      </p>
    </section>
  );
}

// ---------- What members learn with ----------
const HIGHLIGHTS = [
  { icon: BookOpen, title: "Academy library", text: "100 books in ten tracks, from the foundations to professional trading, all published." },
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
function Summary({ summary }) {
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
        </div>
      </div>
    </div>
  );
}

// ---------- One review ----------
function ReviewCard({ r }) {
  const [open, setOpen] = useState(false);
  const long = r.comment.length > 220;
  return (
    <article className="review-card">
      <div className="left"><Avatar name={r.name} photo={r.avatar} /></div>
      <div className="right">
        <div className="rhead">
          <div className="name">{r.name}</div>
          <div className="meta">
            <span className="registered">Member since {day(r.registered)}</span>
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

  const isNativeApp = useMemo(() => {
    if (typeof window === "undefined") return false;
    const capacitor = window.Capacitor;
    if (capacitor?.isNativePlatform?.()) return true;
    const platform = capacitor?.getPlatform?.();
    return window.location.protocol === "capacitor:" || platform === "android" || platform === "ios";
  }, []);

  const summary = useMemo(() => {
    const count = reviewsData.length;
    const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    for (const r of reviewsData) distribution[r.rating] += 1;
    const average = count ? Math.round((reviewsData.reduce((sum, r) => sum + r.rating, 0) / count) * 10) / 10 : null;
    return { count, average, distribution };
  }, []);

  const pages = Math.max(1, Math.ceil(reviewsData.length / PER_PAGE));
  const shown = reviewsData.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  return (
    <div className="reviews-page">
      <h1>What our members say</h1>

      <div className="review-top-grid">
        <DownloadCard isNativeApp={isNativeApp} />
        <Summary summary={summary} />
      </div>

      <Highlights />

      <div className="list-wrap">
        {shown.map((r, i) => <ReviewCard key={`${page}-${i}`} r={r} />)}

        {pages > 1 && (
          <div className="pagination">
            <button type="button" onClick={() => setPage(1)} disabled={page === 1}>« First</button>
            <button type="button" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>‹ Prev</button>
            <span>Page {page} of {pages}</span>
            <button type="button" onClick={() => setPage((p) => Math.min(pages, p + 1))} disabled={page === pages}>Next ›</button>
            <button type="button" onClick={() => setPage(pages)} disabled={page === pages}>Last »</button>
          </div>
        )}
      </div>
    </div>
  );
}
