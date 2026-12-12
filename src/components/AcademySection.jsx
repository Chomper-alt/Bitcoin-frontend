// src/components/AcademySection.jsx
// Home page: the Trading Academy at a glance: free books, the tracks, and plan status.
import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, GraduationCap, Lock } from "lucide-react";
import { bookProgress, libraryStats, useCatalog } from "../learn/books";
import { PdfButton } from "../learn/Learn";
import "../styles/AcademySection.css";

export default function AcademySection() {
  const { loading, tracks, books, access, reading } = useCatalog();
  const progress = reading.progress;
  if (loading || !books.length) return null;

  const stats = libraryStats(books);
  const freeBooks = books.filter((b) => b.free && b.published);

  return (
    <section className="academy-section" aria-labelledby="academy-title">
      <div className="mx-container">
        <div className="academy-head">
          <div>
            <span className="mx-eyebrow"><GraduationCap size={14} aria-hidden="true" /> Trading Academy</span>
            <h2 id="academy-title" className="mx-section-title">A complete trading library, from first steps to professional practice</h2>
            <p className="mx-section-lead">
              {stats.published >= stats.total
                ? `${stats.total} books across ${tracks.length} tracks, all published.`
                : `${stats.total} books across ${tracks.length} tracks, with ${stats.published} published so far and new books released regularly.`}{" "}
              Every chapter ends with a practice task for the demo account. All of Track
              1, Foundations ({stats.free} books), is free.
            </p>
          </div>
          <div className="academy-head-side">
            {access.active ? (
              <>
                <span className="academy-progress-label">Your plan</span>
                <strong>Active</strong>
                <span className="academy-progress-label">five books open at a time</span>
                <Link to="/dashboard/learn" className="mx-btn mx-btn-primary">
                  Open the Academy <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </>
            ) : (
              <>
                <span className="academy-progress-label">Full library from</span>
                <strong>$100</strong>
                <span className="academy-progress-label">a month · Track 1 free</span>
                <Link to="/dashboard/learn/plans" className="mx-btn mx-btn-primary">
                  See plans <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <Link to="/dashboard/learn" className="academy-free-link">Browse the library</Link>
              </>
            )}
          </div>
        </div>

        <h3 className="academy-sub">Start free</h3>
        <ol className="academy-books">
          {freeBooks.map((book) => {
            const p = bookProgress(progress, book);
            return (
              <li key={book.id} className="academy-book">
                <Link to={`/dashboard/learn/${book.id}`} className="academy-book-main">
                  <span className="academy-book-num">{String(book.number).padStart(2, "0")}</span>
                  <span className="academy-book-text">
                    <span className="academy-book-title">{book.title}</span>
                    <span className="academy-book-sub">{book.subtitle}</span>
                  </span>
                  <span className="academy-book-level free">Free</span>
                </Link>
                <div className="academy-book-foot">
                  <span className="academy-book-meta">
                    {p.read === p.total ? "Completed" : p.read ? `${p.read}/${p.total} read` : `${book.chapters.length} chapters`}
                  </span>
                  <div className="academy-book-bar" aria-hidden="true"><span style={{ width: `${p.percent}%` }} /></div>
                  <PdfButton book={book} className="academy-book-pdf" compact />
                </div>
              </li>
            );
          })}
        </ol>

        <h3 className="academy-sub">The tracks</h3>
        <ul className="academy-tracks">
          {tracks.map((t, i) => {
            const trackBooks = books.filter((b) => b.track === t.id);
            const published = trackBooks.filter((b) => b.published).length;
            return (
              <li key={t.id}>
                <Link to="/dashboard/learn" className="academy-track">
                  <span className="academy-track-num">{i + 1}</span>
                  <span className="academy-track-text">
                    <span className="academy-track-title">{t.title}</span>
                    <span className="academy-track-desc">{t.description}</span>
                  </span>
                  <span className="academy-track-count">
                    {access.active || published === 0 ? <BookOpen size={13} aria-hidden="true" /> : <Lock size={12} aria-hidden="true" />}{" "}
                    {published ? `${published}/${trackBooks.length}` : `${trackBooks.length} coming`}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
