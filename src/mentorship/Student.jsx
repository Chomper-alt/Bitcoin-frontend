// src/mentorship/Student.jsx
// The student's mentorship panel: requirements, choosing a mentor and the times you're free,
// agreeing the study plan your mentor builds around them, paying, and then the panel itself
// (overview, schedule, mentor, course outline, trade classes and live sessions).
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  CalendarDays,
  Check,
  CircleDashed,
  ClipboardList,
  Clock,
  GraduationCap,
  LayoutDashboard,
  Plus,
  Radio,
  Trash2,
  UserRound,
} from "lucide-react";
import api from "../utils/axiosInstance";
import AppLoader from "../components/AppLoader";
import { InvoiceView } from "../learn/AcademyPlans";
import { useCatalog } from "../learn/books";
import { MentorAvatar, MentorFilters, OutlineList, RecordLabel, SessionCalendar, ShowMoreMentors, StatTiles, TradingStyle, WeeklyPlan } from "./shared";
import useMentorFinder from "./useMentorFinder";
import { DAYS, MENTORSHIP_STATUS, errText, fmtDate, localTimeZone, pct, timeZones, toMinutes, upcomingSessions } from "./format";
import MentorshipNav from "./MentorshipNav";
import { PANEL, useInPanel } from "./summary";
import ModeratorNotice from "./ModeratorNotice";
import "./mentorship.css";
import "../learn/plans.css";
import { PlanPrice, ReferralNote } from "../learn/PlanPrice";
import { usd } from "../learn/price";

// Price per month, rounded to the dollar, for plans longer than a month.
const perMonth = (p) => Math.round((p.finalUsd ?? p.priceUsd) / Math.max(1, Math.round(p.days / 30.4)));

