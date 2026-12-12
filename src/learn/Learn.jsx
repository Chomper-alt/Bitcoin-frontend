// src/learn/Learn.jsx
// Trading Academy: the library (grouped into tracks), a book's contents page, and the
// chapter reader. Chapter text comes from the backend: free books are open to everyone
// signed in (with PDFs); member books need an Academy plan, are read online only with a
// stamp of the member's account ID, and open five at a time as the member finishes the
// books before them. Unpublished books are shown as "Coming soon".
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, BookOpen, Check, Clock, Download, FlaskConical, Hourglass, Lock, ShieldCheck, Sparkles } from "lucide-react";
import Markdown from "./Markdown";
import AppLoader from "../components/AppLoader";
import {
  bookProgress,
  bookState,
  canDownloadPdf,
  downloadPdf,
  fetchChapter,
  finishChapter,
  libraryStats,
  openSetLabel,
  opensLabel,
  trackNumber,
  unfinishedOpenBooks,
  useCatalog,
} from "./books";
import "./learn.css";

// A faint, repeating member-ID mark behind the text of member chapters.
const watermarkStyle = (text) => {
  const safe = text.replace(/[<>&"']/g, "");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="340" height="200"><text x="20" y="110" transform="rotate(-24 170 100)" font-family="sans-serif" font-size="14" fill="rgba(128,140,160,0.13)">${safe}</text></svg>`;
  return { backgroundImage: `url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}")`, backgroundRepeat: "repeat" };
};

const LevelTag = ({ level }) => <span className={`ac-level ${level.toLowerCase()}`}>{level}</span>;

const ProgressBar = ({ percent }) => (
  <div className="ac-progress" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
    <span style={{ width: `${percent}%` }} />
  </div>
);

const formatDate = (value) => new Date(value).toLocaleDateString([], { year: "numeric", month: "long", day: "numeric" });
const formatDateTime = (value) =>
  new Date(value).toLocaleString([], { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

// Where to resume: the first unread chapter, or the first chapter.
const resumeChapter = (book, progress) => {
  const read = new Set(progress[book.id] || []);
  return book.chapters.find((c) => !read.has(c.index)) || book.chapters[0];
};

// Free books have PDFs for everyone. Member books have them on the 1-year and 5-year plans once
// unlocked; the server marks each copy with the member's account ID.
export function PdfButton({ book, access, reading, className = "mx-btn mx-btn-secondary", compact = false }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!canDownloadPdf(book, access, reading)) return null;
  const onClick = async () => {
    setBusy(true);
    setError("");
    try {
      await downloadPdf(book);
    } catch {
      setError("Download failed. Please try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <button type="button" className={className} onClick={onClick} disabled={busy} aria-label={`Download ${book.title} as PDF`}>
        <Download size={compact ? 14 : 16} aria-hidden="true" /> {busy ? "Preparing..." : compact ? "PDF" : "Download PDF"}
      </button>
      {error && <span className="ac-inline-error" role="alert">{error}</span>}
    </>
  );
}

export function AccessBanner({ access, stats }) {
  if (access?.active) {
    return (
      <div className="ac-access active">
        <Check size={18} aria-hidden="true" />
        <p>
          Your {access.planLabel ? <strong>{access.planLabel}</strong> : "Academy"} plan covers{" "}
          {access.tracks == null ? "every track" : `Tracks 1–${access.tracks}`}
          {access.pdf && access.pdf !== "none" ? ", with PDFs of unlocked books," : ""} until{" "}
          <strong>{formatDate(access.endsAt)}</strong>. Books open five at a time: finish the open books and the next five open a
          day later.
        </p>
        <Link to="/dashboard/learn/plans" className="ac-link">Plan</Link>
        <Link to="/dashboard/transactions#receipts" className="ac-link">Receipts</Link>
      </div>
    );
  }
  return (
    <div className="ac-access">
      <Sparkles size={18} aria-hidden="true" />
      <p>
        All of Track 1, Foundations ({stats.free} books), is free, PDFs included. Books open five at a time: finish the open
        ones and the next five open a day later. An Academy plan opens the other {stats.published - stats.free} published books the
        same way, plus every new book as it's released.
      </p>
      <Link to="/dashboard/learn/plans" className="mx-btn mx-btn-primary">See plans</Link>
    </div>
  );
}

// Which set of books is open, what's left in it, and when the next set opens. Without a plan
// this is the free Track 1.
export function UnlockPanel({ books, reading }) {
  if (!reading?.batch || reading.allOpen) return null;
  const left = unfinishedOpenBooks(books, reading);
  const size = reading.batch.books.length;
  const percent = size ? Math.round((reading.batch.finished / size) * 100) : 0;
  return (
    <section className="ac-unlock" aria-label="Your open books">
      <div className="ac-unlock-text">
        <span className="ac-unlock-label">Open now: {openSetLabel(books, reading)}</span>
        {reading.nextUnlockAt ? (
          <strong>The next {reading.batchSize} books open {formatDateTime(reading.nextUnlockAt)}</strong>
        ) : (
          <strong>
            Finish {left.length === size ? "these books" : `the ${left.length} remaining`} to open the next {reading.batchSize}
          </strong>
        )}
        <small>
          {reading.batch.finished} of {size} finished · the next set opens {reading.delayHours} hours after you finish the last one
        </small>
      </div>
      <ProgressBar percent={percent} />
      {left[0] && (
        <Link to={`/dashboard/learn/${left[0].id}`} className="mx-btn mx-btn-primary ac-unlock-btn">
          Continue Book {left[0].number} <ArrowRight size={16} aria-hidden="true" />
        </Link>
      )}
    </section>
  );
}

export function BookCard({ book, books, access, reading }) {
  const progress = reading.progress;
  if (!book.published) {
    return (
      <article className="ac-card soon">
        <div className="ac-card-top">
          <span className="ac-book-number">Book {book.number}</span>
          <span className="ac-soon-tag"><Hourglass size={12} aria-hidden="true" /> Coming soon</span>
        </div>
        <h3>{book.title}</h3>
        <p>{book.subtitle}</p>
        <div className="ac-card-meta">
          <LevelTag level={book.level} />
        </div>
      </article>
    );
  }
  const p = bookProgress(progress, book);
  const next = resumeChapter(book, progress);
  const done = p.read === p.total;
  const state = bookState(book, access, reading);
  const readable = state === "open";
  return (
    <article className={`ac-card ${state === "sequence" ? "waiting" : ""}`}>
      <div className="ac-card-top">
        <span className="ac-book-number">Book {book.number}</span>
        {book.free && !access?.active ? <span className="ac-free-tag">Free</span> : <LevelTag level={book.level} />}
      </div>
      <h3>{book.title}</h3>
      <p>{book.subtitle}</p>
      <div className="ac-card-meta">
        <span><BookOpen size={14} aria-hidden="true" /> {book.chapters.length} chapters</span>
        <span><Clock size={14} aria-hidden="true" /> {book.minutes} min</span>
        {state === "plan" && <span><Lock size={13} aria-hidden="true" /> Members</span>}
        {state === "track" && <span><Lock size={13} aria-hidden="true" /> Higher plan</span>}
        {state === "sequence" && <span className="ac-opens"><Lock size={13} aria-hidden="true" /> {opensLabel(book, books, reading)}</span>}
      </div>
      <ProgressBar percent={p.percent} />
      <div className="ac-card-actions">
        <span className="ac-card-progress">{done ? "Completed" : p.read ? `${p.read} of ${p.total} read` : "Not started"}</span>
        <PdfButton book={book} access={access} reading={reading} className="ac-pdf-link" compact />
        <Link to={p.read && !done && readable ? `/dashboard/learn/${book.id}/${next.slug}` : `/dashboard/learn/${book.id}`} className="ac-link">
          {done ? "Review" : p.read ? "Continue" : "Open"} <ArrowRight size={15} aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

const CatalogError = ({ error, reload }) => (
  <div className="academy">
    <div className="ac-access">
      <p>{error}</p>
      <button type="button" className="mx-btn mx-btn-secondary" onClick={reload}>Try again</button>
    </div>
  </div>
);

export function LearnLibrary() {
  const { loading, error, tracks, books, access, reading, reload } = useCatalog();
  const progress = reading.progress;
  const [trackFilter, setTrackFilter] = useState("all");
  const stats = useMemo(() => libraryStats(books), [books]);
  const totals = useMemo(() => {
    const published = books.filter((b) => b.published);
    const all = published.reduce((acc, b) => acc + b.chapters.length, 0);
    const read = published.reduce((acc, b) => acc + bookProgress(progress, b).read, 0);
    return { all, read, percent: all ? Math.round((read / all) * 100) : 0 };
  }, [books, progress]);

  if (loading) return <AppLoader label="Loading the Academy..." compact />;
  if (error) return <CatalogError error={error} reload={reload} />;

  const shownTracks = trackFilter === "all" ? tracks : tracks.filter((t) => t.id === trackFilter);

  return (
    <div className="academy">
      <section className="ac-hero">
        <div>
          <span className="mx-eyebrow">Trading Academy</span>
          <h2>A complete trading library, from first steps to professional practice</h2>
          <p>
            {stats.published >= stats.total
              ? `${stats.total} books across ${tracks.length} tracks, all published.`
              : `${stats.total} books across ${tracks.length} tracks: ${stats.published} published so far, with new books released regularly.`}{" "}
            Start with Foundations, practise each chapter on the practice account, then go deeper in the tracks that
            match how you want to trade.
          </p>
        </div>
        <div className="ac-hero-progress">
          <span>Your progress</span>
          <strong>{totals.percent}%</strong>
          <ProgressBar percent={totals.percent} />
          <small>{totals.read} of {totals.all} published chapters read</small>
        </div>
      </section>

      <AccessBanner access={access} stats={stats} />
      <UnlockPanel books={books} reading={reading} />

      <nav className="ac-track-filter" aria-label="Tracks">
        <button type="button" className={trackFilter === "all" ? "active" : ""} onClick={() => setTrackFilter("all")}>
          All tracks
        </button>
        {tracks.map((t) => (
          <button key={t.id} type="button" className={trackFilter === t.id ? "active" : ""} onClick={() => setTrackFilter(t.id)}>
            {t.title}
          </button>
        ))}
      </nav>

      {shownTracks.map((track) => {
        const trackBooks = books.filter((b) => b.track === track.id);
        const published = trackBooks.filter((b) => b.published).length;
        return (
          <section key={track.id} className="ac-track" aria-labelledby={`track-${track.id}`}>
            <div className="ac-track-head">
              <div>
                <span className="ac-track-num">Track {tracks.indexOf(track) + 1}</span>
                <h3 id={`track-${track.id}`}>{track.title}</h3>
                <p>{track.description}</p>
              </div>
              <span className="ac-track-count">
                {published} of {trackBooks.length} published
              </span>
            </div>
            <div className="ac-grid">
              {trackBooks.map((book) => (
                <BookCard key={book.id} book={book} books={books} access={access} reading={reading} />
              ))}
            </div>
            
          </section>
        );
      })}

      <aside className="ac-note">
        <FlaskConical size={18} aria-hidden="true" />
        <p>
          Reading builds understanding; practice builds skill. Use the <Link to="/dashboard/trade/demo">practice account</Link> to try every
          idea with practice money. These books are educational and are not financial advice.
        </p>
      </aside>
    </div>
  );
}

export function LearnBook() {
  const { bookId } = useParams();
  const { loading, error, tracks, books, access, reading, reload } = useCatalog();
  const progress = reading.progress;

  if (loading) return <AppLoader label="Loading book..." compact />;
  if (error) return <CatalogError error={error} reload={reload} />;
  const book = books.find((b) => b.id === bookId);
  if (!book) return <Navigate to="/dashboard/learn" replace />;
  const track = tracks.find((t) => t.id === book.track);

  if (!book.published) {
    return (
      <div className="academy ac-book">
        <Link to="/dashboard/learn" className="ac-back"><ArrowLeft size={16} aria-hidden="true" /> All books</Link>
        <header className="ac-book-head">
          <div className="ac-card-top">
            <span className="ac-book-number">Book {book.number} · {track?.title}</span>
            <span className="ac-soon-tag"><Hourglass size={12} aria-hidden="true" /> Coming soon</span>
          </div>
          <h2>{book.title}</h2>
          <p className="ac-book-subtitle">{book.subtitle}</p>
          <p className="ac-muted">
            This book is being written and isn't available yet. Academy members get it automatically when it's released.
          </p>
        </header>
      </div>
    );
  }

  const read = new Set(progress[book.id] || []);
  const p = bookProgress(progress, book);
  const next = resumeChapter(book, progress);
  const state = bookState(book, access, reading);
  const readable = state === "open";
  const nextToFinish = unfinishedOpenBooks(books, reading)[0];

  return (
    <div className="academy ac-book">
      <Link to="/dashboard/learn" className="ac-back"><ArrowLeft size={16} aria-hidden="true" /> All books</Link>

      <header className="ac-book-head">
        <div className="ac-card-top">
          <span className="ac-book-number">Book {book.number} · {track?.title}</span>
          {book.free && !access.active ? <span className="ac-free-tag">Free book</span> : <LevelTag level={book.level} />}
        </div>
        <h2>{book.title}</h2>
        <p className="ac-book-subtitle">{book.subtitle}</p>
        {book.intro && <div className="ac-book-intro"><Markdown source={book.intro} /></div>}
        <div className="ac-book-actions">
          {readable ? (
            <Link to={`/dashboard/learn/${book.id}/${next.slug}`} className="mx-btn mx-btn-primary">
              {p.read ? (p.read === p.total ? "Read again" : "Continue reading") : "Start reading"} <ArrowRight size={16} aria-hidden="true" />
            </Link>
          ) : state === "plan" ? (
            <Link to="/dashboard/learn/plans" className="mx-btn mx-btn-primary">
              <Lock size={16} aria-hidden="true" /> Unlock this book
            </Link>
          ) : state === "track" ? (
            <Link to="/dashboard/learn/plans" className="mx-btn mx-btn-primary">
              <Lock size={16} aria-hidden="true" /> Upgrade for Track {trackNumber(book)}
            </Link>
          ) : (
            <>
              <span className="ac-opens-pill"><Lock size={15} aria-hidden="true" /> {opensLabel(book, books, reading)}</span>
              {nextToFinish && (
                <Link to={`/dashboard/learn/${nextToFinish.id}`} className="mx-btn mx-btn-secondary">
                  Continue Book {nextToFinish.number}
                </Link>
              )}
            </>
          )}
          <PdfButton book={book} access={access} reading={reading} />
          <span className="ac-book-stats">{book.chapters.length} chapters · about {book.minutes} minutes · {p.read} read</span>
        </div>
      </header>

      <ol className="ac-toc">
        {book.chapters.map((c) => (
          <li key={c.slug}>
            <Link to={`/dashboard/learn/${book.id}/${c.slug}`} className={read.has(c.index) ? "read" : ""}>
              <span className="ac-toc-num">{read.has(c.index) ? <Check size={15} aria-label="Read" /> : c.index + 1}</span>
              <span className="ac-toc-title">{c.title}</span>
              {!readable && <Lock size={14} className="ac-toc-lock" aria-label="Members only" />}
              <span className="ac-toc-time">{c.minutes} min</span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}

function LockedChapter({ book, chapter, freeBook, reason, tracks, nextUnlockAt, nextToFinish }) {
  if (reason === "track") {
    return (
      <div className="ac-locked">
        <Lock size={22} aria-hidden="true" />
        <h3>This book is outside your plan</h3>
        <p>
          Book {book.number} is in Track {trackNumber(book)}, and your plan covers {tracks ? `Tracks 1–${tracks}` : "fewer tracks"}.
          A higher plan opens it straight away, and the time you have left still counts.
        </p>
        <div className="ac-locked-actions">
          <Link to="/dashboard/learn/plans" className="mx-btn mx-btn-primary">See plans</Link>
          <Link to="/dashboard/learn" className="mx-btn mx-btn-secondary">Back to the library</Link>
        </div>
      </div>
    );
  }
  if (reason === "sequence") {
    return (
      <div className="ac-locked">
        <Lock size={22} aria-hidden="true" />
        <h3>This book hasn't opened for you yet</h3>
        <p>
          Books open five at a time.{" "}
          {nextUnlockAt ? (
            <>Book {book.number} is in the next set, which opens <strong>{formatDateTime(nextUnlockAt)}</strong>.</>
          ) : (
            <>Finish the books that are open now, and the next set opens a day later.</>
          )}
        </p>
        <div className="ac-locked-actions">
          {nextToFinish && (
            <Link to={`/dashboard/learn/${nextToFinish.id}`} className="mx-btn mx-btn-primary">Continue Book {nextToFinish.number}</Link>
          )}
          <Link to="/dashboard/learn" className="mx-btn mx-btn-secondary">Back to the library</Link>
        </div>
      </div>
    );
  }
  return (
    <div className="ac-locked">
      <Lock size={22} aria-hidden="true" />
      <h3>This chapter is for Academy members</h3>
      <p>
        <strong>{chapter.title}</strong> is part of Book {book.number}: {book.title}. An Academy plan opens the member books five
        at a time as you read, plus every new book as it's released.
      </p>
      <div className="ac-locked-actions">
        <Link to="/dashboard/learn/plans" className="mx-btn mx-btn-primary">See plans</Link>
        {freeBook && (
          <Link to={`/dashboard/learn/${freeBook.id}`} className="mx-btn mx-btn-secondary">Read a free book</Link>
        )}
      </div>
    </div>
  );
}

export function LearnChapter() {
  const { bookId, chapterSlug } = useParams();
  const { loading, error, books, reading, reload } = useCatalog();
  const [progress, setProgress] = useState(null); // server progress after finishing a chapter here
  const [content, setContent] = useState({ status: "loading", body: "" });
  const [finishNote, setFinishNote] = useState("");
  const endRef = useRef(null);

  const book = books.find((b) => b.id === bookId);
  const chapter = book?.chapters.find((c) => c.slug === chapterSlug);

  // Load the chapter text, and scroll to the top for each new chapter.
  useEffect(() => {
    if (!book || !chapter) return undefined;
    let active = true;
    window.scrollTo({ top: 0 });
    setContent({ status: "loading", body: "" });
    setFinishNote("");
    fetchChapter(book.id, chapter.slug)
      .then((data) => active && setContent({ status: "ready", body: data.body, stamp: data.stamp }))
      .catch(
        (err) =>
          active &&
          setContent({ status: err.locked ? "locked" : "error", body: "", reason: err.locked, tracks: err.tracks, nextUnlockAt: err.nextUnlockAt })
      );
    return () => {
      active = false;
    };
  }, [book, chapter]);

  // Once the reader reaches the end, tell the server. If it's too soon after opening the
  // chapter, try again when enough reading time has passed (while they're still here).
  useEffect(() => {
    if (content.status !== "ready" || !endRef.current) return undefined;
    let timer = null;
    let sent = false;
    let alive = true;
    const send = () => {
      finishChapter(book.id, chapter.slug)
        .then((r) => {
          if (!alive) return;
          setProgress(r.progress);
          setFinishNote("");
        })
        .catch((err) => {
          if (!alive || !err.readyAt) return;
          const wait = Math.max(1000, new Date(err.readyAt).getTime() - Date.now());
          const mins = Math.ceil(wait / 60000);
          setFinishNote(`This chapter counts as read after about ${mins} more minute${mins === 1 ? "" : "s"} of reading.`);
          timer = window.setTimeout(send, wait + 500);
        });
    };
    const observer = new IntersectionObserver((entries) => {
      if (!sent && entries.some((e) => e.isIntersecting)) {
        sent = true;
        send();
      }
    });
    observer.observe(endRef.current);
    return () => {
      alive = false;
      observer.disconnect();
      if (timer) window.clearTimeout(timer);
    };
  }, [content.status, book, chapter]);

  if (loading) return <AppLoader label="Loading chapter..." compact />;
  if (error) return <CatalogError error={error} reload={reload} />;
  if (!book) return <Navigate to="/dashboard/learn" replace />;
  if (!chapter) return <Navigate to={`/dashboard/learn/${book.id}`} replace />;

  const prev = book.chapters[chapter.index - 1];
  const next = book.chapters[chapter.index + 1];
  const nextBook = books.slice(book.number).find((b) => b.published); // book.number is 1-based
  const read = new Set((progress || reading.progress)[book.id] || []);
  const freeBook = books.find((b) => b.free && b.published);
  const nextToFinish = unfinishedOpenBooks(books, reading)[0];
  const stampText = content.stamp ? `Licensed to member ${content.stamp.memberId}` : "";

  return (
    <div className="academy ac-reader">
      <nav className="ac-reader-toc" aria-label={`${book.title} chapters`}>
        <Link to={`/dashboard/learn/${book.id}`} className="ac-reader-book">
          <span>Book {book.number}</span>
          <strong>{book.title}</strong>
        </Link>
        <ol>
          {book.chapters.map((c) => (
            <li key={c.slug}>
              <Link
                to={`/dashboard/learn/${book.id}/${c.slug}`}
                className={`${c.slug === chapter.slug ? "active" : ""} ${read.has(c.index) ? "read" : ""}`}
                aria-current={c.slug === chapter.slug ? "page" : undefined}
              >
                <span className="ac-toc-num">{read.has(c.index) ? <Check size={13} aria-label="Read" /> : c.index + 1}</span>
                {c.title}
              </Link>
            </li>
          ))}
        </ol>
      </nav>

      <article className="ac-article">
        <div className="ac-crumbs">
          <Link to="/dashboard/learn">Academy</Link>
          <span aria-hidden="true">/</span>
          <Link to={`/dashboard/learn/${book.id}`}>Book {book.number}</Link>
          <span aria-hidden="true">/</span>
          <span>Chapter {chapter.index + 1}</span>
        </div>
        <h2>{chapter.title}</h2>
        <p className="ac-article-meta"><Clock size={14} aria-hidden="true" /> {chapter.minutes} min read</p>

        {content.status === "loading" && <p className="ac-muted">Loading...</p>}
        {content.status === "error" && <p className="ac-inline-error">This chapter couldn't be loaded. Please try again.</p>}
        {content.status === "locked" && (
          <LockedChapter
            book={book}
            chapter={chapter}
            freeBook={freeBook}
            reason={content.reason}
            tracks={content.tracks}
            nextUnlockAt={content.nextUnlockAt}
            nextToFinish={nextToFinish}
          />
        )}
        {content.status === "ready" && (
          <>
            {stampText && (
              <p className="ac-stamp">
                <ShieldCheck size={14} aria-hidden="true" /> {stampText} · for personal study only, not for sharing
              </p>
            )}
            <div className={stampText ? "ac-stamped" : undefined} style={stampText ? watermarkStyle(stampText) : undefined}>
              <Markdown source={content.body} />
            </div>
            {stampText && <p className="ac-stamp">{stampText} · MetaTrader X Academy</p>}
            <div ref={endRef} className="ac-article-end">
              {read.has(chapter.index) && <span className="ac-read-badge"><Check size={14} aria-hidden="true" /> Chapter read</span>}
              {!read.has(chapter.index) && finishNote && <span className="ac-muted">{finishNote}</span>}
            </div>
          </>
        )}

        <nav className="ac-pager" aria-label="Chapter navigation">
          {prev ? (
            <Link to={`/dashboard/learn/${book.id}/${prev.slug}`} className="ac-pager-link">
              <small><ArrowLeft size={14} aria-hidden="true" /> Previous</small>
              <span>{prev.title}</span>
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link to={`/dashboard/learn/${book.id}/${next.slug}`} className="ac-pager-link next">
              <small>Next <ArrowRight size={14} aria-hidden="true" /></small>
              <span>{next.title}</span>
            </Link>
          ) : nextBook ? (
            <Link to={`/dashboard/learn/${nextBook.id}`} className="ac-pager-link next">
              <small>Next book <ArrowRight size={14} aria-hidden="true" /></small>
              <span>Book {nextBook.number}: {nextBook.title}</span>
            </Link>
          ) : (
            <Link to="/dashboard/learn" className="ac-pager-link next">
              <small>Finished <Check size={14} aria-hidden="true" /></small>
              <span>Back to the Academy</span>
            </Link>
          )}
        </nav>
      </article>
    </div>
  );
}
