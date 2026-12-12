// src/mentorship/Mentorship.jsx
// The mentorship program for members: the mentor directory, applying to mentor, and
// connecting a read-only exchange account to prove a real-money record.
import React, { useCallback, useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Crown,
  GraduationCap,
  KeyRound,
  Link2,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Unplug,
  UserCheck,
  UsersRound,
} from "lucide-react";
import api from "../utils/axiosInstance";
import AppLoader from "../components/AppLoader";
import { ChecksTable, MentorAvatar, MentorFilters, RecordLabel, ReviewNote, ShowMoreMentors, StandardsList, StatTiles, TradingStyle } from "./shared";
import useMentorFinder from "./useMentorFinder";
import { EXCHANGE_LABELS, STATUS_LABELS, errText, fmtDate, fmtDateTime } from "./format";
import "./mentorship.css";

const OPEN = ["submitted", "interview"];

function useMentorship() {
  const [state, setState] = useState({ loading: true, error: "", me: null, mentors: [], standards: null });
  const load = useCallback(async () => {
    try {
      const [me, mentors, standards] = await Promise.all([
        api.get("/api/mentorship/me"),
        api.get("/api/mentorship/mentors"),
        api.get("/api/mentorship/standards"),
      ]);
      setState({ loading: false, error: "", me: me.data, mentors: mentors.data.mentors, standards: standards.data.standards });
    } catch (err) {
      setState((s) => ({ ...s, loading: false, error: errText(err, "We couldn't load the mentorship program. Please try again.") }));
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  return { ...state, reload: load };
}

function RulesList({ rules }) {
  if (!rules?.points?.length) return null;
  return (
    <ol className="mt-rules">
      {rules.points.map((p) => (
        <li key={p}>{p}</li>
      ))}
    </ol>
  );
}

// ---------- Real-money record ----------
const KEY_STEPS = {
  binance: [
    "In Binance, open Account → API Management and create a new API key (system generated).",
    "Leave only \"Enable Reading\" ticked. Don't tick trading, futures, margin, transfers or withdrawals.",
    "Leave IP access unrestricted, or we can't read it. A reading-only key can't move or trade anything.",
  ],
  bybit: [
    "In Bybit, open Account → API and create a new system-generated key.",
    "Choose \"Read-Only\" and tick the read permissions for Contract / Unified Trading and Assets.",
    "Without an IP restriction, Bybit keys expire after about 3 months; connect a new key when it does.",
  ],
};

function ConnectForm({ onDone }) {
  const [exchange, setExchange] = useState("binance");
  const [apiKey, setApiKey] = useState("");
  const [apiSecret, setApiSecret] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [storesKeys, setStoresKeys] = useState(true);

  useEffect(() => {
    api.get("/api/mentorship/record/exchanges").then((r) => setStoresKeys(r.data.storesKeys)).catch(() => {});
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.post("/api/mentorship/record/connect", { exchange, apiKey, apiSecret });
      setApiKey("");
      setApiSecret("");
      onDone();
    } catch (err) {
      setError(errText(err, "We couldn't read the record. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="mt-connect" onSubmit={submit} autoComplete="off">
      <fieldset className="mt-segmented" aria-label="Exchange">
        {Object.entries(EXCHANGE_LABELS).map(([id, label]) => (
          <label key={id} className={exchange === id ? "on" : ""}>
            <input type="radio" name="exchange" value={id} checked={exchange === id} onChange={() => setExchange(id)} />
            {label}
          </label>
        ))}
      </fieldset>
      <p className="mt-muted">
        {exchange === "binance" ? "Binance USDⓈ-M futures" : "Bybit USDT perpetuals"}: we read the last 90 days of closed
        positions, fees, funding and transfers. Spot trades aren't included.
      </p>
      <ol className="mt-steps">
        {KEY_STEPS[exchange].map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
      <div className="mt-field">
        <label htmlFor="mt-key">API key</label>
        <input id="mt-key" value={apiKey} onChange={(e) => setApiKey(e.target.value)} spellCheck="false" autoComplete="off" required />
      </div>
      <div className="mt-field">
        <label htmlFor="mt-secret">API secret</label>
        <input id="mt-secret" type="password" value={apiSecret} onChange={(e) => setApiSecret(e.target.value)} autoComplete="new-password" required />
      </div>
      <p className="mt-note">
        <ShieldAlert size={15} aria-hidden="true" />
        <span>
          Keys that can trade, transfer or withdraw are refused. Never give a key like that to anyone, and never share
          keys in messages.{" "}
          {storesKeys
            ? "Your read-only key is stored encrypted so your record can be re-checked, and you can disconnect it at any time."
            : "Your key is used once for this check and not stored."}
        </span>
      </p>
      {error && <p className="mt-error" role="alert">{error}</p>}
      <button type="submit" className="mx-btn mx-btn-primary" disabled={busy || !apiKey || !apiSecret}>
        <Link2 size={16} aria-hidden="true" /> {busy ? "Reading your record..." : "Connect and check my record"}
      </button>
    </form>
  );
}

function RecordPanel({ record, onChange }) {
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [replacing, setReplacing] = useState(false);

  const act = async (what) => {
    if (what === "disconnect" && !window.confirm("Disconnect your exchange account? Your stored key is deleted and your record stops counting as verified.")) return;
    setBusy(what);
    setError("");
    try {
      await api.post(`/api/mentorship/record/${what}`, {});
      onChange();
    } catch (err) {
      setError(errText(err, "That didn't work. Please try again."));
    } finally {
      setBusy("");
    }
  };

  if (!record?.connected || replacing) {
    return (
      <section className="mt-card" aria-labelledby="mt-record-title">
        <h3 id="mt-record-title"><KeyRound size={18} aria-hidden="true" /> Real-money trading record</h3>
        {record?.checks?.length > 0 && !replacing && (
          <p className="mt-muted">Your exchange account is disconnected. Your last check was on {fmtDate(record.checkedAt)}.</p>
        )}
        <p>
          Connect a read-only API key from the exchange you trade on. We measure your record against the mentor standards.
          The site never holds or moves your money.
        </p>
        <ConnectForm onDone={() => { setReplacing(false); onChange(); }} />
        {replacing && (
          <button type="button" className="mx-btn mx-btn-secondary mt-gap" onClick={() => setReplacing(false)}>Cancel</button>
        )}
      </section>
    );
  }

  return (
    <section className="mt-card" aria-labelledby="mt-record-title">
      <div className="mt-card-head">
        <h3 id="mt-record-title"><KeyRound size={18} aria-hidden="true" /> Real-money trading record</h3>
        <span className={`mt-pill ${record.passed ? "good" : "warn"}`}>{record.passed ? "Meets the standards" : "Doesn't meet the standards yet"}</span>
      </div>
      <p className="mt-muted">
        {EXCHANGE_LABELS[record.source] || record.source} key ending {record.keyHint} · checked {fmtDateTime(record.checkedAt)}
      </p>
      <StatTiles stats={record.stats} />
      <ChecksTable checks={record.checks} />
      {error && <p className="mt-error" role="alert">{error}</p>}
      <div className="mt-actions">
        <button type="button" className="mx-btn mx-btn-secondary" onClick={() => act("recheck")} disabled={Boolean(busy)}>
          <RefreshCw size={15} aria-hidden="true" /> {busy === "recheck" ? "Checking..." : "Check again"}
        </button>
        <button type="button" className="mx-btn mx-btn-secondary" onClick={() => setReplacing(true)} disabled={Boolean(busy)}>
          <KeyRound size={15} aria-hidden="true" /> Use a different key
        </button>
        <button type="button" className="mx-btn mx-btn-secondary mt-danger" onClick={() => act("disconnect")} disabled={Boolean(busy)}>
          <Unplug size={15} aria-hidden="true" /> {busy === "disconnect" ? "Disconnecting..." : "Disconnect"}
        </button>
      </div>
    </section>
  );
}

// ---------- Directory ----------
function MentorCard({ mentor }) {
  // On phones the card starts short (name, labels, style); the rest opens on request.
  const [open, setOpen] = useState(false);
  return (
    <article className={`mt-mentor ${open ? "open" : ""}`}>
      <div className="mt-mentor-top">
        <MentorAvatar name={mentor.name} photo={mentor.photo} large />
        <div>
          <h4>{mentor.name}</h4>
          {mentor.experienceYears != null && <span className="mt-muted">{mentor.experienceYears} years trading</span>}
        </div>
      </div>
      <span className="mt-label-row">
        <RecordLabel level={mentor.recordLevel} verified={mentor.recordVerified} compact />
        {mentor.identityVerified && (
          <span className="mt-label identity" title="The owners confirmed who this mentor is before appointing them">
            <UserCheck size={13} aria-hidden="true" /> Identity checked
          </span>
        )}
      </span>
      {mentor.markets?.length > 0 && (
        <ul className="mt-tags">
          {mentor.markets.map((m) => <li key={m}>{m}</li>)}
        </ul>
      )}
      <TradingStyle text={mentor.tradingStyle} />
      <div className="mt-mentor-more" id={`mt-more-${mentor.id}`}>
        {mentor.stats ? (
          <>
            <StatTiles stats={mentor.stats} />
            <ReviewNote review={mentor.review} />
          </>
        ) : (
          <p className="mt-muted">No trading record has been checked for this mentor yet. The owners hired them and checked who they are.</p>
        )}
      </div>
      <button type="button" className="mt-link-btn mt-mentor-toggle" aria-expanded={open} aria-controls={`mt-more-${mentor.id}`} onClick={() => setOpen((o) => !o)}>
        {open ? "Hide trading record" : mentor.stats ? "View trading record" : "More about this mentor"}
      </button>
    </article>
  );
}

function MentorDirectory({ mentors }) {
  const finder = useMentorFinder(mentors);
  return (
    <section aria-labelledby="mt-dir-title">
      <h3 id="mt-dir-title" className="mt-section-title">Mentors</h3>
      {mentors.length ? (
        <>
          <MentorFilters finder={finder} idPrefix="dir" />
          <div className="mt-mentors">
            {finder.shown.map((m) => <MentorCard key={m.id} mentor={m} />)}
          </div>
          <ShowMoreMentors finder={finder} />
        </>
      ) : (
        <p className="mt-empty">No mentors have been appointed yet.</p>
      )}
    </section>
  );
}

// ---------- The mentor's own card details: trading style, markets, experience ----------
function MentorProfile({ profile, markets, onDone }) {
  const empty = !profile?.tradingStyle;
  const [editing, setEditing] = useState(empty);
  const [form, setForm] = useState(() => ({
    tradingStyle: profile?.tradingStyle || "",
    markets: profile?.markets || [],
    experienceYears: profile?.experienceYears ?? "",
  }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const toggleMarket = (m) =>
    setForm((f) => ({ ...f, markets: f.markets.includes(m) ? f.markets.filter((x) => x !== m) : [...f.markets, m] }));

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.put("/api/mentorship/profile", { ...form, experienceYears: form.experienceYears === "" ? "" : Number(form.experienceYears) });
      setBusy(false);
      setEditing(false);
      onDone();
    } catch (err) {
      setError(errText(err, "We couldn't save your profile. Please try again."));
      setBusy(false);
    }
  };

  return (
    <section className="mt-card" aria-labelledby="mt-profile-title">
      <div className="mt-card-head">
        <h3 id="mt-profile-title"><UserCheck size={18} aria-hidden="true" /> Your mentor profile</h3>
        {!editing && (
          <button type="button" className="mx-btn mx-btn-secondary" onClick={() => setEditing(true)}>Edit</button>
        )}
      </div>
      {!editing ? (
        <>
          <p className="mt-muted">Students read this on your card before they choose a mentor.</p>
          {profile.experienceYears != null && <span className="mt-muted">{profile.experienceYears} years trading</span>}
          {profile.markets?.length > 0 && (
            <ul className="mt-tags">
              {profile.markets.map((m) => <li key={m}>{m}</li>)}
            </ul>
          )}
          <TradingStyle text={profile.tradingStyle} />
        </>
      ) : (
        <form className="mt-form" onSubmit={save}>
          <p className={empty ? "mt-error" : "mt-muted"}>
            {empty
              ? "Students can't see your trading style yet. Describe how you trade so they know what they'll be learning with you."
              : "Students read this on your card before they choose a mentor."}
          </p>
          <div className="mt-field mt-field-short">
            <label htmlFor="mp-years">Years of trading experience</label>
            <input id="mp-years" type="number" min="0" max="60" inputMode="numeric" value={form.experienceYears} onChange={(e) => setForm((f) => ({ ...f, experienceYears: e.target.value }))} required />
          </div>
          <fieldset className="mt-field">
            <legend>Markets you teach</legend>
            <div className="mt-chips">
              {markets.map((m) => (
                <label key={m} className={form.markets.includes(m) ? "on" : ""}>
                  <input type="checkbox" checked={form.markets.includes(m)} onChange={() => toggleMarket(m)} />
                  {m}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="mt-field">
            <label htmlFor="mp-style">Your trading style</label>
            <p className="mt-hint">
              Scalping, day trading or swing trading; your timeframes, setups and how you manage risk. No links, contact
              details or social handles: students contact you only on the site.
            </p>
            <textarea id="mp-style" rows={5} maxLength={1000} value={form.tradingStyle} onChange={(e) => setForm((f) => ({ ...f, tradingStyle: e.target.value }))} required />
            <span className="mt-hint">
              {form.tradingStyle.trim().length < 30 ? `${30 - form.tradingStyle.trim().length} more characters needed` : `${form.tradingStyle.length}/1000`}
            </span>
          </div>
          {error && <p className="mt-error" role="alert">{error}</p>}
          <div className="mt-actions">
            <button type="submit" className="mx-btn mx-btn-primary" disabled={busy || !form.markets.length || form.tradingStyle.trim().length < 30}>
              {busy ? "Saving..." : "Save profile"}
            </button>
            {!empty && (
              <button type="button" className="mx-btn mx-btn-secondary" disabled={busy} onClick={() => setEditing(false)}>Cancel</button>
            )}
          </div>
        </form>
      )}
    </section>
  );
}

// ---------- Staff added by the owners: accept the rules ----------
function AcceptRules({ rules, onDone }) {
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      await api.post("/api/mentorship/rules/accept", { acceptRules: true });
      onDone();
    } catch (err) {
      setError(errText(err, "That didn't work. Please try again."));
      setBusy(false);
    }
  };
  return (
    <section className="mt-card mt-rules-box" aria-labelledby="mt-accept-title">
      <h3 id="mt-accept-title"><ShieldCheck size={18} aria-hidden="true" /> Accept the mentorship rules</h3>
      <p>The owners added you as a mentor. Students can choose you once you've read and accepted the program rules.</p>
      <RulesList rules={rules} />
      <label className="mt-accept">
        <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} />
        <span>I've read these rules and agree to follow them as a mentor.</span>
      </label>
      {error && <p className="mt-error" role="alert">{error}</p>}
      <button type="button" className="mx-btn mx-btn-primary" disabled={!accepted || busy} onClick={submit}>
        {busy ? "Saving..." : "Accept and start taking students"}
      </button>
    </section>
  );
}

// ---------- Application status ----------
function ApplicationCard({ application, onChange }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const withdraw = async () => {
    if (!window.confirm("Withdraw your mentor application?")) return;
    setBusy(true);
    try {
      await api.post("/api/mentorship/applications/withdraw", {});
      onChange();
    } catch (err) {
      setError(errText(err, "That didn't work. Please try again."));
      setBusy(false);
    }
  };
  const steps = [
    ["Applied", true],
    ["Record checked", application.record.connected || application.record.checks.length > 0],
    ["Interview", application.status === "interview" || application.status === "appointed"],
    ["Identity checked", application.identityVerified],
    ["Decision", ["appointed", "rejected"].includes(application.status)],
  ];
  return (
    <section className="mt-card" aria-labelledby="mt-app-title">
      <div className="mt-card-head">
        <h3 id="mt-app-title"><UserCheck size={18} aria-hidden="true" /> Your mentor application</h3>
        <span className={`mt-pill ${application.status === "rejected" ? "warn" : ""}`}>{STATUS_LABELS[application.status]}</span>
      </div>
      <p className="mt-muted">Submitted {fmtDate(application.submittedAt)}</p>
      <ol className="mt-progress">
        {steps.map(([label, done]) => (
          <li key={label} className={done ? "done" : ""}>{label}</li>
        ))}
      </ol>
      {application.status === "rejected" ? (
        <>
          <p><strong>The owners' reason:</strong> {application.decision?.reason}</p>
          <Link to="/dashboard/mentorship/apply" className="mx-btn mx-btn-primary">Apply again</Link>
        </>
      ) : (
        <>
          <p>
            The owners review every application, interview candidates and check identity themselves before appointing anyone.
            {!application.record.connected && " Connecting your exchange record below gives them your measured results."}
          </p>
          {error && <p className="mt-error" role="alert">{error}</p>}
          <button type="button" className="mx-btn mx-btn-secondary" onClick={withdraw} disabled={busy}>Withdraw application</button>
        </>
      )}
    </section>
  );
}

// ---------- Pages ----------
export function MentorshipHome() {
  const { loading, error, me, mentors, standards, reload } = useMentorship();
  if (loading) return <AppLoader label="Loading mentorship..." compact />;
  if (error) {
    return (
      <div className="mt-page">
        <p className="mt-error" role="alert">{error}</p>
        <button type="button" className="mx-btn mx-btn-secondary" onClick={reload}>Try again</button>
      </div>
    );
  }

  const app = me.application;
  const isMentor = me.role === "mentor";
  const openApp = app && OPEN.includes(app.status);

  return (
    <div className="mt-page">
      <header className="mt-head">
        <span className="mx-eyebrow">MetaTrader X Mentorship</span>
        <h2>Learn from traders with a proven record</h2>
        <p>
          Mentors are hired by the owners, online or in person, and the owners check who every mentor is. Each mentor's label
          says who checked their trading record: the site, from their own exchange account, or the owners, from their
          statements. Mentorship is a learning program, not an investment program: it happens only on
          this site, and no one will ever ask you for money outside it.
        </p>
      </header>

      {isMentor && (
        <section className="mt-card mt-card-accent">
          <div className="mt-card-head">
            <h3><GraduationCap size={18} aria-hidden="true" /> You're a mentor</h3>
            <RecordLabel level={me.recordLevel} verified={me.verified} />
          </div>
          {me.suspended ? (
            <p className="mt-error">Your mentor role is suspended while the owners review it. Contact support if you have questions.</p>
          ) : (
            <p>
              {me.recordLevel === "exchange"
                ? "Students see your record as exchange-verified. Keep your exchange account connected: the label follows your latest check."
                : me.recordLevel === "reviewed"
                  ? "Students see the record the owners reviewed. Connect a read-only exchange account that meets the standards to show an exchange-verified record instead."
                  : "Students see \"Record not verified\". Connect a read-only exchange account below whenever you're ready; the owners can also review your statements with you."}
            </p>
          )}
          <p className="mt-muted">
            Students see your profile picture next to your name, so people who know you from YouTube or elsewhere can
            recognise you. <Link to="/dashboard/settings">Change your picture in Settings</Link>
          </p>
          <Link to="/dashboard/mentorship/teaching" className="mx-btn mx-btn-primary">
            Open your teaching panel <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </section>
      )}

      {isMentor && me.rulesPending && <AcceptRules rules={me.rules} onDone={reload} />}
      {isMentor && !me.suspended && me.profile && <MentorProfile profile={me.profile} markets={me.markets} onDone={reload} />}
      {!isMentor && app && <ApplicationCard application={app} onChange={reload} />}
      {(isMentor || openApp) && <RecordPanel record={app?.record} onChange={reload} />}

      {!isMentor && (!app || app.status === "withdrawn") && (
        <div className="mt-split">
          <section className="mt-card">
            <h3><GraduationCap size={18} aria-hidden="true" /> Become a mentor</h3>
            <p>
              Apply like a job: tell the owners about your trading and teaching, then connect a read-only Binance or Bybit
              account so they can see your real results. The standards:
            </p>
            <StandardsList standards={standards} />
            <Link to="/dashboard/mentorship/apply" className="mx-btn mx-btn-primary">
              Apply to mentor <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </section>
          <section className="mt-card">
            <h3><UsersRound size={18} aria-hidden="true" /> General mentorship</h3>
            <p>
              Choose a mentor and the times you're free. Your mentor builds a weekly plan of trade classes and live sessions
              around them; you agree it, then pay. Plans run 1 month ($300), 3 months ($750), 6 months ($1,200) or 1 year
              ($2,000).
            </p>
            <p className="mt-muted">To join, finish the Academy books in Tracks 1–4 and close 100 practice trades.</p>
            <Link to="/dashboard/mentorship/student" className="mx-btn mx-btn-primary">
              Student mentorship <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </section>
        </div>
      )}

      {!isMentor && app && app.status !== "withdrawn" && (
        <section className="mt-card">
          <h3><UsersRound size={18} aria-hidden="true" /> Study with a mentor</h3>
          <p>Choose a mentor and the times you're free, agree a weekly plan, then take classes and live sessions here.</p>
          <Link to="/dashboard/mentorship/student" className="mx-btn mx-btn-secondary">Student mentorship</Link>
        </section>
      )}

      {!isMentor && (
        <section className="mt-card" aria-labelledby="mt-hpdm-title">
          <h3 id="mt-hpdm-title"><Crown size={18} aria-hidden="true" /> High Profile Dedicated Mentorship (HPDM)</h3>
          <p>
            For dedicated students who want a program planned around them. Fill in a request form and pay a $2,000 assessment
            fee. The owners review it with their experts and mentors, then choose the strategy you'll learn, the mentor to teach
            you and how long your program runs. Programs start from $5,000 a month, and the assessment fee is taken off your
            first month. If the owners can't offer you a program, or you turn down the offer or withdraw before your first month is paid, the fee is refunded in full.
          </p>
          <p className="mt-muted">No Academy or practice requirements. You and your mentor both sign a teach-only, no-trading agreement before you start.</p>
          <Link to="/dashboard/mentorship/hpdm" className="mx-btn mx-btn-secondary">
            HPDM <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </section>
      )}

      <MentorDirectory mentors={mentors} />

      <section className="mt-card" aria-labelledby="mt-rules-title">
        <h3 id="mt-rules-title"><ShieldCheck size={18} aria-hidden="true" /> Program rules</h3>
        <RulesList rules={me.rules} />
        <p className="mt-muted">If a mentor breaks any of these rules, report them to support straight away.</p>
      </section>
    </div>
  );
}

export function MentorApply() {
  const navigate = useNavigate();
  const { loading, error: loadError, me } = useMentorship();
  const [form, setForm] = useState({ experienceYears: "", markets: [], tradingStyle: "", teachingExperience: "", statement: "", availability: "" });
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (loading) return <AppLoader label="Loading..." compact />;
  if (loadError) return <div className="mt-page"><p className="mt-error" role="alert">{loadError}</p></div>;
  if (me.role === "mentor" || (me.application && OPEN.includes(me.application.status))) {
    return <Navigate to="/dashboard/mentorship" replace />;
  }

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const toggleMarket = (m) =>
    setForm((f) => ({ ...f, markets: f.markets.includes(m) ? f.markets.filter((x) => x !== m) : [...f.markets, m] }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.post("/api/mentorship/applications", { ...form, experienceYears: form.experienceYears === "" ? "" : Number(form.experienceYears), acceptRules: accepted });
      navigate("/dashboard/mentorship");
    } catch (err) {
      setError(errText(err, "We couldn't send your application. Please try again."));
      setBusy(false);
    }
  };

  return (
    <div className="mt-page">
      <Link to="/dashboard/mentorship" className="mt-back"><ArrowLeft size={16} aria-hidden="true" /> Mentorship</Link>
      <header className="mt-head">
        <span className="mx-eyebrow">Mentor application</span>
        <h2>Apply to mentor</h2>
        <p>
          The owners read every application and interview the candidates they shortlist. After you apply, you can connect a
          read-only exchange account so they can see your real trading results.
        </p>
      </header>

      <form className="mt-card mt-form" onSubmit={submit}>
        <div className="mt-field mt-field-short">
          <label htmlFor="ap-years">Years of trading experience</label>
          <input id="ap-years" type="number" min="0" max="60" inputMode="numeric" value={form.experienceYears} onChange={set("experienceYears")} required />
        </div>

        <fieldset className="mt-field">
          <legend>Markets you trade</legend>
          <div className="mt-chips">
            {me.markets.map((m) => (
              <label key={m} className={form.markets.includes(m) ? "on" : ""}>
                <input type="checkbox" checked={form.markets.includes(m)} onChange={() => toggleMarket(m)} />
                {m}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="mt-field">
          <label htmlFor="ap-style">Your trading style</label>
          <p className="mt-hint">
            Timeframes, setups, how you manage risk. At least a few sentences. If you're appointed, students see this on
            your mentor card, so leave out links and contact details.
          </p>
          <textarea id="ap-style" rows={4} maxLength={1500} value={form.tradingStyle} onChange={set("tradingStyle")} required />
        </div>

        <div className="mt-field">
          <label htmlFor="ap-teach">Teaching or coaching experience <span className="mt-optional">(optional)</span></label>
          <textarea id="ap-teach" rows={3} maxLength={1500} value={form.teachingExperience} onChange={set("teachingExperience")} />
        </div>

        <div className="mt-field">
          <label htmlFor="ap-why">Why do you want to mentor?</label>
          <textarea id="ap-why" rows={5} maxLength={3000} value={form.statement} onChange={set("statement")} required />
          <span className="mt-hint">{form.statement.trim().length < 80 ? `${80 - form.statement.trim().length} more characters needed` : "Thanks"}</span>
        </div>

        <div className="mt-field">
          <label htmlFor="ap-avail">When are you available? <span className="mt-optional">(optional)</span></label>
          <input id="ap-avail" maxLength={500} value={form.availability} onChange={set("availability")} placeholder="e.g. weekday evenings and Saturdays, UTC" />
        </div>

        <section className="mt-rules-box" aria-labelledby="ap-rules">
          <h3 id="ap-rules">Mentorship rules</h3>
          <RulesList rules={me.rules} />
          <label className="mt-accept">
            <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} />
            <span>I've read these rules and agree to follow them as a mentor.</span>
          </label>
        </section>

        {error && <p className="mt-error" role="alert">{error}</p>}
        <div className="mt-actions">
          <button type="submit" className="mx-btn mx-btn-primary" disabled={busy || !accepted || !form.markets.length}>
            {busy ? "Sending..." : "Send application"}
          </button>
          <Link to="/dashboard/mentorship" className="mx-btn mx-btn-secondary">Cancel</Link>
        </div>
      </form>
    </div>
  );
}