function useStudent() {
  const [state, setState] = useState({ loading: true, error: "", home: null, mentors: [] });
  const load = useCallback(async () => {
    try {
      const [home, mentors] = await Promise.all([api.get("/api/mentorship/student"), api.get("/api/mentorship/mentors")]);
      setState({ loading: false, error: "", home: home.data, mentors: mentors.data.mentors });
    } catch (err) {
      setState((s) => ({ ...s, loading: false, error: errText(err, "We couldn't load your mentorship. Please try again.") }));
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  return { ...state, reload: load };
}

function Back() {
  return <MentorshipNav />;
}

// ---------- Requirements ----------
function Requirement({ done, title, children }) {
  return (
    <li className={done ? "done" : ""}>
      {done ? <Check size={18} aria-hidden="true" /> : <CircleDashed size={18} aria-hidden="true" />}
      <div>
        <strong>{title}</strong>
        {children}
      </div>
    </li>
  );
}

function EligibilityCard({ eligibility }) {
  const { books, practice } = eligibility;
  return (
    <section className="mt-card" aria-labelledby="mt-elig-title">
      <div className="mt-card-head">
        <h3 id="mt-elig-title"><ClipboardList size={18} aria-hidden="true" /> Student requirements</h3>
        <span className={`mt-pill ${eligibility.eligible ? "good" : ""}`}>{eligibility.eligible ? "Ready" : "In progress"}</span>
      </div>
      <p>Mentors spend their time on students who have the basics. Before you join:</p>
      <ul className="mt-reqs">
        <Requirement done={books.done} title={`Read the Academy books in Tracks 1–${books.tracks}`}>
          <p className="mt-muted">
            {books.finished} of {books.required} books finished.
          </p>
          <div className="mtp-bar" role="progressbar" aria-label="Books finished" aria-valuemin={0} aria-valuemax={books.required} aria-valuenow={books.finished}>
            <span style={{ width: `${books.required ? Math.min(100, (books.finished / books.required) * 100) : 100}%` }} />
          </div>
          {books.next.length > 0 && (
            <p className="mt-muted">
              Next:{" "}
              {books.next.map((b, i) => (
                <React.Fragment key={b.id}>
                  {i > 0 && ", "}
                  <Link to={`/dashboard/learn/${b.id}`}>Book {b.number}: {b.title}</Link>
                </React.Fragment>
              ))}
            </p>
          )}
        </Requirement>
        <Requirement done={practice.done} title={`Close ${practice.required} practice trades`}>
          <p className="mt-muted">
            {practice.trades} of {practice.required} closed{practice.winRate != null ? ` · ${pct(practice.winRate, 0)} won` : ""}.{" "}
            <Link to="/dashboard/trade">Open practice trading</Link>
          </p>
          <div className="mtp-bar" role="progressbar" aria-label="Practice trades closed" aria-valuemin={0} aria-valuemax={practice.required} aria-valuenow={Math.min(practice.trades, practice.required)}>
            <span style={{ width: `${Math.min(100, (practice.trades / practice.required) * 100)}%` }} />
          </div>
        </Requirement>
      </ul>
      {eligibility.family && (
        <p className={eligibility.family.eligible ? "mt-note" : "mt-muted"}>
          {eligibility.family.eligible
            ? `Your family qualifies: ${eligibility.family.people.filter((p) => p.eligible).map((p) => p.username).join(", ")} ${eligibility.family.people.filter((p) => p.eligible).length === 1 ? "meets" : "meet"} the requirements. Any one person in a family is enough.`
            : "As a family, you qualify as soon as any one person in your family meets these requirements."}
        </p>
      )}
      {eligibility.adminBypass && (
        <p className="mt-note">You're an admin, so you can go ahead for testing without meeting the requirements.</p>
      )}
    </section>
  );
}

// ---------- Times you're free ----------
export function AvailabilityEditor({ value, onChange }) {
  const zones = useMemo(() => timeZones(), []);
  const setSlot = (i, patch) => onChange({ ...value, slots: value.slots.map((s, j) => (j === i ? { ...s, ...patch } : s)) });
  const remove = (i) => onChange({ ...value, slots: value.slots.filter((_, j) => j !== i) });
  const add = () => onChange({ ...value, slots: [...value.slots, { day: 1, from: "18:00", to: "20:00" }] });
  return (
    <fieldset className="mt-field mtp-step">
      <legend>When are you free each week?</legend>
      <p className="mt-hint">Add every time you could study. Your mentor builds your classes and live sessions inside these times.</p>
      <label className="mt-inline">
        <span>Time zone</span>
        <select value={value.timezone} onChange={(e) => onChange({ ...value, timezone: e.target.value })}>
          {zones.map((z) => <option key={z} value={z}>{z}</option>)}
        </select>
      </label>
      <ul className="mt-slots">
        {value.slots.map((s, i) => {
          const bad = toMinutes(s.to) - toMinutes(s.from) < 30;
          return (
            <li key={i}>
              <select aria-label={`Day ${i + 1}`} value={s.day} onChange={(e) => setSlot(i, { day: Number(e.target.value) })}>
                {DAYS.map((d, n) => <option key={d} value={n}>{d}</option>)}
              </select>
              <input type="time" aria-label={`From ${i + 1}`} value={s.from} step="900" onChange={(e) => setSlot(i, { from: e.target.value })} />
              <span aria-hidden="true">to</span>
              <input type="time" aria-label={`To ${i + 1}`} value={s.to} step="900" onChange={(e) => setSlot(i, { to: e.target.value })} />
              <button type="button" className="mt-icon" onClick={() => remove(i)} aria-label={`Remove time ${i + 1}`} disabled={value.slots.length === 1}>
                <Trash2 size={15} aria-hidden="true" />
              </button>
              {bad && <span className="mt-error-inline">At least 30 minutes</span>}
            </li>
          );
        })}
      </ul>
      {value.slots.length < 21 && (
        <button type="button" className="mx-btn mx-btn-secondary mt-btn-sm" onClick={add}>
          <Plus size={15} aria-hidden="true" /> Add a time
        </button>
      )}
    </fieldset>
  );
}

// ---------- Joining ----------
function JoinForm({ home, mentors, onDone }) {
  const open = mentors.filter((m) => m.accepting);
  const [mentorId, setMentorId] = useState(open[0]?.id || "");
  const [planId, setPlanId] = useState("month3");
  const [availability, setAvailability] = useState({ timezone: localTimeZone(), slots: [{ day: 1, from: "18:00", to: "20:00" }] });
  const [note, setNote] = useState("");
  const [accept, setAccept] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const finder = useMentorFinder(mentors, { keep: mentorId });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.post("/api/mentorship/student/enrolments", { mentorId, planId, availability, note, acceptRules: accept });
      onDone();
    } catch (err) {
      setError(errText(err, "That didn't work. Please check the form and try again."));
      setBusy(false);
    }
  };

  if (!mentors.length) return <p className="mt-empty">No mentors have been appointed yet. Check back soon.</p>;

  return (
    <form className="mt-card mt-form mtp-numbered" onSubmit={submit} aria-labelledby="mt-join-title">
      <h3 id="mt-join-title"><GraduationCap size={18} aria-hidden="true" /> Join as a student</h3>

      <fieldset className="mt-field mtp-step">
        <legend>Choose your mentor</legend>
        <MentorFilters finder={finder} idPrefix="pick" />
        <div className="mt-pick">
          {finder.shown.map((m) => (
            <label key={m.id} className={`mt-pick-card ${mentorId === m.id ? "on" : ""} ${m.accepting ? "" : "off"}`}>
              <input type="radio" name="mentor" value={m.id} checked={mentorId === m.id} onChange={() => setMentorId(m.id)} disabled={!m.accepting} />
              <span className="mt-mentor-top">
                <MentorAvatar name={m.name} photo={m.photo} large />
                <span>
                  <strong>{m.name}</strong>
                  <span className="mt-muted">{m.accepting ? `${m.openPlaces} place${m.openPlaces === 1 ? "" : "s"} open` : "Not taking students"}</span>
                </span>
              </span>
              <RecordLabel level={m.recordLevel} verified={m.recordVerified} compact />
              <TradingStyle text={m.tradingStyle} short />
              {m.stats && <StatTiles stats={m.stats} />}
            </label>
          ))}
        </div>
        <ShowMoreMentors finder={finder} />
      </fieldset>

      <fieldset className="mt-field mtp-step">
        <legend>How long?</legend>
        <ReferralNote pct={home.referralDiscount || 0} />
        <div className="mt-plan-pick">
          {home.plans.map((p) => (
            <label key={p.id} className={planId === p.id ? "on" : ""}>
              <input type="radio" name="plan" value={p.id} checked={planId === p.id} onChange={() => setPlanId(p.id)} />
              <strong>{p.label}</strong>
              <PlanPrice plan={p} />
              {p.days > 31 && <small>About {usd(perMonth(p))} a month</small>}
            </label>
          ))}
        </div>
        <p className="mt-hint">You pay only after you and your mentor agree your study plan.</p>
      </fieldset>

      <AvailabilityEditor value={availability} onChange={setAvailability} />

      <div className="mt-field mtp-step">
        <label htmlFor="mt-note">What do you want to work on? <span className="mt-optional">(optional)</span></label>
        <textarea id="mt-note" rows={3} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} placeholder="For example: I close winners too early and move my stops." />
      </div>

      <div className="mt-rules-box">
        <strong>Mentorship rules</strong>
        <ol className="mt-rules">
          {home.rules.points.map((p) => <li key={p}>{p}</li>)}
        </ol>
      </div>
      <label className="mt-accept">
        <input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} />
        <span>I've read the mentorship rules and agree to them.</span>
      </label>

      {error && <p className="mt-error" role="alert">{error}</p>}
      <div className="mt-actions">
        <button type="submit" className="mx-btn mx-btn-primary" disabled={busy || !mentorId || !accept}>
          {busy ? "Sending..." : "Send request to mentor"}
        </button>
      </div>
    </form>
  );
}

