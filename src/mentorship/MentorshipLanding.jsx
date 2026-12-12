// src/mentorship/MentorshipLanding.jsx
// The front of the Mentorship page: the two programs (General mentorship and HPDM), how each
// works, how members are protected, and the invitation to mentor. Every statement here must
// stay true to the backend (config/mentorshipConfig.js, config/hpdmConfig.js, services/mentorship.js).
import React, { useState } from "react";
import { Link } from "react-router-dom";
import ModeratorNotice from "./ModeratorNotice";
import { ArrowRight, BadgeCheck, CalendarDays, Check, Crown, FileSignature, GraduationCap, Lock, ShieldCheck, UserCheck, UsersRound } from "lucide-react";
import { StandardsList } from "./shared";

const GENERAL_PLANS = [
  ["1 month", "$300"],
  ["3 months", "$750"],
  ["6 months", "$1,200"],
  ["1 year", "$2,000"],
];

export function MentorshipHero({ canJoin }) {
  return (
    <section className="mtl-hero" aria-labelledby="mtl-hero-title">
      <span className="mx-eyebrow">MetaTrader X Mentorship</span>
      <h2 id="mtl-hero-title">Learn to trade one-to-one, from a mentor the owners hired.</h2>
      <p className="mtl-lead">
        Every mentor is hired and identity-checked by the owners, and each one's label shows who checked their trading
        record. You learn their process on a weekly plan built around your time.
      </p>
      {canJoin && (
        <div className="mtl-hero-actions">
          <a href="#mtl-programs" className="mx-btn mx-btn-primary">
            Compare programs <ArrowRight size={16} aria-hidden="true" />
          </a>
          <a href="#mtl-mentors" className="mx-btn mx-btn-secondary">Meet the mentors</a>
        </div>
      )}
      <ul className="mtl-facts">
        <li><UserCheck size={16} aria-hidden="true" /> Mentors hired and identity-checked by the owners</li>
        <li><BadgeCheck size={16} aria-hidden="true" /> Every record label says who checked it</li>
        <li><Lock size={16} aria-hidden="true" /> Paid only through this site, in Bitcoin</li>
        <li><ShieldCheck size={16} aria-hidden="true" /> Education only: no deposits, signals or trading for you</li>
      </ul>
    </section>
  );
}

function Feature({ children }) {
  return (
    <li>
      <Check size={16} aria-hidden="true" />
      <span>{children}</span>
    </li>
  );
}

export function ProgramTiers() {
  return (
    <section id="mtl-programs" className="mtl-section" aria-labelledby="mtl-programs-title">
      <div className="mtl-section-head">
        <span className="mx-eyebrow">Programs</span>
        <h3 id="mtl-programs-title">Two ways to study with a mentor</h3>
      </div>
      <div className="mtl-tiers">
        <article className="mtl-tier" aria-labelledby="mtl-general-title">
          <header>
            <span className="mtl-tier-icon"><UsersRound size={20} aria-hidden="true" /></span>
            <h4 id="mtl-general-title">General mentorship</h4>
            <p className="mtl-tier-for">For members who have the basics and want a mentor to check their process.</p>
          </header>
          <div className="mtl-price">
            <strong>$300</strong> <span className="mtl-price-per">for 1 month, less per month on longer plans</span>
          </div>
          <ul className="mtl-plan-list" aria-label="Plan lengths">
            {GENERAL_PLANS.map(([label, price]) => (
              <li key={label}><span>{label}</span><b>{price}</b></li>
            ))}
          </ul>
          <ul className="mtl-features">
            <Feature>Choose your own mentor by trading style and record</Feature>
            <Feature>A weekly plan of trade classes and live sessions, built around the times you're free</Feature>
            <Feature>A course outline linked to Academy books</Feature>
            <Feature>Agree the plan before you pay anything</Feature>
          </ul>
          <p className="mtl-requires">
            <strong>To join:</strong> finish the Academy books in Tracks 1–4 and close 100 practice trades.
          </p>
          <Link to="/dashboard/mentorship/student" className="mx-btn mx-btn-secondary mtl-tier-cta">
            Start general mentorship <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </article>

        <article className="mtl-tier mtl-tier-premium" aria-labelledby="mtl-hpdm-title">
          <span className="mtl-ribbon">Dedicated</span>
          <header>
            <span className="mtl-tier-icon"><Crown size={20} aria-hidden="true" /></span>
            <h4 id="mtl-hpdm-title">High Profile Dedicated Mentorship</h4>
            <p className="mtl-tier-for">For dedicated students who want a program planned around their goals.</p>
          </header>
          <div className="mtl-price">
            <span className="mtl-price-from">From</span> <strong>$5,000</strong> <span className="mtl-price-per">a month</span>
          </div>
          <p className="mtl-price-note">
            Starts with a $2,000 assessment fee, taken off your first month. Refunded in full if you're not offered a
            program, or you turn the offer down.
          </p>
          <ul className="mtl-features">
            <Feature>The owners review your request with their experts and mentors</Feature>
            <Feature>They choose the strategy you'll learn, your mentor and your program length</Feature>
            <Feature>A weekly plan agreed between you and your mentor</Feature>
            <Feature>A teach-only agreement signed by you and your mentor</Feature>
          </ul>
          <p className="mtl-requires">
            <strong>To join:</strong> no Academy or practice requirements. For adults aged 18 and over.
          </p>
          <Link to="/dashboard/mentorship/hpdm" className="mx-btn mx-btn-primary mtl-tier-cta">
            Request HPDM <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </article>
      </div>
    </section>
  );
}

