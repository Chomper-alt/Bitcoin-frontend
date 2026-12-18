// src/mentorship/Hpdm.jsx
// High Profile Dedicated Mentorship (HPDM): one-to-one programs planned by the owners.
//   Student: request form → $2,000 assessment fee → owners' offer (or decline and refund) →
//            accept and give free times → agree the mentor's weekly plan → both sign the
//            teach-only agreement → pay each month through the site.
//   Mentor:  sees the student's learning profile and program (never prices), builds the plan, signs.
//   Owners:  review each request, add private notes, choose the mentor, strategy, length and
//            monthly price, or decline and record the refund.
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowLeft, CalendarDays, Check, ClipboardList, Clock, Crown, FileSignature, ShieldCheck, UserRound } from "lucide-react";
import api from "../utils/axiosInstance";
import AppLoader from "../components/AppLoader";
import { InvoiceView } from "../learn/AcademyPlans";
import { useCatalog } from "../learn/books";
import { usd } from "../learn/price";
import { MentorAvatar, OutlineList, RecordLabel, SessionCalendar, WeeklyPlan } from "./shared";
import { AvailabilityEditor } from "./Student";
import { PlanBuilder } from "./Teaching";
import { DAYS, errText, fmtDate, fmtDateTime, localTimeZone, timeZones } from "./format";
import MentorshipNav from "./MentorshipNav";
import { PANEL, useInPanel } from "./summary";
import ModeratorNotice from "./ModeratorNotice";
import StudentJournal from "./StudentJournal";
import "./mentorship.css";
import "../learn/plans.css";

const HPDM_STATUS = {
  requested: "Request sent: assessment fee due",
  review: "Under review by the owners",
  offered: "Offer ready",
  planning: "Mentor is building your plan",
  proposed: "Plan ready for you to review",
  signing: "Agreement ready to sign",
  "awaiting-payment": "Ready to pay your first month",
  active: "Active",
  declined: "Not offered",
  withdrawn: "Withdrawn",
  cancelled: "Cancelled",
  ended: "Ended",
};
const OPEN = ["requested", "review", "offered", "planning", "proposed", "signing", "awaiting-payment", "active"];

function useLoad(url) {
  const [state, setState] = useState({ loading: true, error: "", data: null, status: 0 });
  const load = useCallback(async () => {
    try {
      const res = await api.get(url);
      setState({ loading: false, error: "", data: res.data, status: 200 });
    } catch (err) {
      setState({ loading: false, error: errText(err, "We couldn't load this. Please try again."), data: null, status: err?.response?.status || 0 });
    }
  }, [url]);
  useEffect(() => {
    load();
  }, [load]);
  return { ...state, reload: load };
}

// POST helper with busy/error state.
function useAction(onDone) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = async (url, body = {}, { method = "post" } = {}) => {
    setBusy(true);
    setError("");
    try {
      const res = await api[method](url, body);
      await onDone?.(res.data);
      return res.data;
    } catch (err) {
      setError(errText(err, "That didn't work. Please try again."));
      return null;
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, run, setError };
}

function Field({ id, label, optional, hint, children }) {
  return (
    <div className="mt-field">
      <label htmlFor={id}>
        {label} {optional && <span className="mt-optional">(optional)</span>}
      </label>
      {hint && <p className="mt-hint">{hint}</p>}
      {children}
    </div>
  );
}

function Select({ id, value, onChange, options, placeholder }) {
  return (
    <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
      {placeholder && <option value="">{placeholder}</option>}
      {options.map((o) => <option key={o} value={o}>{o}</option>)}
    </select>
  );
}

function TermsBox({ title, points }) {
  return (
    <div className="mt-rules-box">
      <strong>{title}</strong>
      <ol className="mt-rules">
        {points.map((p) => <li key={p}>{p}</li>)}
      </ol>
    </div>
  );
}

// ---------- Student: request form ----------
const EMPTY_FORM = {
  fullName: "", dateOfBirth: "", country: "", timezone: localTimeZone(), language: "English", wakeTime: "07:00", sleepTime: "23:00",
  hoursPerWeek: "", experience: "", yearsTrading: "0", platforms: "", markets: [], tradingStyle: "", results: { year1: "", year2: "", year3: "" },
  capital: "", previousLearning: "", goal: "", aim: "", notes: "",
};

