// src/pages/AboutUs.jsx
// About MetaTrader X: a trading education platform (Academy library, practice trading,
// mentorship). No investment, return or copy-trading claims: the site doesn't offer them.
// Facts here (tracks, free books, practice sizes, plan lengths, mentor requirements) must match
// the backend config; the timeline dates were confirmed by the owners.
import React from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Check,
  Eye,
  GraduationCap,
  LineChart,
  Lock,
  Scale,
  ShieldCheck,
  Target,
  X,
} from "lucide-react";
import "../styles/AboutUs.css";

const FACTS = [
  { value: "10", label: "Academy tracks, from first chart to professional practice" },
  { value: "10", label: "Foundations books free with every account" },
  { value: "$500K", label: "Largest practice balance, on live market prices" },
  { value: "1:1", label: "Mentorship with traders the owners hired and checked" },
];

const PATH = [
  {
    step: "01",
    icon: BookOpen,
    title: "Learn the groundwork",
    text: "Work through the Academy library in order: markets, chart reading, technical analysis, strategy, risk and psychology. Books open five at a time, so you build each idea on the last.",
    link: { to: "/dashboard/learn", label: "Explore the Academy" },
  },
  {
    step: "02",
    icon: LineChart,
    title: "Practise without the risk",
    text: "Put every lesson to work on live market prices with a practice balance. Make your mistakes here, keep a record, and learn what your process really does before any money is at stake.",
    link: { to: "/dashboard/trade/demo", label: "Start practice trading" },
  },
  {
    step: "03",
    icon: GraduationCap,
    title: "Study with a mentor",
    text: "Once you've finished Tracks 1–4 and closed 100 practice trades, choose a mentor by their trading style and record, agree a weekly plan, and learn their process on real charts.",
    link: { to: "/dashboard/mentorship", label: "Meet the mentors" },
  },
];

const PRINCIPLES = [
  {
    icon: Scale,
    title: "Education, not investment",
    text: "We sell learning: Academy plans and mentorship. We don't take deposits, manage money or promise returns, and we never will.",
  },
  {
    icon: BadgeCheck,
    title: "Honest records",
    text: "Every mentor's label says exactly who checked their trading record: the site, from a read-only exchange account; the owners; or nobody yet.",
  },
  {
    icon: Target,
    title: "Discipline over hype",
    text: "We teach risk management and process before profit. No signals, no shortcuts, no screenshots of overnight wins.",
  },
  {
    icon: Lock,
    title: "Everything stays on the site",
    text: "Classes, live sessions, messages and payments all happen on MetaTrader X, where they're protected and on record.",
  },
];

const NEVER = [
  "Ask you to deposit money or send crypto to a person",
  "Manage your money or trade on your behalf",
  "Promise profits, returns or \"guaranteed\" signals",
  "Move you to WhatsApp, Telegram or any outside chat",
  "Ask for your password, private key or seed words",
];

// Dates confirmed by the owners; copy-trading and AI entries removed.
const TIMELINE = [
  {
    year: "2009",
    title: "The beginning",
    text: "MetaTrader X was founded with a vision to make trading accessible to everyone, starting as a small team of traders.",
  },
  {
    year: "2017",
    title: "A global community",
    text: "The platform grew to thousands of users around the world, across multiple markets.",
  },
  {
    year: "2025",
    title: "Built on trust",
    text: "MetaTrader X kept evolving, with transparency and accessibility at the centre of every decision.",
  },
  {
    year: "2026",
    title: "Education first",
    text: "The Academy library, practice trading and the mentorship program bring everything together around one idea: learn properly before you risk money.",
  },
];