// ---------- Before the plan is active ----------
function Progress({ status }) {
  const order = ["requested", "planning", "proposed", "awaiting-payment", "active"];
  const at = order.indexOf(status);
  const steps = ["Request sent", "Mentor accepted", "Plan proposed", "Plan agreed", "Paid"];
  return (
    <ol className="mt-progress">
      {steps.map((label, i) => (
        <li key={label} className={`${i <= at ? "done" : ""} ${i === at ? "current" : ""}`} aria-current={i === at ? "step" : undefined}>{label}</li>
      ))}
    </ol>
  );
}

function CancelButton({ enrolment, onDone, label = "Cancel request" }) {
  const [busy, setBusy] = useState(false);
  const cancel = async () => {
    if (!window.confirm("Cancel this mentorship request? You can send a new one later.")) return;
    setBusy(true);
    try {
      await api.post(`/api/mentorship/student/enrolments/${enrolment.id}/cancel`, {});
      onDone();
    } catch (err) {
      alert(errText(err, "That didn't work. Please try again."));
      setBusy(false);
    }
  };
  return (
    <button type="button" className="mx-btn mx-btn-secondary mt-gap" onClick={cancel} disabled={busy}>{label}</button>
  );
}

function PlanReview({ enrolment, books, onDone }) {
  const [asking, setAsking] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const act = async (path, body) => {
    setBusy(true);
    setError("");
    try {
      await api.post(`/api/mentorship/student/enrolments/${enrolment.id}/${path}`, body);
      onDone();
    } catch (err) {
      setError(errText(err, "That didn't work. Please try again."));
      setBusy(false);
    }
  };
  const plan = enrolment.plan;
  return (
    <section className="mt-card" aria-labelledby="mt-review-title">
      <div className="mt-card-head">
        <h3 id="mt-review-title"><ClipboardList size={18} aria-hidden="true" /> Your study plan from {enrolment.mentor.name}</h3>
        <span className="mt-pill">Version {plan.version}</span>
      </div>
      {plan.note && <p className="mt-quote">{plan.note}</p>}
      <WeeklyPlan sessions={plan.sessions} timezone={enrolment.availability.timezone} />
      <h4 className="mt-subhead">Course outline</h4>
      <OutlineList outline={plan.outline} books={books} />
      {error && <p className="mt-error" role="alert">{error}</p>}
      {asking ? (
        <div className="mt-form">
          <div className="mt-field">
            <label htmlFor="mt-change">What should your mentor change?</label>
            <textarea id="mt-change" rows={3} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
          <div className="mt-actions">
            <button type="button" className="mx-btn mx-btn-primary" onClick={() => act("changes", { note })} disabled={busy || note.trim().length < 5}>Send to mentor</button>
            <button type="button" className="mx-btn mx-btn-secondary" onClick={() => setAsking(false)}>Back</button>
          </div>
        </div>
      ) : (
        <div className="mt-actions">
          <button type="button" className="mx-btn mx-btn-primary" onClick={() => act("agree", {})} disabled={busy}>
            <Check size={16} aria-hidden="true" /> Agree to this plan
          </button>
          <button type="button" className="mx-btn mx-btn-secondary" onClick={() => setAsking(true)}>Ask for changes</button>
        </div>
      )}
      <p className="mt-muted">Agreeing doesn't charge you. You'll pay on the next step, and the plan starts once the payment confirms.</p>
    </section>
  );
}