function RequestForm({ home, onDone }) {
  const [f, setF] = useState(EMPTY_FORM);
  const [accept, setAccept] = useState(false);
  const zones = useMemo(() => timeZones(), []);
  const { busy, error, run } = useAction(onDone);
  const set = (patch) => setF((x) => ({ ...x, ...patch }));
  const years = Math.floor(Number(f.yearsTrading) || 0);
  const choices = home.form;
  const toggleMarket = (m) => set({ markets: f.markets.includes(m) ? f.markets.filter((x) => x !== m) : [...f.markets, m] });
  const submit = (e) => {
    e.preventDefault();
    run("/api/mentorship/hpdm", { acceptTerms: accept, form: { ...f, yearsTrading: years } });
  };
  return (
    <form className="mt-card mt-form mtp-numbered premium" onSubmit={submit} aria-labelledby="hp-form-title">
      <h3 id="hp-form-title"><ClipboardList size={18} aria-hidden="true" /> HPDM request form</h3>
      <p className="mt-muted">
        The owners and their mentors use this to plan your program. Your answers are private: your mentor sees your learning
        profile, but never your trading results, capital or what you pay.
      </p>

      <fieldset className="mt-field mtp-step">
        <legend>About you</legend>
        <div className="mt-grid-2">
          <Field id="hp-name" label="Full name" hint="As you'll sign your agreement.">
            <input id="hp-name" type="text" maxLength={120} value={f.fullName} onChange={(e) => set({ fullName: e.target.value })} autoComplete="name" />
          </Field>
          <Field id="hp-dob" label="Date of birth" hint={`HPDM is for people aged ${home.hpdm.minAge} and over.`}>
            <input id="hp-dob" type="date" value={f.dateOfBirth} onChange={(e) => set({ dateOfBirth: e.target.value })} autoComplete="bday" />
          </Field>
          <Field id="hp-country" label="Country">
            <input id="hp-country" type="text" maxLength={80} value={f.country} onChange={(e) => set({ country: e.target.value })} autoComplete="country-name" />
          </Field>
          <Field id="hp-lang" label="Preferred language for lessons">
            <input id="hp-lang" type="text" maxLength={60} value={f.language} onChange={(e) => set({ language: e.target.value })} />
          </Field>
        </div>
      </fieldset>

      <fieldset className="mt-field mtp-step">
        <legend>Your day</legend>
        <div className="mt-grid-2">
          <Field id="hp-tz" label="Time zone">
            <select id="hp-tz" value={f.timezone} onChange={(e) => set({ timezone: e.target.value })}>
              {zones.map((z) => <option key={z} value={z}>{z}</option>)}
            </select>
          </Field>
          <Field id="hp-hours" label="Hours you can study each week">
            <Select id="hp-hours" value={f.hoursPerWeek} onChange={(v) => set({ hoursPerWeek: v })} options={choices.hours} placeholder="Choose..." />
          </Field>
          <Field id="hp-wake" label="Usual wake time">
            <input id="hp-wake" type="time" value={f.wakeTime} onChange={(e) => set({ wakeTime: e.target.value })} />
          </Field>
          <Field id="hp-sleep" label="Usual sleep time">
            <input id="hp-sleep" type="time" value={f.sleepTime} onChange={(e) => set({ sleepTime: e.target.value })} />
          </Field>
        </div>
      </fieldset>

      <fieldset className="mt-field mtp-step">
        <legend>Your trading</legend>
        <div className="mt-grid-2">
          <Field id="hp-exp" label="Trading experience">
            <Select id="hp-exp" value={f.experience} onChange={(v) => set({ experience: v })} options={choices.experience} placeholder="Choose..." />
          </Field>
          <Field id="hp-years" label="Years of trading" hint="0 if you haven't traded yet.">
            <input id="hp-years" type="number" min="0" max="70" step="1" value={f.yearsTrading} onChange={(e) => set({ yearsTrading: e.target.value })} />
          </Field>
          <Field id="hp-style" label="Trading style">
            <Select id="hp-style" value={f.tradingStyle} onChange={(v) => set({ tradingStyle: v })} options={choices.styles} placeholder="Choose..." />
          </Field>
          <Field id="hp-platforms" label="Platforms you've used for trading" optional>
            <input id="hp-platforms" type="text" maxLength={300} value={f.platforms} onChange={(e) => set({ platforms: e.target.value })} placeholder="For example: Binance, TradingView" />
          </Field>
        </div>
        <div className="mt-field">
          <span className="mt-label-text">Markets you want to learn</span>
          <div className="mt-checks">
            {choices.markets.map((m) => (
              <label key={m} className="mt-accept">
                <input type="checkbox" checked={f.markets.includes(m)} onChange={() => toggleMarket(m)} />
                <span>{m}</span>
              </label>
            ))}
          </div>
        </div>
        {years > 0 && (
          <div className="mt-grid-2">
            {[1, 2, 3].filter((n) => years >= n).map((n) => (
              <Field key={n} id={`hp-y${n}`} label={`Total result, year ${n} of trading`} optional>
                <Select id={`hp-y${n}`} value={f.results[`year${n}`]} onChange={(v) => set({ results: { ...f.results, [`year${n}`]: v } })} options={choices.results} />
              </Field>
            ))}
            <Field id="hp-capital" label="Capital you plan to trade with" optional hint="A range is enough. It helps the owners set sensible risk lessons.">
              <Select id="hp-capital" value={f.capital} onChange={(v) => set({ capital: v })} options={choices.capital} />
            </Field>
          </div>
        )}
        <Field id="hp-learning" label="Courses, books or mentors you've learned from" optional>
          <textarea id="hp-learning" rows={2} maxLength={1000} value={f.previousLearning} onChange={(e) => set({ previousLearning: e.target.value })} />
        </Field>
      </fieldset>

      <fieldset className="mt-field mtp-step">
        <legend>Your goal</legend>
        <Field id="hp-goal" label="Goal" hint="What do you want to learn or be able to do?">
          <textarea id="hp-goal" rows={3} maxLength={1000} value={f.goal} onChange={(e) => set({ goal: e.target.value })} placeholder="For example: build a swing trading routine I can follow every week." />
        </Field>
        <Field id="hp-aim" label="Aim" hint="Where do you want to be when the program ends?">
          <textarea id="hp-aim" rows={3} maxLength={1000} value={f.aim} onChange={(e) => set({ aim: e.target.value })} placeholder="For example: trade my own written plan with fixed risk rules." />
        </Field>
        <Field id="hp-notes" label="Anything else the owners should know" optional>
          <textarea id="hp-notes" rows={2} maxLength={1000} value={f.notes} onChange={(e) => set({ notes: e.target.value })} />
        </Field>
      </fieldset>

      <TermsBox title="HPDM terms" points={home.terms.points} />
      <label className="mt-accept">
        <input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} />
        <span>I've read the HPDM terms and agree to them.</span>
      </label>
      {error && <p className="mt-error" role="alert">{error}</p>}
      <div className="mt-actions">
        <button type="submit" className="mx-btn mx-btn-primary" disabled={busy || !accept}>{busy ? "Sending..." : "Send request"}</button>
      </div>
      <p className="mt-muted">Next you'll pay the {usd(home.hpdm.assessmentUsd)} assessment fee in Bitcoin. The owners start reviewing once it confirms.</p>
    </form>
  );
}

// ---------- Student: paying an invoice ----------
function InvoiceBox({ home, invoice: initial, createUrl, title, children, onPaid, acceptLabel }) {
  const [invoice, setInvoice] = useState(initial);
  const [accept, setAccept] = useState(false);
  const [checking, setChecking] = useState(false);
  const [checkMessage, setCheckMessage] = useState("");
  const { busy, error, run } = useAction();

  useEffect(() => {
    if (!invoice || invoice.status !== "pending") return undefined;
    const t = window.setInterval(async () => {
      try {
        const res = await api.post(`/api/academy/invoices/${invoice.id}/check`);
        const next = res.data.invoice || res.data;
        if (next.status === "paid") onPaid();
        else setInvoice(next);
      } catch {
        /* try again next time */
      }
    }, 30000);
    return () => window.clearInterval(t);
  }, [invoice, onPaid]);

  const check = async () => {
    setChecking(true);
    setCheckMessage("");
    try {
      const res = await api.post(`/api/academy/invoices/${invoice.id}/check`);
      const next = res.data.invoice || res.data;
      setInvoice(next);
      if (next.status === "paid") onPaid();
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
        subject={null}
        onCheck={check}
        checking={checking}
        checkMessage={checkMessage}
        onChangePlan={invoice.pendingSats || invoice.receivedSats ? null : () => setInvoice(null)}
      />
    );
  }
  return (
    <section className="mt-card" aria-label={title}>
      <h3><Clock size={18} aria-hidden="true" /> {title}</h3>
      {children}
      {!home.payments.open ? (
        <p className="mt-note">HPDM payments aren't open yet. Everything is saved; you'll be able to pay here soon.</p>
      ) : (
        <>
          <TermsBox title="HPDM terms" points={home.terms.points} />
          <label className="mt-accept">
            <input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} />
            <span>{acceptLabel || "I accept the HPDM terms."}</span>
          </label>
          {error && <p className="mt-error" role="alert">{error}</p>}
          <div className="mt-actions">
            <button type="button" className="mx-btn mx-btn-primary" disabled={busy || !accept} onClick={async () => { const inv = await run(createUrl, { acceptTerms: true }); if (inv) setInvoice(inv); }}>
              {busy ? "Creating..." : "Pay with Bitcoin"}
            </button>
          </div>
        </>
      )}
    </section>
  );
}

