// src/learn/Learn.jsx
// Trading Academy: library of books, a book's contents page, and the chapter reader.
// Chapter text and PDFs come from the backend and need an active Academy plan,
// except the free preview chapter.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, BookOpen, Check, Clock, Download, FlaskConical, Lock, Sparkles } from "lucide-react";
import Markdown from "./Markdown";
import AppLoader from "../components/AppLoader";
import { bookProgress, downloadPdf, fetchChapter, isFreePreview, loadProgress, markChapterRead, useCatalog } from "./books";
import "./learn.css";

const LevelTag = ({ level }) => <span className={`ac-level ${level.toLowerCase()}`}>{level}</span>;

const ProgressBar = ({ percent }) => (
  <div className="ac-progress" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
    <span style={{ width: `${percent}%` }} />
  </div>
);

const formatDate = (value) => new Date(value).toLocaleDateString([], { year: "numeric", month: "long", day: "numeric" });

// Where to resume: the first unread chapter, or the first chapter.
const resumeChapter = (book, progress) => {
  const read = new Set(progress[book.id] || []);
  return book.chapters.find((c) => !read.has(c.index)) || book.chapters[0];
};

export function PdfButton({ book, access, className = "mx-btn mx-btn-secondary", compact = false }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!book.hasPdf) return null;
  if (!access?.active) {
    return (
      <Link to="/dashboard/learn/plans" className={className} title="PDF downloads are included with an Academy plan">
        <Lock size={compact ? 13 : 16} aria-hidden="true" /> PDF
      </Link>
    );
  }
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

export function AccessBanner({ access }) {
  if (access?.active) {
    return (
      <div className="ac-access active">
        <Check size={18} aria-hidden="true" />
        <p>
          Your Academy plan is active until <strong>{formatDate(access.endsAt)}</strong>. Every book, including new ones, is
          yours to read and download.
        </p>
        <Link to="/dashboard/learn/plans" className="ac-link">Plan & receipts</Link>
      </div>
    );
  }
  return (
    <div className="ac-access">
      <Sparkles size={18} aria-hidden="true" />
      <p>
        Read the first chapter of Book 1 free. An Academy plan unlocks all ten books, every future book, and PDF downloads.
      </p>
      <Link to="/dashboard/learn/plans" className="mx-btn mx-btn-primary">See plans</Link>
    </div>
  );
}

