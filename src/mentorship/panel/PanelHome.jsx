// src/mentorship/panel/PanelHome.jsx
// The mentorship panel's home: the next class with a countdown, what needs the member's
// attention, their week's classes, unread messages and each program's status.
import React, { useEffect, useMemo, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { ArrowRight, CalendarClock, CalendarDays, Crown, GraduationCap, MessageSquare, Presentation, UserRound, UsersRound } from "lucide-react";
import api from "../../utils/axiosInstance";
import { useUser } from "../../contexts/UserContext";
import { SessionKind } from "../shared";
import { upcomingSessions } from "../format";
import { GENERAL_LABELS, HPDM_LABELS, PANEL, badge } from "../summary";
import ModeratorNotice from "../ModeratorNotice";

const GENERAL_NEXT = {
  requested: "Your mentor is looking at your request.",
  planning: "Your mentor is building your weekly study plan.",
  proposed: "Your study plan is ready. Agree it, or ask for changes.",
  "awaiting-payment": "Your plan is agreed. Pay for it to start your classes.",
  active: "Your classes are running.",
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
  active: "Your program is running.",
  lapsed: "This month has ended. Pay the next month to continue.",
  refund: "Your assessment fee refund is on its way. Open it to check the details.",
};

// Statuses where the member has to do something.
const STUDENT_TODO = { enrolment: ["proposed", "awaiting-payment"], hpdm: ["requested", "offered", "proposed", "signing", "awaiting-payment"] };

function nextText(entry, map, hpdm) {
  if (hpdm && entry.refundDue && !map[entry.status]) return map.refund;
  if (entry.status === "active" && !entry.active) return map.lapsed;
  return map[entry.status] || "";
}

const isTodo = (entry, kind) => entry && (STUDENT_TODO[kind].includes(entry.status) || (entry.status === "active" && !entry.active));

/** Classes from every paid, running program, soonest first. */
function useSchedule(summary) {
  const [state, setState] = useState({ loading: true, sessions: [], students: 0, waiting: 0, endsAt: null });
  useEffect(() => {
    let live = true;
    (async () => {
      const get = (url) => api.get(url).then((r) => r.data).catch(() => null);
      const sessions = [];
      let students = 0;
      let waiting = 0;
      let endsAt = null;
      const add = (p, who) => {
        if (!(p?.status === "active" && p.active && p.plan?.sessions?.length)) return;
        for (const s of upcomingSessions(p.plan.sessions, p.availability?.timezone || "UTC", { days: 14 })) sessions.push({ ...s, who, hpdm: p.kind === "hpdm", link: p.link });
      };
      if (summary.isMentor) {
        const [t, h] = await Promise.all([get("/api/mentorship/teaching"), get("/api/mentorship/teaching/hpdm")]);
        for (const e of t?.enrolments || []) {
          add({ ...e, link: `${PANEL.teaching}/${e.id}` }, e.student?.name);
          if (e.status === "active" && e.active) students++;
          if (["requested", "planning"].includes(e.status)) waiting++;
        }
        for (const p of h?.programs || []) {
          add({ ...p, kind: "hpdm", link: `${PANEL.teaching}/hpdm/${p.id}` }, p.student?.name);
          if (p.status === "active" && p.active) students++;
          if (p.status === "planning") waiting++;
        }
      } else {
        const [g, h] = await Promise.all([summary.general ? get("/api/mentorship/student") : null, summary.hpdm ? get("/api/mentorship/hpdm") : null]);
        const e = g?.enrolment;
        const p = h?.program;
        add({ ...e, link: PANEL.general }, e?.mentor?.name);
        add({ ...p, kind: "hpdm", link: PANEL.hpdm }, p?.offer?.mentor?.name);
        endsAt = [e, p].filter((x) => x?.status === "active" && x.active && x.endsAt).map((x) => new Date(x.endsAt)).sort((a, b) => a - b)[0] || null;
      }
      sessions.sort((a, b) => a.at - b.at);
      if (live) setState({ loading: false, sessions, students, waiting, endsAt });
    })();
    return () => {
      live = false;
    };
  }, [summary.isMentor, summary.general, summary.hpdm]);
  return state;
}

function useNow(ms = 30000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

function countdown(at, now) {
  const mins = Math.round((at - now) / 60000);
  if (mins <= 0) return "Now";
  if (mins < 60) return `in ${mins} min`;
  const h = Math.floor(mins / 60);
  if (h < 24) return `in ${h} h ${mins % 60 ? `${mins % 60} min` : ""}`.trim();
  const d = Math.round(h / 24);
  return `in ${d} day${d === 1 ? "" : "s"}`;
}

const dayLabel = (at, now, short = false) => {
  const tomorrow = new Date(now.getTime() + 86400000);
  if (at.toDateString() === now.toDateString()) return "Today";
  if (at.toDateString() === tomorrow.toDateString()) return "Tomorrow";
  return at.toLocaleDateString([], { weekday: short ? "short" : "long", day: "numeric", month: "short" });
};
const clock = (d) => d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

function NextClass({ loading, session, isMentor, now }) {
  if (loading) return <div className="mph-next skeleton" aria-busy="true" />;
  if (!session) {
    return (
      <div className="mph-next empty">
        <span className="mph-next-label"><CalendarClock size={15} aria-hidden="true" /> Next class</span>
        <strong>No classes scheduled</strong>
        <p>{isMentor ? "Classes appear here once a student's plan is agreed and paid." : "Your classes appear here once your plan is agreed and paid."}</p>
      </div>
    );
  }
  const live = session.at <= now && session.endsAt > now;
  return (
    <Link to={session.link} className={`mph-next ${session.hpdm ? "premium" : ""} ${live ? "live" : ""}`}>
      <span className="mph-next-label"><CalendarClock size={15} aria-hidden="true" /> {live ? "Happening now" : "Next class"}</span>
      <span className="mph-countdown">{live ? "Now" : countdown(session.at, now)}</span>
      <strong>{session.topic || (session.kind === "live" ? "Live session" : "Trade class")}</strong>
      <span className="mph-next-meta">
        {dayLabel(session.at, now)}, {clock(session.at)}–{clock(session.endsAt)} · {isMentor ? "with" : "with your mentor"} {session.who || ""}
      </span>
      <SessionKind kind={session.kind} />
    </Link>
  );
}

function Stat({ to, icon, label, value, hint, tone }) {
  const body = (
    <>
      <span className={`mph-stat-icon ${tone || ""}`}>{React.createElement(icon, { size: 18, "aria-hidden": true })}</span>
      <span className="mph-stat-text">
        <span>{label}</span>
        <strong>{value}</strong>
        {hint && <small>{hint}</small>}
      </span>
    </>
  );
  return to ? <Link to={to} className="mph-stat">{body}</Link> : <div className="mph-stat">{body}</div>;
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
  const { summary: s } = useOutletContext();
  const { user } = useUser();
  const now = useNow();
  const schedule = useSchedule(s);
  const name = user?.firstName || user?.username || "";
  const hour = now.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  const week = useMemo(() => schedule.sessions.filter((x) => x.endsAt > now && x.at - now < 7 * 86400000), [schedule.sessions, now]);
  const next = week[0] || schedule.sessions.find((x) => x.endsAt > now);
  const daysLeft = schedule.endsAt ? Math.max(0, Math.ceil((schedule.endsAt - now) / 86400000)) : null;

  const todo = [
    s.unread > 0 && { to: PANEL.messages, icon: MessageSquare, text: `You have ${s.unread} unread message${s.unread === 1 ? "" : "s"}.` },
    !s.isMentor && isTodo(s.general, "enrolment") && { to: PANEL.general, icon: GraduationCap, text: nextText(s.general, GENERAL_NEXT, false) },
    !s.isMentor && (isTodo(s.hpdm, "hpdm") || s.hpdm?.refundDue) && { to: PANEL.hpdm, icon: Crown, text: nextText(s.hpdm, HPDM_NEXT, true), premium: true },
    s.isMentor && schedule.waiting > 0 && { to: PANEL.teaching, icon: UsersRound, text: `${schedule.waiting} student${schedule.waiting === 1 ? " is" : "s are"} waiting for you to accept them or build their plan.` },
  ].filter(Boolean);

  return (
    <div className="mt-page mph">
      <section className="mph-top">
        <div className="mph-hello">
          <span className="mx-eyebrow">{now.toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" })}</span>
          <h2>{greeting}{name ? `, ${name}` : ""}</h2>
          <p>
            {s.isMentor
              ? "Your students, their plans and your classes, all in one place."
              : "Your plan, your classes, your mentor and your payments, all in one place."}
          </p>
          <div className="mph-stats">
            <Stat to={PANEL.messages} icon={MessageSquare} label="Unread messages" value={s.unread || 0} tone={s.unread ? "act" : ""} />
            <Stat icon={CalendarDays} label="Classes this week" value={schedule.loading ? "…" : week.length} />
            {s.isMentor ? (
              <Stat to={PANEL.teaching} icon={UsersRound} label="Active students" value={schedule.loading ? "…" : schedule.students} />
            ) : (
              <Stat icon={CalendarClock} label="Paid time left" value={daysLeft == null ? "–" : `${daysLeft} day${daysLeft === 1 ? "" : "s"}`} hint={schedule.endsAt ? `Until ${schedule.endsAt.toLocaleDateString([], { day: "numeric", month: "short" })}` : "Starts once you pay"} />
            )}
          </div>
        </div>
        <NextClass loading={schedule.loading} session={next} isMentor={s.isMentor} now={now} />
      </section>

      <div className="mph-grid">
        <div className="mph-main">
          {todo.length > 0 && (
            <section className="mph-panel" aria-label="Needs your attention">
              <h3>Needs your attention</h3>
              <ul className="mph-todo">
                {todo.map((t) => (
                  <li key={t.to + t.text}>
                    <Link to={t.to} className={t.premium ? "premium" : ""}>
                      <span className="mph-todo-icon">{React.createElement(t.icon, { size: 16, "aria-hidden": true })}</span>
                      <span>{t.text}</span>
                      <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="mph-panel" aria-label="This week">
            <div className="mph-panel-head">
              <h3>This week</h3>
              {week.length > 0 && <span className="mt-muted">Times are in your time zone</span>}
            </div>
            {schedule.loading ? (
              <p className="mt-muted">Loading your classes…</p>
            ) : week.length ? (
              <ol className="mph-week">
                {week.slice(0, 6).map((x) => (
                  <li key={`${x.link}-${x.at.getTime()}`}>
                    <Link to={x.link}>
                      <span className="mph-when">
                        <strong>{dayLabel(x.at, now, true)}</strong>
                        <span>{clock(x.at)}–{clock(x.endsAt)}</span>
                      </span>
                      <span className="mph-what">
                        <strong>{x.topic || (x.kind === "live" ? "Live session" : "Trade class")}</strong>
                        <span>{s.isMentor ? x.who : `With ${x.who || "your mentor"}`}{x.hpdm ? " · HPDM" : ""}</span>
                      </span>
                      <SessionKind kind={x.kind} />
                    </Link>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-muted">No classes in the next 7 days.</p>
            )}
          </section>
        </div>

        <aside className="mph-side">
          <section aria-label={s.isMentor ? "Teaching" : "Your programs"}>
            <h3 className="mp-section-title">{s.isMentor ? "Teaching" : "Your programs"}</h3>
            <div className="mph-cards">
              {s.general && (
                <ProgramCard to={PANEL.general} icon={GraduationCap} eyebrow="General mentorship" title="Your mentorship" entry={badge(s.general, GENERAL_LABELS, false)} text={nextText(s.general, GENERAL_NEXT, false)} />
              )}
              {s.hpdm && (
                <ProgramCard to={PANEL.hpdm} icon={Crown} eyebrow="High Profile Dedicated Mentorship" title="Your HPDM program" entry={badge(s.hpdm, HPDM_LABELS, true)} text={nextText(s.hpdm, HPDM_NEXT, true)} premium />
              )}
              {s.isMentor && (
                <>
                  <ProgramCard to={PANEL.teaching} icon={Presentation} eyebrow="Teaching" title="Your students" text="Requests, study plans, schedules and course outlines." />
                  <ProgramCard to={PANEL.profile} icon={UserRound} eyebrow="Mentor profile" title="How students see you" text="Your profile, your trading record and its label, and the mentor rules." />
                </>
              )}
              {!s.isMentor && !s.general && (
                <ProgramCard to="/dashboard/mentorship/student" icon={GraduationCap} eyebrow="General mentorship" title="Study one-to-one with a mentor" text="Choose a mentor and a plan from 1 month to 1 year." cta="Learn more" />
              )}
              {!s.isMentor && !s.hpdm && (
                <ProgramCard to="/dashboard/mentorship/hpdm" icon={Crown} eyebrow="High Profile Dedicated Mentorship" title="A program planned around you" text="The owners choose your strategy, your mentor and how long your program runs." premium cta="Learn more" />
              )}
            </div>
          </section>
          <ModeratorNotice compact />
        </aside>
      </div>
    </div>
  );
}