function Payment({ home, enrolment, onDone, renewal = false }) {
  const [invoice, setInvoice] = useState(home.invoice);
  const [planId, setPlanId] = useState(enrolment.planId);
  const [accept, setAccept] = useState(false);
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);
  const [checkMessage, setCheckMessage] = useState("");
  const [error, setError] = useState("");

  // Poll the open invoice so the panel switches on as soon as it's paid.
  useEffect(() => {
    if (!invoice || invoice.status !== "pending") return undefined;
    const t = window.setInterval(async () => {
      try {
        const res = await api.get("/api/mentorship/student");
        if (res.data.enrolment?.active && !renewal) onDone();
        else if (res.data.invoice) setInvoice(res.data.invoice);
      } catch {
        /* try again next time */
      }
    }, 20000);
    return () => window.clearInterval(t);
  }, [invoice, onDone, renewal]);

  const create = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await api.post(`/api/mentorship/student/enrolments/${enrolment.id}/invoice`, { planId, acceptTerms: accept });
      setInvoice(res.data);
    } catch (err) {
      setError(errText(err, "We couldn't create your invoice. Please try again."));
    } finally {
      setBusy(false);
    }
  };
  const check = async () => {
    setChecking(true);
    setCheckMessage("");
    try {
      const res = await api.post(`/api/academy/invoices/${invoice.id}/check`);
      const next = res.data.invoice || res.data;
      setInvoice(next);
      if (next.status === "paid") onDone();
      else setCheckMessage("Not confirmed yet. We'll keep checking automatically.");
    } catch (err) {
      setCheckMessage(errText(err, "Couldn't check just now. We'll keep checking automatically."));
    } finally {
      setChecking(false);
    }
  };

  if (invoice && invoice.status !== "paid") {
    return (
      <InvoiceView
        invoice={invoice}
        isTest={home.payments.testMode}
        subject="mentorship"
        onCheck={check}
        checking={checking}
        checkMessage={checkMessage}
        onChangePlan={invoice.pendingSats || invoice.receivedSats ? null : () => setInvoice(null)}
      />
    );
  }

  return (
    <section className="mt-card" aria-labelledby="mt-pay-title">
      <h3 id="mt-pay-title"><Clock size={18} aria-hidden="true" /> {renewal ? "Extend your mentorship" : "Pay to start your mentorship"}</h3>
      {!home.payments.open ? (
        <p className="mt-note">Mentorship payments aren't open yet. Your agreed plan is saved; you'll be able to pay here soon.</p>
      ) : (
        <>
          <ReferralNote pct={home.referralDiscount || 0} />
          {home.family?.discountPct > 0 && (
            <p className="mt-hint">Premium family plan: {home.family.discountPct}% off mentorship plans while it's paid, added to your own referral discount.</p>
          )}
          <div className="mt-plan-pick">
            {home.plans.map((p) => (
              <label key={p.id} className={planId === p.id ? "on" : ""}>
                <input type="radio" name="payplan" value={p.id} checked={planId === p.id} onChange={() => setPlanId(p.id)} />
                <strong>{p.label}</strong>
                <PlanPrice plan={p} />
              </label>
            ))}
          </div>
          {renewal && <p className="mt-hint">Extra time is added after your current end date, {fmtDate(enrolment.endsAt)}.</p>}
          <div className="mt-rules-box">
            <strong>Mentorship terms</strong>
            <ol className="mt-rules">
              {home.terms.points.map((p) => <li key={p}>{p}</li>)}
            </ol>
          </div>
          <label className="mt-accept">
            <input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} />
            <span>I accept the mentorship terms.</span>
          </label>
          {error && <p className="mt-error" role="alert">{error}</p>}
          <div className="mt-actions">
            <button type="button" className="mx-btn mx-btn-primary" onClick={create} disabled={busy || !accept}>
              {busy ? "Creating..." : "Pay with Bitcoin"}
            </button>
          </div>
        </>
      )}
    </section>
  );
}