export default function AboutUs() {
  return (
    <div className="about">
      {/* ---------- Hero ---------- */}
      <section className="about-hero">
        <div className="mx-container about-hero-inner">
          <span className="mx-eyebrow">About MetaTrader X</span>
          <h1>We teach people to trade crypto with skill and discipline.</h1>
          <p className="about-hero-lead">
            MetaTrader X is a trading education platform. You learn from a structured library, practise on live prices
            without risking money, and study one-to-one with experienced mentors. Everything we offer is built to make you
            a better trader, not to sell you a shortcut.
          </p>
          <div className="about-actions">
            <Link to="/dashboard/learn" className="mx-btn mx-btn-primary">
              Explore the Academy <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <Link to="/dashboard/mentorship" className="mx-btn mx-btn-secondary">Meet the mentors</Link>
          </div>
        </div>
      </section>

      {/* ---------- Facts ---------- */}
      <section className="about-facts" aria-label="MetaTrader X at a glance">
        <dl className="mx-container about-facts-grid">
          {FACTS.map((f) => (
            <div key={f.label} className="about-fact">
              <dt>{f.label}</dt>
              <dd>{f.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ---------- Mission and vision ---------- */}
      <section className="about-section">
        <div className="mx-container about-mv">
          <article className="about-mv-card">
            <Target size={22} aria-hidden="true" />
            <h2>Our mission</h2>
            <p>
              To give every learner a clear path from their first chart to a disciplined trading process, through
              structured reading, risk-free practice and honest one-to-one teaching.
            </p>
          </article>
          <article className="about-mv-card">
            <Eye size={22} aria-hidden="true" />
            <h2>Our vision</h2>
            <p>
              To be where people learn to trade before they risk their money, and the most trusted name in trading
              education.
            </p>
          </article>
        </div>
      </section>

      {/* ---------- The learning path ---------- */}
      <section className="about-section about-path-section" aria-labelledby="about-path-title">
        <div className="mx-container">
          <div className="about-head">
            <span className="mx-eyebrow">How it works</span>
            <h2 id="about-path-title" className="mx-section-title">From novice to professional, one step at a time</h2>
            <p className="mx-section-lead">
              Three parts, in the order that works: understand the market, test yourself safely, then sharpen your process
              with someone who has done it.
            </p>
          </div>
          <ol className="about-path">
            {PATH.map((p) => (
              <li key={p.step} className="about-path-step">
                <div className="about-path-top">
                  <span className="about-path-icon">{React.createElement(p.icon, { size: 20, "aria-hidden": true })}</span>
                  <span className="about-path-num" aria-hidden="true">{p.step}</span>
                </div>
                <h3>{p.title}</h3>
                <p>{p.text}</p>
                <Link to={p.link.to} className="about-link">
                  {p.link.label} <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- Principles ---------- */}
      <section className="about-section" aria-labelledby="about-principles-title">
        <div className="mx-container">
          <div className="about-head">
            <span className="mx-eyebrow">What we stand for</span>
            <h2 id="about-principles-title" className="mx-section-title">Principles we don't bend</h2>
          </div>
          <div className="about-principles">
            {PRINCIPLES.map((p) => (
              <article key={p.title} className="about-principle">
                {React.createElement(p.icon, { size: 20, "aria-hidden": true })}
                <h3>{p.title}</h3>
                <p>{p.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- What we never do ---------- */}
      <section className="about-section" aria-labelledby="about-never-title">
        <div className="mx-container about-never">
          <div>
            <ShieldCheck size={28} aria-hidden="true" className="about-never-icon" />
            <h2 id="about-never-title" className="mx-section-title">What MetaTrader X will never do</h2>
            <p className="mx-section-lead">
              Scammers borrow trusted names. If anyone claiming to be us does one of these things, it isn't us. Don't pay,
              and tell our support team.
            </p>
            <Link to="/support#contact" className="about-link">
              Report something suspicious <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </div>
          <ul className="about-never-list">
            {NEVER.map((n) => (
              <li key={n}>
                <X size={16} aria-hidden="true" />
                <span>{n}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---------- Journey ---------- */}
      <section className="about-section" aria-labelledby="about-journey-title">
        <div className="mx-container">
          <div className="about-head">
            <span className="mx-eyebrow">Our journey</span>
            <h2 id="about-journey-title" className="mx-section-title">How we got here</h2>
          </div>
          <ol className="about-timeline">
            {TIMELINE.map((t) => (
              <li key={t.year} className="about-timeline-item">
                <span className="about-timeline-year">{t.year}</span>
                <div>
                  <h3>{t.title}</h3>
                  <p>{t.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- Closing ---------- */}
      <section className="about-cta">
        <div className="mx-container about-cta-inner">
          <h2>Ready to begin your trading journey, from novice to professional?</h2>
          <p>Start with the free Foundations books today. No card, no deposit, nothing to risk.</p>
          <ul className="about-cta-points" aria-label="What you get">
            <li><Check size={16} aria-hidden="true" /> All of Track 1 free</li>
            <li><Check size={16} aria-hidden="true" /> Practice trading on live prices</li>
            <li><Check size={16} aria-hidden="true" /> Mentors when you're ready</li>
          </ul>
          <div className="about-actions">
            <Link to="/dashboard/learn" className="mx-btn mx-btn-primary">Join the Academy</Link>
            <Link to="/dashboard/mentorship" className="mx-btn mx-btn-secondary">Join mentorship</Link>
            <Link to="/dashboard/trade/demo" className="mx-btn mx-btn-secondary">Start practice trading</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