const STEPS = {
  general: [
    [UsersRound, "Choose a mentor", "Compare mentors by trading style, markets and checked record, then add the times you're free each week."],
    [CalendarDays, "Get your weekly plan", "Your mentor builds trade classes and live sessions inside your times, with a course outline."],
    [Check, "Agree, then pay", "Ask for changes until the plan suits you. You pay in Bitcoin only once you've agreed it."],
    [GraduationCap, "Learn their process", "Follow your plan, read the linked books and bring your practice trades to each class."],
  ],
  hpdm: [
    [FileSignature, "Request and assessment", "Fill in the request form about your trading, time and goals, and pay the $2,000 assessment fee."],
    [UsersRound, "Owners' review", "The owners plan your program with their experts and mentors. You get an email when your offer is ready."],
    [CalendarDays, "Plan and sign", "Accept the offer, agree your weekly plan with your mentor, and both sign the teach-only agreement."],
    [GraduationCap, "Learn month by month", "Pay each month through this site, with the assessment fee taken off the first."],
  ],
};

export function HowItWorks() {
  const [which, setWhich] = useState("general");
  return (
    <section className="mtl-section" aria-labelledby="mtl-how-title">
      <div className="mtl-section-head mtl-section-head-row">
        <div>
          <span className="mx-eyebrow">How it works</span>
          <h3 id="mtl-how-title">From first step to first class</h3>
        </div>
        <div className="mtl-segment" role="tablist" aria-label="Program">
          {[["general", "General"], ["hpdm", "HPDM"]].map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={which === id} className={which === id ? "on" : ""} onClick={() => setWhich(id)}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <ol className="mtl-steps">
        {STEPS[which].map(([icon, title, text], i) => (
          <li key={title}>
            <span className="mtl-step-num" aria-hidden="true">{i + 1}</span>
            {React.createElement(icon, { size: 18, "aria-hidden": true, className: "mtl-step-icon" })}
            <strong>{title}</strong>
            <p>{text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Safeguards({ rules }) {
  const items = [
    [UserCheck, "Hired, not self-listed", "The owners hire every mentor themselves, online or in person, and check who they are before appointing them."],
    [BadgeCheck, "Records you can read", "Each mentor's label says whether their record was checked from a read-only exchange account, reviewed by the owners from statements, or not checked yet."],
    [Lock, "Pay only on this site", "Every plan is paid by a Bitcoin invoice shown here. Mentors must never ask you for money, crypto or account access."],
    [ShieldCheck, "Teaching only", "Mentors must not trade for you, copy trades, sell signals or offer investments, and classes stay on this site."],
  ];
  return (
    <section className="mtl-section" aria-labelledby="mtl-safe-title">
      <div className="mtl-section-head">
        <span className="mx-eyebrow">Your protection</span>
        <h3 id="mtl-safe-title">A learning program, not an investment program</h3>
      </div>
      <div className="mtl-safe">
        {items.map(([icon, title, text]) => (
          <div key={title} className="mtl-safe-item">
            {React.createElement(icon, { size: 20, "aria-hidden": true })}
            <strong>{title}</strong>
            <p>{text}</p>
          </div>
        ))}
      </div>
      {rules?.points?.length > 0 && (
        <details className="mtl-rules">
          <summary>Read the full program rules</summary>
          <ol className="mt-rules">
            {rules.points.map((p) => <li key={p}>{p}</li>)}
          </ol>
          <p className="mt-muted">If a mentor breaks any of these rules, report them to support straight away.</p>
        </details>
      )}
      <ModeratorNotice />
    </section>
  );
}

export function BecomeMentor({ standards }) {
  return (
    <section className="mtl-mentor-band" aria-labelledby="mtl-become-title">
      <div>
        <span className="mx-eyebrow">For experienced traders</span>
        <h3 id="mtl-become-title">Become a mentor</h3>
        <p>
          Apply like a job: tell the owners about your trading and teaching, then connect a read-only Binance or Bybit account
          so they can see your real results.
        </p>
        <Link to="/dashboard/mentorship/apply" className="mx-btn mx-btn-primary">
          Apply to mentor <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </div>
      <div className="mtl-standards">
        <strong>The standards</strong>
        <StandardsList standards={standards} />
      </div>
    </section>
  );
}
