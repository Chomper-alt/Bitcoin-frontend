// src/mentorship/panel/PanelHome.jsx
// The mentorship panel's home: where the member stands in each program, and what to do next.
import React from "react";
import { Link, useOutletContext } from "react-router-dom";
import { ArrowRight, Crown, GraduationCap, Presentation, UserRound } from "lucide-react";
import { useUser } from "../../contexts/UserContext";
import { GENERAL_LABELS, HPDM_LABELS, PANEL, badge } from "../summary";

const GENERAL_NEXT = {
  requested: "Your mentor is looking at your request.",
  planning: "Your mentor is building your weekly study plan.",
  proposed: "Your study plan is ready. Agree it, or ask for changes.",
  "awaiting-payment": "Your plan is agreed. Pay for it to start your classes.",
  active: "Your classes are running. See what's coming up this week.",
  lapsed: "Your paid time has ended. Renew to keep studying with your mentor.",
};

const HPDM_NEXT = {
  requested: "Pay the assessment fee to send your request to the owners.",
  review: "The owners and their experts are reviewing your request.",
  offered: "Your offer is ready. Read it, then accept or turn it down.",
  planning: "Your mentor is building your weekly plan.",
  proposed: "Your weekly plan is ready. Agree it, or ask for changes.",
  signing: "Sign the teach-only agreement to continue.",
  "awaiting-payment": "Pay this month's invoice to start your classes.",
  active: "Your program is running. See what's coming up this week.",
  lapsed: "This month has ended. Pay the next month to continue.",
  refund: "Your assessment fee refund is on its way. Open it to check the details.",
};

function nextText(entry, map, hpdm) {
  if (hpdm && entry.refundDue && !map[entry.status]) return map.refund;
  if (entry.status === "active" && !entry.active) return map.lapsed;
  return map[entry.status] || "";
}

function ProgramCard({ to, icon, eyebrow, title, entry, text, premium, cta = "Open" }) {
  return (
    <Link to={to} className={`mp-card ${premium ? "premium" : ""}`}>
      <span className="mp-card-icon">{React.createElement(icon, { size: 22, "aria-hidden": true })}</span>
      <span className="mp-card-body">
        <span className="mp-card-eyebrow">{eyebrow}</span>
        <strong>{title}</strong>
        {entry && <span className={`mp-badge ${entry.tone}`}>{entry.text}</span>}
        <span className="mp-card-text">{text}</span>
      </span>
      <span className="mp-card-go">
        {cta} <ArrowRight size={16} aria-hidden="true" />
      </span>
    </Link>
  );
}

export default function PanelHome() {
  const { summary } = useOutletContext();
  const { user } = useUser();
  const name = user?.firstName || user?.username || "";
  const s = summary;

  return (
    <div className="mt-page mtl-page">
      <header className="mtp-hero">
        <span className="mx-eyebrow">Mentorship panel</span>
        <h2>{name ? `Welcome back, ${name}` : "Welcome back"}</h2>
        <p>
          {s.isMentor
            ? "Your students, their study plans and your mentor profile, all in one place."
            : "Everything for your mentorship in one place: your plan, your schedule, your mentor and your payments."}
        </p>
      </header>

      <section aria-label={s.isMentor ? "Teaching" : "Your programs"}>
        <h3 className="mp-section-title">{s.isMentor ? "Teaching" : "Your programs"}</h3>
        <div className="mp-cards">
          {s.general && (
            <ProgramCard
              to={PANEL.general}
              icon={GraduationCap}
              eyebrow="General mentorship"
              title="Your mentorship"
              entry={badge(s.general, GENERAL_LABELS, false)}
              text={nextText(s.general, GENERAL_NEXT, false)}
            />
          )}
          {s.hpdm && (
            <ProgramCard
              to={PANEL.hpdm}
              icon={Crown}
              eyebrow="High Profile Dedicated Mentorship"
              title="Your HPDM program"
              entry={badge(s.hpdm, HPDM_LABELS, true)}
              text={nextText(s.hpdm, HPDM_NEXT, true)}
              premium
            />
          )}
          {s.isMentor && (
            <>
              <ProgramCard
                to={PANEL.teaching}
                icon={Presentation}
                eyebrow="Teaching"
                title="Your students"
                text="Requests to answer, study plans to build, and every student's schedule and course outline."
              />
              <ProgramCard
                to={PANEL.profile}
                icon={UserRound}
                eyebrow="Mentor profile"
                title="How students see you"
                text="Your profile, your trading record and its label, and the mentor rules."
              />
            </>
          )}
        </div>
      </section>

      {!s.isMentor && (!s.general || !s.hpdm) && (
        <section aria-label="More programs">
          <h3 className="mp-section-title">More programs</h3>
          <div className="mp-cards">
            {!s.general && (
              <ProgramCard
                to="/dashboard/mentorship/student"
                icon={GraduationCap}
                eyebrow="General mentorship"
                title="Study one-to-one with a mentor"
                text="Choose a mentor and a plan from 1 month to 1 year."
                cta="Learn more"
              />
            )}
            {!s.hpdm && (
              <ProgramCard
                to="/dashboard/mentorship/hpdm"
                icon={Crown}
                eyebrow="High Profile Dedicated Mentorship"
                title="A program planned around you"
                text="The owners choose your strategy, your mentor and how long your program runs."
                premium
                cta="Learn more"
              />
            )}
          </div>
        </section>
      )}
    </div>
  );
}
