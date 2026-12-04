// src/pages/Legal.jsx
// Terms, Privacy, Cookie and Risk pages: one layout, with a switcher between the four
// documents, a short summary and a contents list. The text lives in src/legal/legalDocs.js.
import React, { useEffect } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { Mail } from "lucide-react";
import { LEGAL_DOCS, SUPPORT_EMAIL, UPDATED } from "../legal/legalDocs";
import "../styles/Legal.css";

function Body({ items }) {
  return items.map((item, i) =>
    typeof item === "string" ? (
      <p key={i}>{item}</p>
    ) : (
      <ul key={i}>
        {item.list.map((li) => <li key={li}>{li}</li>)}
      </ul>
    ),
  );
}

export default function Legal({ doc: id }) {
  const doc = LEGAL_DOCS.find((d) => d.id === id) || LEGAL_DOCS[0];
  const { hash } = useLocation();

  useEffect(() => {
    const before = document.title;
    document.title = `${doc.title} | MetaTrader X`;
    return () => { document.title = before; };
  }, [doc]);

  useEffect(() => {
    if (!hash) window.scrollTo(0, 0);
    // On phones the switcher scrolls sideways: bring the current document's tab into view.
    const tab = document.querySelector(".legal-switch a.active");
    const bar = tab?.parentElement;
    if (bar && bar.scrollWidth > bar.clientWidth) bar.scrollLeft = tab.offsetLeft - (bar.clientWidth - tab.offsetWidth) / 2;
  }, [doc, hash]);

  return (
    <div className="legal-page">
      <div className="legal-shell">
        <nav className="legal-switch" aria-label="Legal documents">
          {LEGAL_DOCS.map((d) => (
            <NavLink key={d.id} to={d.path} className={({ isActive }) => (isActive ? "active" : "")}>
              {d.label}
            </NavLink>
          ))}
        </nav>

        <article className="legal-card">
          <header className="legal-header">
            <h1>{doc.title}</h1>
            <p className="legal-updated">Last updated {UPDATED}</p>
          </header>

          <section className="legal-summary" aria-label="In short">
            <h2>In short</h2>
            <ul>
              {doc.summary.map((s) => <li key={s}>{s}</li>)}
            </ul>
          </section>

          <nav className="legal-toc" aria-label="Contents">
            <h2>Contents</h2>
            <ol>
              {doc.sections.map((s) => (
                <li key={s.id}><a href={`#${s.id}`}>{s.title}</a></li>
              ))}
              <li><a href="#contact">Contact us</a></li>
            </ol>
          </nav>

          {doc.sections.map((s, i) => (
            <section key={s.id} id={s.id} className="legal-section">
              <h2><span className="legal-num">{i + 1}.</span> {s.title}</h2>
              <Body items={s.body} />
            </section>
          ))}

          <section id="contact" className="legal-section legal-contact">
            <h2><span className="legal-num">{doc.sections.length + 1}.</span> Contact us</h2>
            <p>
              Questions about anything on this page? Email us, or use
              {" "}<Link to="/support#contact">Contact support</Link>. We reply by email.
            </p>
            <a className="legal-mail" href={`mailto:${SUPPORT_EMAIL}`}>
              <Mail size={18} aria-hidden="true" /> {SUPPORT_EMAIL}
            </a>
          </section>

          <footer className="legal-footer">
            <small>© {new Date().getFullYear()} MetaTrader X. All rights reserved.</small>
          </footer>
        </article>
      </div>
    </div>
  );
}