// ---------- Active panel ----------
const TABS = [
  ["overview", "Overview", <LayoutDashboard size={15} aria-hidden="true" />],
  ["schedule", "Schedule", <CalendarDays size={15} aria-hidden="true" />],
  ["mentor", "Mentor", <UserRound size={15} aria-hidden="true" />],
  ["outline", "Course outline", <ClipboardList size={15} aria-hidden="true" />],
  ["classes", "Trade classes", <BookOpen size={15} aria-hidden="true" />],
  ["live", "Live sessions", <Radio size={15} aria-hidden="true" />],
];

function ActivePanel({ home, books, onChange }) {
  const e = home.enrolment;
  const [tab, setTab] = useState("overview");
  const tz = e.availability.timezone;
  const next = useMemo(() => upcomingSessions(e.plan.sessions, tz, { days: 14 }), [e.plan.sessions, tz]);
  const daysLeft = Math.max(0, Math.ceil((new Date(e.endsAt) - Date.now()) / 86400000));
  const classes = e.plan.sessions.filter((s) => s.kind === "class");
  const lives = e.plan.sessions.filter((s) => s.kind === "live");

  return (
    <>
      <div className="mt-tabs mtp-pills" role="tablist" aria-label="Mentorship panel">
        {TABS.map(([id, label, icon]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? "on" : ""} onClick={() => setTab(id)}>
            {icon} {label}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <>
          <div className="mt-overview">
            <div className="mt-stat"><small>Mentor</small><b>{e.mentor.name}</b></div>
            <div className="mt-stat"><small>Plan</small><b>{e.planLabel}</b></div>
            <div className="mt-stat"><small>Ends</small><b>{fmtDate(e.endsAt)}</b><span className="mt-muted">{daysLeft} days left</span></div>
            <div className="mt-stat"><small>Each week</small><b>{classes.length} class{classes.length === 1 ? "" : "es"} · {lives.length} live</b></div>
          </div>
          <section className="mt-card">
            <h3><CalendarDays size={18} aria-hidden="true" /> Coming up</h3>
            <SessionCalendar sessions={e.plan.sessions} timezone={tz} localZone={localTimeZone()} days={7} empty="No sessions in the next 7 days." />
          </section>
          {daysLeft <= 14 && <Payment home={home} enrolment={e} onDone={onChange} renewal />}
        </>
      )}

      {tab === "schedule" && (
        <section className="mt-card">
          <h3><CalendarDays size={18} aria-hidden="true" /> Next two weeks</h3>
          <SessionCalendar sessions={e.plan.sessions} timezone={tz} localZone={localTimeZone()} />
          <h4 className="mt-subhead">Your weekly plan</h4>
          <WeeklyPlan sessions={e.plan.sessions} timezone={tz} />
        </section>
      )}

      {tab === "mentor" && (
        <section className="mt-card">
          <div className="mt-mentor-top">
            <MentorAvatar name={e.mentor.name} photo={e.mentor.photo} large />
            <div>
              <h3>{e.mentor.name}</h3>
              <span className="mt-muted">Your plan started {fmtDate(e.startsAt)}</span>
            </div>
          </div>
          <RecordLabel level={e.mentor.recordLevel} verified={e.mentor.verified} />
          {e.plan.note && <p className="mt-quote">{e.plan.note}</p>}
          <p className="mt-muted">
            Your mentor teaches only here on the site. They will never ask you for money, to send crypto, or to trade for you.
            If anyone does, report it to support.
          </p>
          <Link to="/support" className="mx-btn mx-btn-secondary">Report a problem</Link>
        </section>
      )}

      {tab === "outline" && (
        <section className="mt-card">
          <h3><ClipboardList size={18} aria-hidden="true" /> Course outline</h3>
          <OutlineList outline={e.plan.outline} books={books} />
        </section>
      )}

      {tab === "classes" && (
        <section className="mt-card">
          <h3><BookOpen size={18} aria-hidden="true" /> Trade classes</h3>
          <p>Classes follow your course outline. Read the linked books before each class and bring your practice trades to review.</p>
          <SessionCalendar sessions={classes} timezone={tz} localZone={localTimeZone()} empty="Your plan has no trade classes in the next two weeks." />
          <p className="mt-note">Class rooms, PDFs and recorded lessons from your mentor will appear here as they're added.</p>
        </section>
      )}

      {tab === "live" && (
        <section className="mt-card">
          <h3><Radio size={18} aria-hidden="true" /> Live sessions</h3>
          <p>In live sessions your mentor walks through the market in real time. Watch, ask questions, and practise on your own practice account. Your mentor never trades for you.</p>
          <SessionCalendar sessions={lives} timezone={tz} localZone={localTimeZone()} empty="Your plan has no live sessions in the next two weeks." />
          <p className="mt-note">
            The live session room opens here at session time once in-site video is switched on. Until then, sessions are
            arranged only through support; never through outside contact details.
          </p>
          {next.length > 0 && <p className="mt-muted">Next session of any kind: {next[0].at.toLocaleString([], { weekday: "long", hour: "2-digit", minute: "2-digit" })}.</p>}
        </section>
      )}
    </>
  );
}

