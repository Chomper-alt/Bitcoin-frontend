// src/components/AcademySection.jsx
// Home page: the Trading Academy library with the reader's progress and plan status.
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, GraduationCap, Lock } from "lucide-react";
import { bookProgress, loadProgress, useCatalog } from "../learn/books";
import { PdfButton } from "../learn/Learn";
import "../styles/AcademySection.css";

export default function AcademySection() {
  const { loading, books, access } = useCatalog();
  const [progress] = useState(loadProgress);
  if (loading || !books.length) return null;

  const totalChapters = books.reduce((sum, b) => sum + b.chapters.length, 0);
  const readChapters = books.reduce((sum, b) => sum + bookProgress(progress, b).read, 0);
  const totalHours = Math.max(1, Math.round(books.reduce((sum, b) => sum + b.minutes, 0) / 60));

  return (
    <section className="academy-section" aria-labelledby="academy-title">
      <div className="mx-container">
        <div className="academy-head">
          <div>
            <span className="mx-eyebrow"><GraduationCap size={14} aria-hidden="true" /> Trading Academy</span>
            <h2 id="academy-title" className="mx-section-title">Learn to trade, from first principles to your own plan</h2>
            <p className="mx-section-lead">
              {books.length} books, {totalChapters} chapters, about {totalHours} hours of reading. Each chapter ends with a practice
              task for the demo account, so you build real skill as you read. Read online or download any book as a PDF.
            </p>
          </div>
          <div className="academy-head-side">
            {access.active ? (
              <>
                <span className="academy-progress-label">Your progress</span>
                <strong>{readChapters} / {totalChapters}</strong>
                <span className="academy-progress-label">chapters read</span>
                <Link to="/dashboard/learn" className="mx-btn mx-btn-primary">
                  Open the Academy <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </>
            ) : (
              <>
                <span className="academy-progress-label">Full access from</span>
                <strong>$100</strong>
                <span className="academy-progress-label">a month · first chapter free</span>
                <Link to="/dashboard/learn/plans" className="mx-btn mx-btn-primary">
                  See plans <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <Link to="/dashboard/learn/markets/what-a-market-is" className="academy-free-link">Read the free chapter</Link>
              </>
            )}
          </div>
        </div>

        <ol className="academy-books">
          {books.map((book) => {
            const p = bookProgress(progress, book);
            return (
              <li key={book.id} className="academy-book">
                <Link to={`/dashboard/learn/${book.id}`} className="academy-book-main">
                  <span className="academy-book-num">{String(book.number).padStart(2, "0")}</span>
                  <span className="academy-book-text">
                    <span className="academy-book-title">{book.title}</span>
                    <span className="academy-book-sub">{book.subtitle}</span>
                  </span>
                  <span className={`academy-book-level ${book.level.toLowerCase()}`}>{book.level}</span>
                </Link>
                <div className="academy-book-foot">
                  <span className="academy-book-meta">
                    {!access.active ? (
                      <><Lock size={12} aria-hidden="true" /> {book.chapters.length} chapters</>
                    ) : p.read === p.total ? (
                      "Completed"
                    ) : p.read ? (
                      `${p.read}/${p.total} read`
                    ) : (
                      `${book.chapters.length} chapters`
                    )}
                  </span>
                  <div className="academy-book-bar" aria-hidden="true"><span style={{ width: `${p.percent}%` }} /></div>
                  <PdfButton book={book} access={access} className="academy-book-pdf" compact />
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