function MonthBreakdown({ next }) {
  if (!next) return null;
  return (
    <table className="mt-table hp-bill">
      <tbody>
        <tr><td>Month {next.month} of {next.months}</td><td>{usd(next.monthlyUsd)}</td></tr>
        {next.discountPct > 0 && <tr><td>Referral discount ({next.discountPct}%)</td><td>−{usd(next.monthlyUsd - next.afterDiscountUsd)}</td></tr>}
        {next.advanceUsd > 0 && <tr><td>Assessment fee already paid (advance)</td><td>−{usd(next.advanceUsd)}</td></tr>}
        <tr className="hp-total"><td>Due now</td><td>{usd(next.dueUsd)}</td></tr>
      </tbody>
    </table>
  );
}

// ---------- Contract ----------
function ContractCard({ contract, who, expectedName, signUrl, onDone }) {
  const [name, setName] = useState("");
  const [accept, setAccept] = useState(false);
  const { busy, error, run } = useAction(onDone);
  const mine = contract[who];
  const other = contract[who === "student" ? "mentor" : "student"];
  return (
    <section className="mt-card mt-card-accent" aria-labelledby="hp-contract-title">
      <h3 id="hp-contract-title"><FileSignature size={18} aria-hidden="true" /> Teach-only, no-trading agreement</h3>
      <p className="mt-muted">Both {who === "student" ? "you and your mentor" : "you and your student"} sign before the program starts. Version {contract.version}.</p>
      <blockquote className="hp-contract">{mine.text}</blockquote>
      {mine.signature ? (
        <p className="mt-note"><Check size={15} aria-hidden="true" /> You signed as "{mine.signature.name}" on {fmtDateTime(mine.signature.signedAt)}.</p>
      ) : (
        <div className="mt-form">
          <Field id="hp-sign-name" label="Type your full name to sign" hint={`Exactly as on file: ${expectedName}`}>
            <input id="hp-sign-name" type="text" maxLength={120} value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
          </Field>
          <label className="mt-accept">
            <input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} />
            <span>I agree to this teach-only, no-trading agreement and sign it today.</span>
          </label>
          {error && <p className="mt-error" role="alert">{error}</p>}
          <div className="mt-actions">
            <button type="button" className="mx-btn mx-btn-primary" disabled={busy || !accept || name.trim().length < 3} onClick={() => run(signUrl, { accept: true, fullName: name })}>
              {busy ? "Signing..." : "Sign agreement"}
            </button>
          </div>
        </div>
      )}
      <p className="mt-muted">
        {who === "student" ? "Your mentor" : "Your student"}: {other.signature ? `signed on ${fmtDate(other.signature.signedAt)}` : "not signed yet"}.
      </p>
    </section>
  );
}

// ---------- Student: page ----------
function OfferCard({ offer }) {
  return (
    <section className="mt-card mtp-premium-card" aria-labelledby="hp-offer-title">
      <h3 id="hp-offer-title"><Crown size={18} aria-hidden="true" /> Your HPDM program</h3>
      {offer.message && <p className="mt-quote">{offer.message}</p>}
      <div className="mt-overview">
        <div className="mt-stat"><small>Strategy</small><b>{offer.strategy}</b></div>
        <div className="mt-stat"><small>Length</small><b>{offer.months} month{offer.months === 1 ? "" : "s"}</b></div>
        <div className="mt-stat"><small>Price</small><b>{usd(offer.monthlyUsd)} a month</b></div>
      </div>
      <h4 className="mt-subhead">Learning goals</h4>
      <p className="hp-pre">{offer.goals}</p>
      {offer.mentor && (
        <>
          <h4 className="mt-subhead">Your mentor</h4>
          <div className="mt-mentor-top">
            <MentorAvatar name={offer.mentor.name} photo={offer.mentor.photo} large />
            <div>
              <strong>{offer.mentor.name}</strong>
              <RecordLabel level={offer.mentor.recordLevel} verified={offer.mentor.verified} compact />
            </div>
          </div>
        </>
      )}
      <p className="mt-muted">
        Your {usd(2000)} assessment fee is taken off your first month. Your referral discount, if you have one, applies to the
        monthly price. If this offer isn't right for you, you can turn it down and your fee is refunded in full. HPDM is
        education only: it promises learning goals, never profits.
      </p>
    </section>
  );
}

// Before the first month is paid, the student can always walk away with a full refund.
function WithdrawButton({ program, onDone }) {
  const { busy, error, run } = useAction(onDone);
  const offer = program.status === "offered";
  const go = () => {
    const ok = window.confirm(
      `${offer ? "Turn down this offer?" : "Withdraw from this program?"} Your ${usd(2000)} assessment fee will be refunded in full: you'll be asked for a Bitcoin address to send it to.`
    );
    if (ok) run(`/api/mentorship/hpdm/${program.id}/withdraw`, {});
  };
  return (
    <>
      <button type="button" className="mx-btn mx-btn-secondary mt-gap" onClick={go} disabled={busy}>{offer ? "Turn down offer" : "Withdraw"}</button>
      {error && <p className="mt-error" role="alert">{error}</p>}
    </>
  );
}

function AcceptOffer({ home, program, onDone }) {
  const slots = [{ day: 1, from: "18:00", to: "20:00" }];
  const [availability, setAvailability] = useState({ timezone: program.form?.timezone || localTimeZone(), slots });
  const [accept, setAccept] = useState(false);
  const { busy, error, run } = useAction(onDone);
  return (
    <section className="mt-card mt-form" aria-label="Accept your offer">
      <h3><CalendarDays size={18} aria-hidden="true" /> Accept and choose your times</h3>
      <p>Your mentor builds your weekly classes and live sessions inside the times you give here. You agree the plan before anything else happens.</p>
      <AvailabilityEditor value={availability} onChange={setAvailability} />
      <TermsBox title="Mentorship rules" points={home.rules.points} />
      <label className="mt-accept">
        <input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} />
        <span>I've read the mentorship rules and agree to them.</span>
      </label>
      {error && <p className="mt-error" role="alert">{error}</p>}
      <div className="mt-actions">
        <button type="button" className="mx-btn mx-btn-primary" disabled={busy || !accept} onClick={() => run(`/api/mentorship/hpdm/${program.id}/accept-offer`, { acceptRules: true, availability })}>
          {busy ? "Sending..." : "Accept offer"}
        </button>
        <WithdrawButton program={program} onDone={onDone} />
      </div>
    </section>
  );
}