export function BookCard({ book, progress, access }) {
  const p = bookProgress(progress, book);
  const next = resumeChapter(book, progress);
  const done = p.read === p.total;
  return (
    <article className="ac-card">
      <div className="ac-card-top">
        <span className="ac-book-number">Book {book.number}</span>
        <LevelTag level={book.level} />
      </div>
      <h3>{book.title}</h3>
      <p>{book.subtitle}</p>
      <div className="ac-card-meta">
        <span><BookOpen size={14} aria-hidden="true" /> {book.chapters.length} chapters</span>
        <span><Clock size={14} aria-hidden="true" /> {book.minutes} min</span>
        {!access?.active && <span><Lock size={13} aria-hidden="true" /> Members</span>}
      </div>
      <ProgressBar percent={p.percent} />
      <div className="ac-card-actions">
        <span className="ac-card-progress">{done ? "Completed" : p.read ? `${p.read} of ${p.total} read` : "Not started"}</span>
        <PdfButton book={book} access={access} className="ac-pdf-link" compact />
        <Link to={p.read && !done ? `/dashboard/learn/${book.id}/${next.slug}` : `/dashboard/learn/${book.id}`} className="ac-link">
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
  const { loading, error, books, access, reload } = useCatalog();
  const [progress] = useState(loadProgress);
  const totals = useMemo(() => {
    const all = books.reduce((acc, b) => acc + b.chapters.length, 0);
    const read = books.reduce((acc, b) => acc + bookProgress(progress, b).read, 0);
    return { all, read, percent: all ? Math.round((read / all) * 100) : 0 };
  }, [books, progress]);

  if (loading) return <AppLoader label="Loading the Academy..." compact />;
  if (error) return <CatalogError error={error} reload={reload} />;

  return (
    <div className="academy">
      <section className="ac-hero">
        <div>
          <span className="mx-eyebrow">Trading Academy</span>
          <h2>Learn to read the market, step by step</h2>
          <p>
            Ten books that take you from what a market is to building and testing your own trading plan. Read them in
            order, and practise each chapter on the demo account before moving on.
          </p>
        </div>
        <div className="ac-hero-progress">
          <span>Your progress</span>
          <strong>{totals.percent}%</strong>
          <ProgressBar percent={totals.percent} />
          <small>{totals.read} of {totals.all} chapters read</small>
        </div>
      </section>

      <AccessBanner access={access} />

      <div className="ac-grid">
        {books.map((book) => (
          <BookCard key={book.id} book={book} progress={progress} access={access} />
        ))}
      </div>

      <aside className="ac-note">
        <FlaskConical size={18} aria-hidden="true" />
        <p>
          Reading builds understanding; practice builds skill. Use the <Link to="/dashboard/trade/demo">demo account</Link> to try every
          idea with practice money. These books are educational and are not financial advice.
        </p>
      </aside>
    </div>
  );
}

export function LearnBook() {
  const { bookId } = useParams();
  const { loading, error, books, access, freePreview, reload } = useCatalog();
  const [progress] = useState(loadProgress);

  if (loading) return <AppLoader label="Loading book..." compact />;
  if (error) return <CatalogError error={error} reload={reload} />;
  const book = books.find((b) => b.id === bookId);
  if (!book) return <Navigate to="/dashboard/learn" replace />;

  const read = new Set(progress[book.id] || []);
  const p = bookProgress(progress, book);
  const next = resumeChapter(book, progress);
  const canRead = (c) => access.active || isFreePreview(freePreview, book, c);

  return (
    <div className="academy ac-book">
      <Link to="/dashboard/learn" className="ac-back"><ArrowLeft size={16} aria-hidden="true" /> All books</Link>

      <header className="ac-book-head">
        <div className="ac-card-top">
          <span className="ac-book-number">Book {book.number} of {books.length}</span>
          <LevelTag level={book.level} />
        </div>
        <h2>{book.title}</h2>
        <p className="ac-book-subtitle">{book.subtitle}</p>
        {book.intro && <div className="ac-book-intro"><Markdown source={book.intro} /></div>}
        <div className="ac-book-actions">
          {access.active || book.chapters.some(canRead) ? (
            <Link to={`/dashboard/learn/${book.id}/${(access.active ? next : book.chapters.find(canRead)).slug}`} className="mx-btn mx-btn-primary">
              {!access.active ? "Read the free chapter" : p.read ? (p.read === p.total ? "Read again" : "Continue reading") : "Start reading"}{" "}
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          ) : (
            <Link to="/dashboard/learn/plans" className="mx-btn mx-btn-primary">
              <Lock size={16} aria-hidden="true" /> Unlock this book
            </Link>
          )}
          <PdfButton book={book} access={access} />
          <span className="ac-book-stats">{book.chapters.length} chapters · about {book.minutes} minutes · {p.read} read</span>
        </div>
      </header>

      <ol className="ac-toc">
        {book.chapters.map((c) => (
          <li key={c.slug}>
            <Link to={`/dashboard/learn/${book.id}/${c.slug}`} className={read.has(c.index) ? "read" : ""}>
              <span className="ac-toc-num">{read.has(c.index) ? <Check size={15} aria-label="Read" /> : c.index + 1}</span>
              <span className="ac-toc-title">{c.title}</span>
              {canRead(c) ? (
                !access.active && <span className="ac-free-tag">Free</span>
              ) : (
                <Lock size={14} className="ac-toc-lock" aria-label="Members only" />
              )}
              <span className="ac-toc-time">{c.minutes} min</span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}

function LockedChapter({ book, chapter }) {
  return (
    <div className="ac-locked">
      <Lock size={22} aria-hidden="true" />
      <h3>This chapter is for Academy members</h3>
      <p>
        <strong>{chapter.title}</strong> is part of Book {book.number}: {book.title}. An Academy plan unlocks all ten books,
        every book added later, and PDF downloads of each one.
      </p>
      <div className="ac-locked-actions">
        <Link to="/dashboard/learn/plans" className="mx-btn mx-btn-primary">See plans</Link>
        <Link to="/dashboard/learn/markets/what-a-market-is" className="mx-btn mx-btn-secondary">Read the free chapter</Link>
      </div>
    </div>
  );
}

export function LearnChapter() {
  const { bookId, chapterSlug } = useParams();
  const { loading, error, books, reload } = useCatalog();
  const [progress, setProgress] = useState(loadProgress);
  const [content, setContent] = useState({ status: "loading", body: "" });
  const endRef = useRef(null);

  const book = books.find((b) => b.id === bookId);
  const chapter = book?.chapters.find((c) => c.slug === chapterSlug);

  // Load the chapter text, and scroll to the top for each new chapter.
  useEffect(() => {
    if (!book || !chapter) return undefined;
    let active = true;
    window.scrollTo({ top: 0 });
    setContent({ status: "loading", body: "" });
    fetchChapter(book.id, chapter.slug)
      .then((data) => active && setContent({ status: "ready", body: data.body }))
      .catch((err) => active && setContent({ status: err.locked ? "locked" : "error", body: "" }));
    return () => {
      active = false;
    };
  }, [book, chapter]);

  // Mark the chapter read once the reader reaches the end of it.
  useEffect(() => {
    if (content.status !== "ready" || !endRef.current) return undefined;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) setProgress(markChapterRead(book.id, chapter.index));
    });
    observer.observe(endRef.current);
    return () => observer.disconnect();
  }, [content.status, book, chapter]);

  if (loading) return <AppLoader label="Loading chapter..." compact />;
  if (error) return <CatalogError error={error} reload={reload} />;
  if (!book) return <Navigate to="/dashboard/learn" replace />;
  if (!chapter) return <Navigate to={`/dashboard/learn/${book.id}`} replace />;

  const prev = book.chapters[chapter.index - 1];
  const next = book.chapters[chapter.index + 1];
  const nextBook = books[book.number]; // book.number is 1-based
  const read = new Set(progress[book.id] || []);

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
        {content.status === "locked" && <LockedChapter book={book} chapter={chapter} />}
        {content.status === "ready" && (
          <>
            <Markdown source={content.body} />
            <div ref={endRef} className="ac-article-end">
              {read.has(chapter.index) && <span className="ac-read-badge"><Check size={14} aria-hidden="true" /> Chapter read</span>}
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