// ---------- Page ----------
export function StudentPanel() {
  const { loading, error, home, mentors, reload } = useStudent();
  const { books } = useCatalog();
  const inPanel = useInPanel();
  if (loading) return <AppLoader label="Loading your mentorship..." compact />;
  if (error) {
    return (
      <div className="mt-page">
        <Back />
        <p className="mt-error" role="alert">{error}</p>
        <button type="button" className="mx-btn mx-btn-secondary" onClick={reload}>Try again</button>
      </div>
    );
  }

  const e = home.enrolment;
  const status = e?.status;
  const openStatus = e && ["requested", "planning", "proposed", "awaiting-payment", "active"].includes(status);
  const lapsed = status === "active" && !e.active;
  // Members in a mentorship use it from their mentorship panel; joining happens here in the dashboard.
  if (!inPanel && openStatus) return <Navigate to={PANEL.general} replace />;
  if (inPanel && !openStatus) return <Navigate to="/dashboard/mentorship/student" replace />;

  return (
    <div className="mt-page mtl-page">
      <Back />
      <header className="mtp-hero">
        <span className="mx-eyebrow">General mentorship</span>
        <h2>
          {status === "active" && e.active
            ? `Your mentorship with ${e.mentor?.name || "your mentor"}`
            : openStatus
              ? "Your mentorship"
              : "Study one-to-one with a mentor"}
        </h2>
        {openStatus ? (
          <>
            <span className="mtp-status">{lapsed ? "Paid time ended: renew to continue" : MENTORSHIP_STATUS[status]}</span>
            {status !== "active" && <Progress status={status} />}
          </>
        ) : (
          <p>
            Choose a mentor and the times you're free. Your mentor builds a weekly plan of trade classes and live sessions
            around them; you agree it, then pay. Plans run from 1 month ($300) to 1 year ($2,000).
          </p>
        )}
      </header>

      {!openStatus && (
        <>
          {e && ["declined", "ended"].includes(status) && (
            <p className="mt-note">
              {status === "declined"
                ? `${e.mentor?.name || "The mentor"} couldn't take you on: ${e.declineReason}`
                : `Your last mentorship ended${e.endedReason ? `: ${e.endedReason}` : "."}`}{" "}
              You can choose a mentor again below.
            </p>
          )}
          <EligibilityCard eligibility={home.eligibility} />
          <ModeratorNotice />
          {home.eligibility.eligible && <JoinForm home={home} mentors={mentors} onDone={reload} />}
        </>
      )}

      {status === "requested" && (
        <section className="mt-card">
          <h3><Clock size={18} aria-hidden="true" /> Waiting for {e.mentor.name}</h3>
          <p>Your mentor will look at your request and the times you're free, then accept it and build your plan.</p>
          <CancelButton enrolment={e} onDone={reload} />
        </section>
      )}

      {status === "planning" && (
        <section className="mt-card">
          <h3><ClipboardList size={18} aria-hidden="true" /> {e.mentor.name} is building your plan</h3>
          {e.changeRequest && <p className="mt-quote">You asked: {e.changeRequest.note}</p>}
          <p>You'll see your weekly classes, live sessions and course outline here to review before anything is charged.</p>
          <CancelButton enrolment={e} onDone={reload} />
        </section>
      )}

      {status === "proposed" && (
        <>
          <PlanReview enrolment={e} books={books} onDone={reload} />
          <CancelButton enrolment={e} onDone={reload} />
        </>
      )}

      {status === "awaiting-payment" && (
        <>
          <section className="mt-card">
            <h3><Check size={18} aria-hidden="true" /> Plan agreed with {e.mentor.name}</h3>
            <WeeklyPlan sessions={e.plan.sessions} timezone={e.availability.timezone} />
          </section>
          <Payment home={home} enrolment={e} onDone={reload} />
          {!home.invoice && <CancelButton enrolment={e} onDone={reload} label="Cancel instead" />}
        </>
      )}

      {status === "active" && (lapsed ? (
        <>
          <p className="mt-note">Your mentorship time ended on {fmtDate(e.endsAt)}. Extend it to keep your plan and mentor.</p>
          <Payment home={home} enrolment={e} onDone={reload} renewal />
        </>
      ) : (
        <ActivePanel home={home} books={books} onChange={reload} />
      ))}
    </div>
  );
}