function PlanReview({ program, books, onDone }) {
  const [asking, setAsking] = useState(false);
  const [note, setNote] = useState("");
  const { busy, error, run } = useAction(onDone);
  const plan = program.plan;
  return (
    <section className="mt-card" aria-label="Your weekly plan">
      <div className="mt-card-head">
        <h3><ClipboardList size={18} aria-hidden="true" /> Your weekly plan</h3>
        <span className="mt-pill">Version {plan.version}</span>
      </div>
      {plan.note && <p className="mt-quote">{plan.note}</p>}
      <WeeklyPlan sessions={plan.sessions} timezone={program.availability.timezone} />
      <h4 className="mt-subhead">Course outline</h4>
      <OutlineList outline={plan.outline} books={books} />
      {error && <p className="mt-error" role="alert">{error}</p>}
      {asking ? (
        <div className="mt-form">
          <Field id="hp-change" label="What should your mentor change?">
            <textarea id="hp-change" rows={3} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
          <div className="mt-actions">
            <button type="button" className="mx-btn mx-btn-primary" onClick={() => run(`/api/mentorship/hpdm/${program.id}/changes`, { note })} disabled={busy || note.trim().length < 5}>Send to mentor</button>
            <button type="button" className="mx-btn mx-btn-secondary" onClick={() => setAsking(false)}>Back</button>
          </div>
        </div>
      ) : (
        <div className="mt-actions">
          <button type="button" className="mx-btn mx-btn-primary" onClick={() => run(`/api/mentorship/hpdm/${program.id}/agree`, {})} disabled={busy}>
            <Check size={16} aria-hidden="true" /> Agree to this plan
          </button>
          <button type="button" className="mx-btn mx-btn-secondary" onClick={() => setAsking(true)}>Ask for changes</button>
        </div>
      )}
      <p className="mt-muted">Next, you and your mentor both sign the teach-only agreement. Then you pay your first month.</p>
    </section>
  );
}

function RefundCard({ program, onDone }) {
  const [address, setAddress] = useState("");
  const { busy, error, run } = useAction(onDone);
  const r = program.refund;
  return (
    <section className="mt-card" aria-label="Your refund">
      <h3>Your {usd(2000)} refund</h3>
      {r.txid ? (
        <p>Refunded in Bitcoin. Transaction ID: <code className="hp-code">{r.txid}</code></p>
      ) : r.address ? (
        <p>We'll send your refund to <code className="hp-code">{r.address}</code>. You'll get an email with the transaction ID once it's sent.</p>
      ) : (
        <div className="mt-form">
          <Field id="hp-refund" label="Bitcoin address for your refund" hint="Check it carefully: Bitcoin payments can't be reversed.">
            <input id="hp-refund" type="text" maxLength={100} value={address} onChange={(e) => setAddress(e.target.value.trim())} autoComplete="off" spellCheck={false} />
          </Field>
          {error && <p className="mt-error" role="alert">{error}</p>}
          <div className="mt-actions">
            <button type="button" className="mx-btn mx-btn-primary" disabled={busy || address.length < 26} onClick={() => run(`/api/mentorship/hpdm/${program.id}/refund-address`, { address })}>Save address</button>
          </div>
        </div>
      )}
    </section>
  );
}

function ActiveProgram({ home, program, books, onChange }) {
  const p = program;
  const tz = p.availability.timezone;
  const daysLeft = Math.max(0, Math.ceil((new Date(p.endsAt) - Date.now()) / 86400000));
  const next = home.nextMonth;
  return (
    <>
      <div className="mt-overview">
        <div className="mt-stat"><small>Mentor</small><b>{p.offer?.mentor?.name}</b></div>
        <div className="mt-stat"><small>Strategy</small><b>{p.offer?.strategy}</b></div>
        <div className="mt-stat"><small>Months paid</small><b>{p.monthsPaid} of {p.offer?.months}</b></div>
        <div className="mt-stat"><small>Paid until</small><b>{fmtDate(p.endsAt)}</b><span className="mt-muted">{daysLeft} days left</span></div>
      </div>
      <section className="mt-card">
        <h3><CalendarDays size={18} aria-hidden="true" /> Coming up</h3>
        <SessionCalendar sessions={p.plan.sessions} timezone={tz} localZone={localTimeZone()} days={14} />
        <h4 className="mt-subhead">Your weekly plan</h4>
        <WeeklyPlan sessions={p.plan.sessions} timezone={tz} />
        <h4 className="mt-subhead">Course outline</h4>
        <OutlineList outline={p.plan.outline} books={books} />
      </section>
      <section className="mt-card">
        <h3><UserRound size={18} aria-hidden="true" /> Teach only</h3>
        <p className="mt-muted">
          Your mentor teaches only here on the site. They will never trade for you, manage your money, send signals, build bots
          or offer investments, and you've both signed to that. If anyone asks, report it to support.
        </p>
        <Link to="/support" className="mx-btn mx-btn-secondary">Report a problem</Link>
      </section>
      {next && (!p.active || daysLeft <= 10) && (
        <InvoiceBox home={home} invoice={home.invoice} createUrl={`/api/mentorship/hpdm/${p.id}/month-invoice`} title={`Pay month ${next.month}`} onPaid={onChange}>
          <MonthBreakdown next={next} />
          {p.active && <p className="mt-hint">The new month starts when your current one ends, on {fmtDate(p.endsAt)}.</p>}
        </InvoiceBox>
      )}
    </>
  );
}

const STEPS = [
  ["Request", ["requested"]],
  ["Review", ["review"]],
  ["Offer", ["offered"]],
  ["Plan", ["planning", "proposed"]],
  ["Agreement", ["signing"]],
  ["First month", ["awaiting-payment"]],
  ["Active", ["active"]],
];
function Progress({ status }) {
  const at = STEPS.findIndex(([, s]) => s.includes(status));
  return (
    <ol className="mt-progress">
      {STEPS.map(([label], i) => (
        <li key={label} className={`${i <= at ? "done" : ""} ${i === at ? "current" : ""}`} aria-current={i === at ? "step" : undefined}>{label}</li>
      ))}
    </ol>
  );
}

export function HpdmStudent() {
  const { loading, error, data: home, reload } = useLoad("/api/mentorship/hpdm");
  const { books } = useCatalog();
  const cancel = useAction(reload);
  const inPanel = useInPanel();
  const back = <MentorshipNav />;
  if (loading) return <AppLoader label="Loading HPDM..." compact />;
  if (error) return <div className="mt-page">{back}<p className="mt-error" role="alert">{error}</p><button type="button" className="mx-btn mx-btn-secondary" onClick={reload}>Try again</button></div>;

  const p = home.program;
  const status = p?.status;
  const open = p && OPEN.includes(status);
  const refundPending = ["declined", "withdrawn"].includes(status) && p.refund && !p.refund.address;
  // An open program, or a refund still to come, lives in the mentorship panel; requests start here.
  const inProgram = open || Boolean(p?.refund && !p.refund.refundedAt);
  if (!inPanel && inProgram && !home.isMentor) return <Navigate to={PANEL.hpdm} replace />;
  if (inPanel && !inProgram) return <Navigate to="/dashboard/mentorship/hpdm" replace />;

  return (
    <div className="mt-page mtl-page">
      {back}
      <header className="mtp-hero premium">
        <span className="mx-eyebrow">High Profile Dedicated Mentorship</span>
        <h2>
          {status === "active" && p.active
            ? `Your HPDM program${p.offer?.strategy ? `: ${p.offer.strategy}` : ""}`
            : open
              ? "Your HPDM program"
              : "A mentorship program planned around you"}
        </h2>
        {open ? (
          <>
            <span className="mtp-status">{status === "active" && !p.active ? "Paid time ended: pay the next month to continue" : HPDM_STATUS[status]}</span>
            {status !== "active" && <Progress status={status} />}
          </>
        ) : (
          <p>
            Tell the owners about your trading, your time and your goals. With their experts and mentors, they choose the
            strategy you'll learn, the mentor to teach you and how long your program runs.
          </p>
        )}
      </header>

      {home.isMentor && <p className="mt-note">Mentors can't join HPDM as students. Your HPDM students appear under Teaching in your mentorship panel.</p>}

      {!open && !home.isMentor && (
        <>
          {status === "declined" && (
            <>
              <p className="mt-note">The owners couldn't offer you a program: {p.declineReason}</p>
              <RefundCard program={p} onDone={reload} />
            </>
          )}
          {status === "withdrawn" && p.refund && <RefundCard program={p} onDone={reload} />}
          {["withdrawn", "cancelled", "ended"].includes(status) && (
            <p className="mt-note">Your last HPDM request was {HPDM_STATUS[status].toLowerCase()}{p.endedReason ? `: ${p.endedReason}` : "."}</p>
          )}
          <div className="mtp-intro">
            <section className="mtl-section" aria-labelledby="hp-how-title">
              <div className="mtl-section-head">
                <span className="mx-eyebrow">How it works</span>
                <h3 id="hp-how-title">Four steps to your first class</h3>
              </div>
              <ol className="mtl-steps">
                {[
                  [ClipboardList, "Request and assessment", `Fill in the form below and pay the ${usd(home.hpdm.assessmentUsd)} assessment fee in Bitcoin.`],
                  [UserRound, "Owners' review", "The owners plan your program with their experts and mentors, and email you when your offer is ready."],
                  [FileSignature, "Plan and sign", "Accept the offer, agree your weekly plan with your mentor, and both sign the teach-only agreement."],
                  [CalendarDays, "Learn month by month", "Pay each month only through this site. Your assessment fee is taken off the first month."],
                ].map(([icon, title, text], i) => (
                  <li key={title}>
                    <span className="mtl-step-num" aria-hidden="true">{i + 1}</span>
                    {React.createElement(icon, { size: 18, "aria-hidden": true, className: "mtl-step-icon" })}
                    <strong>{title}</strong>
                    <p>{text}</p>
                  </li>
                ))}
              </ol>
            </section>
            <aside className="mt-card mtp-premium-card mtp-price-card" aria-label="HPDM price">
              <h3><Crown size={18} aria-hidden="true" /> Price</h3>
              <div className="mtl-price">
                <span className="mtl-price-from">From</span> <strong>{usd(home.hpdm.minMonthlyUsd)}</strong> <span className="mtl-price-per">a month</span>
              </div>
              <ul className="mtl-features">
                <li><Check size={16} aria-hidden="true" /><span>{usd(home.hpdm.assessmentUsd)} assessment fee, taken off your first month</span></li>
                <li><Check size={16} aria-hidden="true" /><span>Refunded in full if you're not offered a program, or you turn the offer down or withdraw before your first month</span></li>
                <li><Check size={16} aria-hidden="true" /><span>Your referral discount applies to the monthly price</span></li>
                <li><Check size={16} aria-hidden="true" /><span>No entry requirements. For adults aged {home.hpdm.minAge} and over</span></li>
              </ul>
              <p className="mt-muted">Education only. Your program sets learning goals and promises no profits.</p>
            </aside>
          </div>
          <ModeratorNotice />
          {!refundPending && <RequestForm home={home} onDone={reload} />}
        </>
      )}

      {status === "requested" && (
        <>
          <InvoiceBox home={home} invoice={home.invoice} createUrl={`/api/mentorship/hpdm/${p.id}/assessment-invoice`} title="Pay the assessment fee" onPaid={reload}>
            <p>Your request is saved. Pay the {usd(home.hpdm.assessmentUsd)} assessment fee and the owners will start reviewing it. If they can't offer you a program, it's refunded.</p>
          </InvoiceBox>
          {!home.invoice && (
            <button type="button" className="mx-btn mx-btn-secondary mt-gap" disabled={cancel.busy} onClick={() => window.confirm("Cancel this request?") && cancel.run(`/api/mentorship/hpdm/${p.id}/cancel`, {})}>
              Cancel request
            </button>
          )}
          {cancel.error && <p className="mt-error" role="alert">{cancel.error}</p>}
        </>
      )}

      {status === "review" && (
        <section className="mt-card">
          <h3><Clock size={18} aria-hidden="true" /> Under review</h3>
          <p>Your assessment fee is paid. The owners are reviewing your request with their mentors. We'll email you when your offer is ready.</p>
        </section>
      )}

      {status === "offered" && (
        <>
          <OfferCard offer={p.offer} />
          <AcceptOffer home={home} program={p} onDone={reload} />
        </>
      )}

      {status === "planning" && (
        <>
          <OfferCard offer={p.offer} />
          <section className="mt-card">
            <h3><ClipboardList size={18} aria-hidden="true" /> {p.offer.mentor?.name} is building your plan</h3>
            {p.changeRequest && <p className="mt-quote">You asked: {p.changeRequest.note}</p>}
            <p>Your weekly classes, live sessions and course outline will appear here for you to review.</p>
            <WithdrawButton program={p} onDone={reload} />
          </section>
        </>
      )}

      {status === "proposed" && (
        <>
          <PlanReview program={p} books={books} onDone={reload} />
          <WithdrawButton program={p} onDone={reload} />
        </>
      )}

      {status === "signing" && (
        <>
          <ContractCard contract={p.contract} who="student" expectedName={p.form.fullName} signUrl={`/api/mentorship/hpdm/${p.id}/sign`} onDone={reload} />
          <section className="mt-card">
            <h3>Your first month</h3>
            <MonthBreakdown next={home.nextMonth} />
            <p className="mt-muted">You can pay once you and your mentor have both signed.</p>
          </section>
          <WithdrawButton program={p} onDone={reload} />
        </>
      )}

      {status === "awaiting-payment" && (
        <>
          <section className="mt-card">
            <h3><ShieldCheck size={18} aria-hidden="true" /> Agreement signed by you and your mentor</h3>
            <WeeklyPlan sessions={p.plan.sessions} timezone={p.availability.timezone} />
          </section>
          <InvoiceBox home={home} invoice={home.invoice} createUrl={`/api/mentorship/hpdm/${p.id}/month-invoice`} title="Pay your first month" onPaid={reload}>
            <MonthBreakdown next={home.nextMonth} />
          </InvoiceBox>
          {!home.invoice && <WithdrawButton program={p} onDone={reload} />}
        </>
      )}

      {status === "active" && <ActiveProgram home={home} program={p} books={books} onChange={reload} />}
    </div>
  );
}

// ---------- Mentor ----------
export function HpdmTeachingList({ title = "HPDM students" }) {
  const { loading, data } = useLoad("/api/mentorship/teaching/hpdm");
  if (loading || !data?.programs?.length) return null;
  return (
    <section className="mt-card mt-card-accent" aria-label="HPDM students">
      <h3><Crown size={18} aria-hidden="true" /> {title}</h3>
      <ul className="mt-list">
        {data.programs.map((p) => (
          <li key={p.id}>
            <Link to={`${PANEL.teaching}/hpdm/${p.id}`}>{p.student.name}</Link>
            <span className="mt-muted">{p.status === "active" && !p.active ? "Lapsed" : HPDM_MENTOR_STATUS[p.status] || p.status}{p.program.strategy ? ` · ${p.program.strategy}` : ""}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

const HPDM_MENTOR_STATUS = {
  offered: "Offered: waiting for the student to accept",
  planning: "Needs a plan",
  proposed: "Plan with the student",
  signing: "Agreement to sign",
  "awaiting-payment": "Waiting for the student's first payment",
  active: "Active",
  ended: "Ended",
};

export function HpdmTeachingProgram() {
  const { id } = useParams();
  const { books } = useCatalog();
  const { loading, error, data, status, reload } = useLoad(`/api/mentorship/teaching/hpdm/${id}`);
  const back = <Link to={PANEL.teaching} className="mt-back"><ArrowLeft size={16} aria-hidden="true" /> Teaching</Link>;
  if (loading) return <AppLoader label="Loading student..." compact />;
  if (status === 403) return <Navigate to={PANEL.home} replace />;
  if (error) return <div className="mt-page">{back}<p className="mt-error" role="alert">{error}</p></div>;
  const p = data.program;
  const f = p.profile;
  const tz = p.availability?.timezone;
  const rows = [
    ["Age", f.age], ["Country", f.country], ["Time zone", f.timezone], ["Language", f.language], ["Day", f.wakeTime && `${f.wakeTime}–${f.sleepTime}`],
    ["Study time", f.hoursPerWeek], ["Experience", f.experience], ["Years trading", f.yearsTrading], ["Style", f.tradingStyle],
    ["Markets", f.markets?.join(", ")], ["Platforms", f.platforms], ["Learned from", f.previousLearning],
  ].filter(([, v]) => v !== undefined && v !== null && v !== "");
  return (
    <div className="mt-page">
      {back}
      <header className="mt-head">
        <span className="mx-eyebrow">HPDM student</span>
        <h2>{p.student.name}</h2>
        <p>{p.status === "active" && !p.active ? "Lapsed" : HPDM_MENTOR_STATUS[p.status]}{p.endsAt ? ` · paid until ${fmtDate(p.endsAt)}` : ""}</p>
      </header>

      <section className="mt-card">
        <h3><Crown size={18} aria-hidden="true" /> Program</h3>
        <div className="mt-overview">
          <div className="mt-stat"><small>Strategy</small><b>{p.program.strategy}</b></div>
          <div className="mt-stat"><small>Length</small><b>{p.program.months} month{p.program.months === 1 ? "" : "s"}</b></div>
        </div>
        <h4 className="mt-subhead">Learning goals</h4>
        <p className="hp-pre">{p.program.goals}</p>
        <p className="mt-muted">The owners pay you directly for HPDM teaching, as agreed with them. Students' payments aren't shown here.</p>
      </section>

      <section className="mt-card">
        <h3><UserRound size={18} aria-hidden="true" /> Learning profile</h3>
        <dl className="hp-dl">
          {rows.map(([k, v]) => <React.Fragment key={k}><dt>{k}</dt><dd>{v}</dd></React.Fragment>)}
        </dl>
        <h4 className="mt-subhead">Goal</h4>
        <p className="hp-pre">{f.goal}</p>
        <h4 className="mt-subhead">Aim</h4>
        <p className="hp-pre">{f.aim}</p>
      </section>

      {p.status === "offered" && <p className="mt-note">The student hasn't accepted the offer yet. Once they do, they'll give their free times and you can build the plan.</p>}

      {["planning", "proposed"].includes(p.status) && (
        <>
          {p.status === "proposed" && <p className="mt-note">Version {p.plan.version} is with the student. You can still change it until they agree.</p>}
          <PlanBuilder key={p.plan?.version || 0} enrolment={p} books={books} onSaved={reload} planPath={`/api/mentorship/teaching/hpdm/${p.id}/plan`} />
        </>
      )}

      {p.status === "signing" && (
        <ContractCard contract={p.contract} who="mentor" expectedName={p.you.name} signUrl={`/api/mentorship/teaching/hpdm/${p.id}/sign`} onDone={reload} />
      )}

      {["signing", "awaiting-payment", "active", "ended"].includes(p.status) && p.plan?.sessions?.length > 0 && (
        <section className="mt-card">
          <h3><CalendarDays size={18} aria-hidden="true" /> Agreed plan</h3>
          {tz && <SessionCalendar sessions={p.plan.sessions} timezone={tz} localZone={localTimeZone()} days={14} />}
          <WeeklyPlan sessions={p.plan.sessions} timezone={tz} />
          <h4 className="mt-subhead">Course outline</h4>
          <OutlineList outline={p.plan.outline} books={books} />
        </section>
      )}
      {p.student?.id && <StudentJournal studentId={p.student.id} />}
    </div>
  );
}

// ---------- Owners ----------
const ADMIN_TABS = [["open", "Open"], ["review", "To review"], ["declined", "Declined"], ["active", "Active"], ["", "All"]];

export function AdminHpdm() {
  const [status, setStatus] = useState("open");
  const { loading, error, data } = useLoad(`/api/mentorship/admin/hpdm${status ? `?status=${status}` : ""}`);
  return (
    <div className="mt-page mt-admin">
      <header className="mt-head">
        <span className="mx-eyebrow">Mentorship</span>
        <h2>HPDM requests</h2>
        <p>
          Review each paid request with your mentors, then send an offer (strategy, mentor, length and monthly price) or decline
          it. Declined requests are refunded in Bitcoin from the owners' wallet; record the transaction here. Mentors never see
          prices or payments.
        </p>
      </header>
      <div className="mt-tabs" role="tablist">
        {ADMIN_TABS.map(([id, label]) => (
          <button key={id || "all"} type="button" role="tab" aria-selected={status === id} className={status === id ? "on" : ""} onClick={() => setStatus(id)}>{label}</button>
        ))}
      </div>
      {error && <p className="mt-error" role="alert">{error}</p>}
      {loading && <AppLoader label="Loading..." compact />}
      {data && (data.programs.length ? (
        <div className="mt-table-wrap">
          <table className="mt-table mt-queue">
            <thead><tr><th>Student</th><th>Status</th><th>Mentor</th><th>Program</th><th>Sent</th><th /></tr></thead>
            <tbody>
              {data.programs.map((p) => (
                <tr key={p.id}>
                  <td data-label="Student">{p.name}<div className="mt-muted">{p.student?.email} · {p.country}</div></td>
                  <td data-label="Status">
                    <span className={`mt-pill ${p.active ? "good" : ""}`}>{p.status === "active" && !p.active ? "Lapsed" : HPDM_STATUS[p.status]}</span>
                    {p.refundDue && <div className="mt-error-inline">Refund due</div>}
                  </td>
                  <td data-label="Mentor">{p.mentor?.name || "–"}</td>
                  <td data-label="Program">{p.monthlyUsd ? `${usd(p.monthlyUsd)}/month · ${p.monthsPaid}/${p.months} paid` : "–"}</td>
                  <td data-label="Sent">{fmtDate(p.createdAt)}</td>
                  <td data-label=""><Link to={`/admin/hpdm/${p.id}`} className="mx-btn mx-btn-secondary mt-btn-sm">Open</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="mt-empty">No HPDM requests here.</p>
      ))}
    </div>
  );
}

function OfferForm({ data, mentors, act }) {
  const r = data.program.review || {};
  const [o, setO] = useState({
    mentorId: r.mentor ? String(r.mentor) : "", strategy: r.strategy || "", goals: r.goals || "", message: r.message || "",
    months: r.months || 3, monthlyUsd: r.monthlyUsd || data.limits.minMonthlyUsd,
  });
  const set = (patch) => setO((x) => ({ ...x, ...patch }));
  const first = Math.max(0, Number(o.monthlyUsd) - data.limits.assessmentUsd);
  return (
    <section className="mt-card mt-form" aria-label="Offer">
      <h3>{r.offeredAt ? "Change the offer" : "Send an offer"}</h3>
      <div className="mt-grid-2">
        <Field id="hp-o-mentor" label="Mentor" hint="Agree it with the mentor first.">
          <select id="hp-o-mentor" value={o.mentorId} onChange={(e) => set({ mentorId: e.target.value })}>
            <option value="">Choose a mentor...</option>
            {mentors.map((m) => <option key={m.id} value={m.id}>{m.name}{m.hpdmStudents ? ` (${m.hpdmStudents} HPDM)` : ""}</option>)}
          </select>
        </Field>
        <Field id="hp-o-strategy" label="Strategy to learn">
          <input id="hp-o-strategy" type="text" maxLength={300} value={o.strategy} onChange={(e) => set({ strategy: e.target.value })} />
        </Field>
        <Field id="hp-o-months" label="Program length (months)">
          <input id="hp-o-months" type="number" min="1" max={data.limits.maxMonths} value={o.months} onChange={(e) => set({ months: e.target.value })} />
        </Field>
        <Field id="hp-o-price" label="Monthly price (USD)" hint={`From ${usd(data.limits.minMonthlyUsd)}. Before any referral discount.`}>
          <input id="hp-o-price" type="number" min={data.limits.minMonthlyUsd} step="100" value={o.monthlyUsd} onChange={(e) => set({ monthlyUsd: e.target.value })} />
        </Field>
      </div>
      <Field id="hp-o-goals" label="Learning goals" hint="What the student will learn. Never promise profits or income.">
        <textarea id="hp-o-goals" rows={4} maxLength={2000} value={o.goals} onChange={(e) => set({ goals: e.target.value })} />
      </Field>
      <Field id="hp-o-msg" label="Message to the student" optional>
        <textarea id="hp-o-msg" rows={3} maxLength={2000} value={o.message} onChange={(e) => set({ message: e.target.value })} />
      </Field>
      <p className="mt-muted">First month: {usd(first)} after the {usd(data.limits.assessmentUsd)} advance; then {usd(Number(o.monthlyUsd) || 0)} a month, less the student's referral discount. The student is emailed.</p>
      <div className="mt-actions">
        <button type="button" className="mx-btn mx-btn-primary" disabled={act.busy || !o.mentorId} onClick={() => act.run(`/api/mentorship/admin/hpdm/${data.program.id}/offer`, { ...o, months: Number(o.months), monthlyUsd: Number(o.monthlyUsd) })}>
          {r.offeredAt ? "Update offer" : "Send offer"}
        </button>
      </div>
    </section>
  );
}

export function AdminHpdmProgram() {
  const { id } = useParams();
  const { loading, error, data, reload } = useLoad(`/api/mentorship/admin/hpdm/${id}`);
  const mentorsLoad = useLoad("/api/mentorship/admin/hpdm-mentors");
  const act = useAction(reload);
  const [notes, setNotes] = useState(null);
  const [reason, setReason] = useState("");
  const [txid, setTxid] = useState("");
  const back = <Link to="/admin/hpdm" className="mt-back"><ArrowLeft size={16} aria-hidden="true" /> HPDM requests</Link>;
  if (loading) return <AppLoader label="Loading..." compact />;
  if (error) return <div className="mt-page">{back}<p className="mt-error" role="alert">{error}</p></div>;
  const p = data.program;
  const f = p.form || {};
  const r = p.review || {};
  const rows = [
    ["Age", p.age], ["Date of birth", f.dateOfBirth && new Date(f.dateOfBirth).toLocaleDateString([], { timeZone: "UTC" })], ["Country", f.country],
    ["Time zone", f.timezone], ["Language", f.language], ["Wake / sleep", `${f.wakeTime}–${f.sleepTime}`], ["Study time", f.hoursPerWeek],
    ["Experience", f.experience], ["Years trading", f.yearsTrading], ["Style", f.tradingStyle], ["Markets", f.markets?.join(", ")], ["Platforms", f.platforms],
    ["Year 1 result", f.results?.year1], ["Year 2 result", f.results?.year2], ["Year 3 result", f.results?.year3], ["Planned capital", f.capital],
    ["Learned from", f.previousLearning],
  ].filter(([, v]) => v !== undefined && v !== null && v !== "");
  const canDecide = ["review", "offered"].includes(p.status);

  return (
    <div className="mt-page mt-admin">
      {back}
      <header className="mt-head">
        <span className="mx-eyebrow">HPDM request</span>
        <h2>{f.fullName}</h2>
        <p>{p.student?.email} · {HPDM_STATUS[p.status]}{p.assessmentPaidAt ? ` · fee paid ${fmtDate(p.assessmentPaidAt)}` : ""}</p>
      </header>
      {act.error && <p className="mt-error" role="alert">{act.error}</p>}

      <section className="mt-card">
        <h3>Request form</h3>
        <dl className="hp-dl">{rows.map(([k, v]) => <React.Fragment key={k}><dt>{k}</dt><dd>{v}</dd></React.Fragment>)}</dl>
        <h4 className="mt-subhead">Goal</h4><p className="hp-pre">{f.goal}</p>
        <h4 className="mt-subhead">Aim</h4><p className="hp-pre">{f.aim}</p>
        {f.notes && <><h4 className="mt-subhead">Notes</h4><p className="hp-pre">{f.notes}</p></>}
      </section>

      <section className="mt-card mt-form">
        <h3>Private notes</h3>
        <p className="mt-muted">Only the owners see these: not the student or the mentor.</p>
        <textarea aria-label="Private notes" rows={4} maxLength={4000} value={notes ?? r.privateNotes ?? ""} onChange={(e) => setNotes(e.target.value)} />
        <div className="mt-actions">
          <button type="button" className="mx-btn mx-btn-secondary" disabled={act.busy || notes === null} onClick={async () => { await act.run(`/api/mentorship/admin/hpdm/${p.id}/notes`, { privateNotes: notes }, { method: "put" }); setNotes(null); }}>Save notes</button>
        </div>
      </section>

      {p.status === "requested" && <p className="mt-note">The assessment fee isn't paid yet. You can send an offer once it is.</p>}

      {r.offeredAt && (
        <section className="mt-card">
          <h3>Current offer</h3>
          <p>{r.strategy} · {r.months} month{r.months === 1 ? "" : "s"} at {usd(r.monthlyUsd)} · mentor {p.mentor?.name}. Sent {fmtDateTime(r.offeredAt)} by {p.offeredBy?.name}.</p>
          <p className="mt-muted">Months paid: {p.monthsPaid} of {r.months}{p.endsAt ? ` · paid until ${fmtDate(p.endsAt)}` : ""}</p>
        </section>
      )}

      {canDecide && mentorsLoad.data && <OfferForm data={data} mentors={mentorsLoad.data.mentors} act={act} />}

      {canDecide && (
        <section className="mt-card mt-form">
          <h3>Decline</h3>
          <p className="mt-muted">The student sees the reason, and the {usd(data.limits.assessmentUsd)} fee becomes a refund due.</p>
          <textarea aria-label="Reason for declining" rows={2} maxLength={1000} value={reason} onChange={(e) => setReason(e.target.value)} />
          <div className="mt-actions">
            <button type="button" className="mx-btn mx-btn-secondary" disabled={act.busy || reason.trim().length < 10} onClick={() => window.confirm("Decline this request and owe a refund?") && act.run(`/api/mentorship/admin/hpdm/${p.id}/decline`, { reason })}>Decline request</button>
          </div>
        </section>
      )}

      {p.refund?.due && (
        <section className="mt-card mt-form">
          <h3>Refund</h3>
          {p.refund.refundedAt ? (
            <p>Refunded {fmtDateTime(p.refund.refundedAt)} by {p.refundedBy?.name}. Transaction: <code className="hp-code">{p.refund.txid}</code></p>
          ) : p.refund.address ? (
            <>
              <p>Send {usd(data.limits.assessmentUsd)} worth of Bitcoin to <code className="hp-code">{p.refund.address}</code>, then record the transaction ID.</p>
              <input type="text" aria-label="Refund transaction ID" maxLength={64} value={txid} onChange={(e) => setTxid(e.target.value.trim())} spellCheck={false} />
              <div className="mt-actions">
                <button type="button" className="mx-btn mx-btn-primary" disabled={act.busy || txid.length !== 64} onClick={() => act.run(`/api/mentorship/admin/hpdm/${p.id}/refunded`, { txid })}>Mark refunded</button>
              </div>
            </>
          ) : (
            <p className="mt-muted">Waiting for the student to give a refund address.</p>
          )}
        </section>
      )}

      {OPEN.includes(p.status) && p.status !== "requested" && (
        <EndProgram id={p.id} act={act} />
      )}

      {p.availability?.slots?.length > 0 && (
        <section className="mt-card">
          <h3>Times and plan</h3>
          <p className="mt-muted">{p.availability.timezone}: {p.availability.slots.map((s) => `${DAYS[s.day]} ${s.from}–${s.to}`).join(", ")}</p>
          {p.plan?.sessions?.length > 0 && <WeeklyPlan sessions={p.plan.sessions} timezone={p.availability.timezone} />}
        </section>
      )}

      {(p.contract?.student?.signedAt || p.contract?.mentor?.signedAt) && (
        <section className="mt-card">
          <h3>Agreement (version {data.contract.version})</h3>
          <p>Student: {data.contract.student.signature ? `signed as "${data.contract.student.signature.name}" ${fmtDateTime(data.contract.student.signature.signedAt)}` : "not signed"}</p>
          <p>Mentor: {data.contract.mentor.signature ? `signed as "${data.contract.mentor.signature.name}" ${fmtDateTime(data.contract.mentor.signature.signedAt)}` : "not signed"}</p>
        </section>
      )}

      <section className="mt-card">
        <h3>Invoices</h3>
        {data.invoices.length ? (
          <ul className="mt-list">
            {data.invoices.map((i) => (
              <li key={i.id}>{i.label}: {usd(i.priceUsd)}{i.discountPct ? ` (${i.discountPct}% referral discount)` : ""} · {i.status}{i.paidAt ? ` ${fmtDate(i.paidAt)}` : ""}</li>
            ))}
          </ul>
        ) : <p className="mt-muted">No invoices yet.</p>}
      </section>

      <section className="mt-card">
        <h3>History</h3>
        <ul className="mt-list">
          {data.log.map((l, i) => <li key={i}><span>{l.reason || l.action}</span><span className="mt-muted">{l.actorName} · {fmtDateTime(l.at)}</span></li>)}
        </ul>
      </section>
    </div>
  );
}

function EndProgram({ id, act }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  if (!open) return <button type="button" className="mx-btn mx-btn-secondary mt-gap" onClick={() => setOpen(true)}>End program</button>;
  return (
    <section className="mt-card mt-form">
      <h3>End this program</h3>
      <p className="mt-muted">For example, when a rule is broken or the mentor stops. Then assign a new mentor or refund unused time, as the terms promise.</p>
      <textarea aria-label="Reason for ending" rows={2} maxLength={1000} value={reason} onChange={(e) => setReason(e.target.value)} />
      <div className="mt-actions">
        <button type="button" className="mx-btn mx-btn-primary" disabled={act.busy || reason.trim().length < 10} onClick={() => act.run(`/api/mentorship/admin/hpdm/${id}/end`, { reason })}>End program</button>
        <button type="button" className="mx-btn mx-btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
      </div>
    </section>
  );
}
