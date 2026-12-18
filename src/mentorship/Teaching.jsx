// src/mentorship/Teaching.jsx
// The mentor's panel: overview and student places, assigned students, trade courses (each
// student's outline), live sessions, and the plan builder that fits a student's free times.
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowLeft, BookOpen, CalendarDays, Check, ClipboardList, Home, LayoutDashboard, Plus, Radio, Trash2, User, UsersRound, X } from "lucide-react";
import api from "../utils/axiosInstance";
import AppLoader from "../components/AppLoader";
import { useCatalog } from "../learn/books";
import { OutlineList, SessionKind, WeeklyPlan } from "./shared";
import { DAYS, MENTORSHIP_STATUS, durationLabel, endTime, errText, fmtClock, fmtDate, fmtSession, localTimeZone, pct, toMinutes, upcomingSessions } from "./format";
import { HpdmTeachingList } from "./Hpdm";
import { PANEL } from "./summary";
import StudentJournal from "./StudentJournal";
import "./mentorship.css";

const NEEDS_YOU = ["requested", "planning"];
const OPEN = ["requested", "planning", "proposed", "awaiting-payment", "active"];
const LENGTHS = [30, 45, 60, 90, 120, 180, 240];
// A family shares one place; mentors see it under its host's name.
const whoOf = (e) => (e.group === "family" ? `${e.student?.name}'s family` : e.student?.name);

function StudentTable({ list, family = false }) {
  return (
    <div className="mt-table-wrap">
      <table className="mt-table mt-queue">
        <thead><tr><th>{family ? "Family" : "Student"}</th>{family && <th>Members</th>}<th>Status</th><th>Plan</th><th>Ends</th><th /></tr></thead>
        <tbody>
          {list.map((e) => (
            <tr key={e.id}>
              <td>{whoOf(e)}</td>
              {family && <td>{[e.student?.name, ...(e.familyMembers || []).map((m) => m.name)].join(", ")}</td>}
              <td><StatusPill status={e.status} active={e.active} /></td>
              <td>{e.planLabel}</td>
              <td>{e.endsAt ? fmtDate(e.endsAt) : "–"}</td>
              <td><Link to={`${PANEL.teaching}/${e.id}`} className="mx-btn mx-btn-secondary mt-btn-sm">Open</Link></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function useTeaching() {
  const [state, setState] = useState({ loading: true, error: "", data: null, forbidden: false });
  const load = useCallback(async () => {
    try {
      const res = await api.get("/api/mentorship/teaching");
      setState({ loading: false, error: "", data: res.data, forbidden: false });
    } catch (err) {
      setState({ loading: false, error: errText(err, "We couldn't load your teaching panel."), data: null, forbidden: err?.response?.status === 403 });
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  return { ...state, reload: load };
}

function StatusPill({ status, active }) {
  const tone = status === "requested" || status === "planning" ? "warn" : status === "active" && active ? "good" : "";
  return <span className={`mt-pill ${tone}`}>{status === "active" && !active ? "Lapsed" : MENTORSHIP_STATUS[status]?.replace("your plan", "the plan") || status}</span>;
}

// ---------- Settings ----------
function PlacesSettings({ settings, taken, onSaved }) {
  const [capacity, setCapacity] = useState(settings.capacity);
  const [accepting, setAccepting] = useState(settings.accepting);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const save = async () => {
    setBusy(true);
    setMsg("");
    try {
      await api.put("/api/mentorship/teaching/settings", { capacity: Number(capacity), accepting });
      setMsg("Saved.");
      onSaved();
    } catch (err) {
      setMsg(errText(err, "That didn't save."));
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="mt-card" aria-labelledby="mt-places-title">
      <h3 id="mt-places-title"><UsersRound size={18} aria-hidden="true" /> Student places</h3>
      <p>{taken} of {settings.capacity} places taken. Requests, plans in progress and active students all use a place.</p>
      <div className="mt-row">
        <label className="mt-inline">
          <span>Places</span>
          <input type="number" min="1" max="30" value={capacity} onChange={(e) => setCapacity(e.target.value)} className="mt-num" />
        </label>
        <label className="mt-accept">
          <input type="checkbox" checked={accepting} onChange={(e) => setAccepting(e.target.checked)} />
          <span>Taking new students</span>
        </label>
        <button type="button" className="mx-btn mx-btn-secondary mt-btn-sm" onClick={save} disabled={busy}>Save</button>
      </div>
      {msg && <p className="mt-muted" role="status">{msg}</p>}
    </section>
  );
}

// ---------- Live sessions across students ----------
function AllSessions({ enrolments, kind, empty }) {
  const local = localTimeZone();
  const list = useMemo(
    () =>
      enrolments
        .filter((e) => e.status === "active" && e.active)
        .flatMap((e) =>
          upcomingSessions(e.plan.sessions.filter((s) => !kind || s.kind === kind), e.availability.timezone, { days: 14 }).map((s) => ({
            ...s,
            student: whoOf(e),
            id: e.id,
          }))
        )
        .sort((a, b) => a.at - b.at),
    [enrolments, kind]
  );
  if (!list.length) return <p className="mt-empty">{empty}</p>;
  return (
    <ul className="mt-calendar">
      {list.map((s) => (
        <li key={`${s.id}-${s.at.getTime()}`} className={s.kind === "live" ? "live" : ""}>
          <time dateTime={s.at.toISOString()}>
            <strong>{fmtSession(s.at, local)}–{fmtClock(s.endsAt, local)}</strong>
            <span className="mt-muted">Your time ({local})</span>
          </time>
          <div>
            <SessionKind kind={s.kind} />
            {s.topic && <span className="mt-calendar-topic">{s.topic}</span>}
            <Link to={`${PANEL.teaching}/${s.id}`} className="mt-muted">with {s.student}</Link>
          </div>
        </li>
      ))}
    </ul>
  );
}

const TABS = [
  ["overview", "Overview", <LayoutDashboard size={15} aria-hidden="true" />],
  ["students", "Students", <UsersRound size={15} aria-hidden="true" />],
  ["courses", "Trade courses", <BookOpen size={15} aria-hidden="true" />],
  ["live", "Live sessions", <Radio size={15} aria-hidden="true" />],
];

export function TeachingPanel() {
  const { loading, error, data, forbidden, reload } = useTeaching();
  const { books } = useCatalog();
  const [tab, setTab] = useState("overview");
  if (loading) return <AppLoader label="Loading your teaching panel..." compact />;
  if (forbidden) return <Navigate to={PANEL.home} replace />;
  if (error) {
    return (
      <div className="mt-page">
        <p className="mt-error" role="alert">{error}</p>
        <button type="button" className="mx-btn mx-btn-secondary" onClick={reload}>Try again</button>
      </div>
    );
  }
  const list = data.enrolments;
  const needs = list.filter((e) => NEEDS_YOU.includes(e.status));
  const active = list.filter((e) => e.status === "active" && e.active);

  return (
    <div className="mt-page">
      <header className="mt-head">
        <span className="mx-eyebrow">MetaTrader X Mentorship</span>
        <h2>Teaching</h2>
        {data.settings.suspended && <p className="mt-error">Your mentor role is suspended while the owners review it. You can't accept students or change plans.</p>}
      </header>

      <div className="mt-tabs" role="tablist" aria-label="Teaching panel">
        {TABS.map(([id, label, icon]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? "on" : ""} onClick={() => setTab(id)}>
            {icon} {label}
            {id === "students" && needs.length > 0 && <span className="mt-count">{needs.length}</span>}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <>
          <div className="mt-overview">
            <div className="mt-stat"><small>Active students</small><b>{active.length}</b></div>
            <div className="mt-stat"><small>Waiting on you</small><b>{needs.length}</b></div>
            <div className="mt-stat"><small>Places taken</small><b>{data.seatsTaken} / {data.settings.capacity}</b></div>
            <div className="mt-stat"><small>Sessions this week</small><b>{active.reduce((n, e) => n + e.plan.sessions.length, 0)}</b></div>
          </div>
          {needs.length > 0 && (
            <section className="mt-card mt-card-accent">
              <h3>Waiting on you</h3>
              <ul className="mt-list">
                {needs.map((e) => (
                  <li key={e.id}>
                    <Link to={`${PANEL.teaching}/${e.id}`}>{whoOf(e)}</Link>
                    <span className="mt-muted">{e.status === "requested" ? "New request" : e.changeRequest ? "Asked for plan changes" : "Needs a plan"} · {e.planLabel}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section className="mt-card">
            <h3><CalendarDays size={18} aria-hidden="true" /> Your next two weeks</h3>
            <AllSessions enrolments={list} empty="No sessions booked yet." />
          </section>
          <HpdmTeachingList />
          <PlacesSettings settings={data.settings} taken={data.seatsTaken} onSaved={reload} />
        </>
      )}

      {tab === "students" && (
        <>
          <section className="mt-card">
            <h3><User size={18} aria-hidden="true" /> Single students</h3>
            {list.some((e) => e.group !== "family") ? (
              <StudentTable list={list.filter((e) => e.group !== "family")} />
            ) : (
              <p className="mt-empty">No single students yet. Students who meet the requirements can choose you from the mentor list.</p>
            )}
          </section>
          <section className="mt-card">
            <h3><Home size={18} aria-hidden="true" /> Family students</h3>
            <p className="mt-muted">Each family takes one student place. You teach every member together, with one plan and a family group chat.</p>
            {list.some((e) => e.group === "family") ? (
              <StudentTable list={list.filter((e) => e.group === "family")} family />
            ) : (
              <p className="mt-empty">No families yet.</p>
            )}
          </section>
          <HpdmTeachingList title="High profile students" />
        </>
      )}

      {tab === "courses" && (
        <>
          {active.length ? (
            active.map((e) => (
              <section key={e.id} className="mt-card">
                <div className="mt-card-head">
                  <h3><ClipboardList size={18} aria-hidden="true" /> {whoOf(e)}</h3>
                  <Link to={`${PANEL.teaching}/${e.id}`} className="mx-btn mx-btn-secondary mt-btn-sm">Open</Link>
                </div>
                <OutlineList outline={e.plan.outline} books={books} />
              </section>
            ))
          ) : (
            <p className="mt-empty">Course outlines for your active students appear here.</p>
          )}
          <p className="mt-note">Uploading class PDFs and recorded lessons is coming next. Until then, link Academy books to each outline topic.</p>
        </>
      )}

      {tab === "live" && (
        <section className="mt-card">
          <h3><Radio size={18} aria-hidden="true" /> Live sessions</h3>
          <AllSessions enrolments={list} kind="live" empty="No live sessions in the next two weeks." />
          <p className="mt-note">
            The in-site live session room is coming next. Teach only through this site: never share personal contact details,
            ask students for money, or trade for them.
          </p>
        </section>
      )}
    </div>
  );
}

// ---------- One student ----------
const fits = (s, slots) => {
  const start = toMinutes(s.start);
  return start != null && slots.some((slot) => slot.day === Number(s.day) && start >= toMinutes(slot.from) && start + Number(s.minutes) <= toMinutes(slot.to));
};

export function PlanBuilder({ enrolment, books, onSaved, planPath }) {
  const slots = enrolment.availability.slots;
  const firstSlot = slots[0];
  const [sessions, setSessions] = useState(
    enrolment.plan?.sessions?.length ? enrolment.plan.sessions : [{ day: firstSlot.day, start: firstSlot.from, minutes: 60, kind: "class", topic: "" }]
  );
  const [outline, setOutline] = useState(enrolment.plan?.outline?.length ? enrolment.plan.outline : [{ title: "", detail: "", bookId: "" }]);
  const [note, setNote] = useState(enrolment.plan?.note || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const published = books.filter((b) => b.published);

  const setSession = (i, patch) => setSessions((list) => list.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const setTopic = (i, patch) => setOutline((list) => list.map((o, j) => (j === i ? { ...o, ...patch } : o)));
  const allFit = sessions.every((s) => fits(s, slots));

  const send = async () => {
    setBusy(true);
    setError("");
    try {
      await api.post(planPath || `/api/mentorship/teaching/enrolments/${enrolment.id}/plan`, {
        sessions: sessions.map((s) => ({ ...s, day: Number(s.day), minutes: Number(s.minutes) })),
        outline: outline.filter((o) => o.title.trim()),
        note,
      });
      onSaved();
    } catch (err) {
      setError(errText(err, "The plan wasn't sent. Please check it and try again."));
      setBusy(false);
    }
  };

  return (
    <section className="mt-card mt-form" aria-labelledby="mt-builder-title">
      <h3 id="mt-builder-title"><ClipboardList size={18} aria-hidden="true" /> {enrolment.plan?.version ? "Update the plan" : "Build the plan"}</h3>
      {enrolment.changeRequest && <p className="mt-quote">The student asked: {enrolment.changeRequest.note}</p>}

      <div className="mt-field">
        <span className="mt-label-text">The student is free ({enrolment.availability.timezone})</span>
        <ul className="mt-tags">
          {slots.map((s, i) => <li key={i}>{DAYS[s.day]} {s.from}–{s.to}</li>)}
        </ul>
      </div>

      <fieldset className="mt-field">
        <legend>Weekly sessions</legend>
        <p className="mt-hint">Times are in the student's time zone and must fit inside the times above.</p>
        <ul className="mt-sessions">
          {sessions.map((s, i) => (
            <li key={i} className={fits(s, slots) ? "" : "bad"}>
              <select aria-label={`Session ${i + 1} day`} value={s.day} onChange={(e) => setSession(i, { day: Number(e.target.value) })}>
                {[...new Set(slots.map((x) => x.day))].sort().map((d) => <option key={d} value={d}>{DAYS[d]}</option>)}
              </select>
              <input type="time" aria-label={`Session ${i + 1} start`} step="900" value={s.start} onChange={(e) => setSession(i, { start: e.target.value })} />
              <select aria-label={`Session ${i + 1} length`} value={s.minutes} onChange={(e) => setSession(i, { minutes: Number(e.target.value) })}>
                {LENGTHS.map((m) => <option key={m} value={m}>{durationLabel(m)}</option>)}
              </select>
              <select aria-label={`Session ${i + 1} type`} value={s.kind} onChange={(e) => setSession(i, { kind: e.target.value })}>
                <option value="class">Trade class</option>
                <option value="live">Live session</option>
              </select>
              <input type="text" aria-label={`Session ${i + 1} topic`} placeholder="Topic" maxLength={200} value={s.topic} onChange={(e) => setSession(i, { topic: e.target.value })} />
              <button type="button" className="mt-icon" aria-label={`Remove session ${i + 1}`} onClick={() => setSessions((l) => l.filter((_, j) => j !== i))} disabled={sessions.length === 1}>
                <Trash2 size={15} aria-hidden="true" />
              </button>
              {!fits(s, slots) && <span className="mt-error-inline">Ends {endTime(s.start, s.minutes)}: outside the student's free time</span>}
            </li>
          ))}
        </ul>
        {sessions.length < 14 && (
          <button type="button" className="mx-btn mx-btn-secondary mt-btn-sm" onClick={() => setSessions((l) => [...l, { day: firstSlot.day, start: firstSlot.from, minutes: 60, kind: "live", topic: "" }])}>
            <Plus size={15} aria-hidden="true" /> Add a session
          </button>
        )}
      </fieldset>

      <fieldset className="mt-field">
        <legend>Course outline</legend>
        <ol className="mt-outline-edit">
          {outline.map((o, i) => (
            <li key={i}>
              <input type="text" aria-label={`Topic ${i + 1} title`} placeholder="Topic" maxLength={200} value={o.title} onChange={(e) => setTopic(i, { title: e.target.value })} />
              <select aria-label={`Topic ${i + 1} book`} value={o.bookId || ""} onChange={(e) => setTopic(i, { bookId: e.target.value })}>
                <option value="">No book</option>
                {published.map((b) => <option key={b.id} value={b.id}>Book {b.number}: {b.title}</option>)}
              </select>
              <button type="button" className="mt-icon" aria-label={`Remove topic ${i + 1}`} onClick={() => setOutline((l) => l.filter((_, j) => j !== i))} disabled={outline.length === 1}>
                <Trash2 size={15} aria-hidden="true" />
              </button>
              <textarea aria-label={`Topic ${i + 1} details`} rows={2} placeholder="What you'll cover (optional)" maxLength={1000} value={o.detail || ""} onChange={(e) => setTopic(i, { detail: e.target.value })} />
            </li>
          ))}
        </ol>
        {outline.length < 30 && (
          <button type="button" className="mx-btn mx-btn-secondary mt-btn-sm" onClick={() => setOutline((l) => [...l, { title: "", detail: "", bookId: "" }])}>
            <Plus size={15} aria-hidden="true" /> Add a topic
          </button>
        )}
      </fieldset>

      <div className="mt-field">
        <label htmlFor="mt-plan-note">A note to the student <span className="mt-optional">(optional)</span></label>
        <textarea id="mt-plan-note" rows={3} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} />
      </div>

      {error && <p className="mt-error" role="alert">{error}</p>}
      <div className="mt-actions">
        <button type="button" className="mx-btn mx-btn-primary" onClick={send} disabled={busy || !allFit || !outline.some((o) => o.title.trim())}>
          {busy ? "Sending..." : "Send plan to student"}
        </button>
      </div>
    </section>
  );
}

export function TeachingStudent() {
  const { id } = useParams();
  const { books } = useCatalog();
  const [state, setState] = useState({ loading: true, error: "", data: null });
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await api.get(`/api/mentorship/teaching/enrolments/${id}`);
      setState({ loading: false, error: "", data: res.data });
    } catch (err) {
      setState({ loading: false, error: errText(err, "We couldn't load this student."), data: null });
    }
  }, [id]);
  useEffect(() => {
    load();
  }, [load]);

  const act = async (path, body = {}) => {
    setBusy(true);
    setActionError("");
    try {
      await api.post(`/api/mentorship/teaching/enrolments/${id}/${path}`, body);
      setDeclining(false);
      await load();
    } catch (err) {
      setActionError(errText(err, "That didn't work. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  const back = <Link to={PANEL.teaching} className="mt-back"><ArrowLeft size={16} aria-hidden="true" /> Teaching</Link>;
  if (state.loading) return <AppLoader label="Loading student..." compact />;
  if (state.error) return <div className="mt-page">{back}<p className="mt-error" role="alert">{state.error}</p></div>;

  const { enrolment: e, practice, books: reading, familyMembers = [] } = state.data;
  const tz = e.availability.timezone;
  return (
    <div className="mt-page">
      {back}
      <header className="mt-head">
        <span className="mx-eyebrow">Student</span>
        <h2>{whoOf(e)}</h2>
        <p><StatusPill status={e.status} active={e.active} /> · {e.planLabel}{e.endsAt ? ` · until ${fmtDate(e.endsAt)}` : ""}</p>
      </header>

      <div className="mt-overview">
        <div className="mt-stat"><small>Practice trades closed</small><b>{practice.trades}</b></div>
        <div className="mt-stat"><small>Practice win rate</small><b>{pct(practice.winRate, 0)}</b></div>
        <div className="mt-stat"><small>Last practice trade</small><b>{practice.lastTradeAt ? fmtDate(practice.lastTradeAt) : "–"}</b></div>
        <div className="mt-stat"><small>Tracks 1–{reading.tracks} books</small><b>{reading.finished} / {reading.required}</b></div>
      </div>

      {e.group === "family" && (
        <section className="mt-card">
          <h3><Home size={18} aria-hidden="true" /> Family members</h3>
          <p className="mt-muted">{e.student.name} hosts and pays for this family. The figures above are the host's; each member's are below. Open a member's journal to see their practice trades.</p>
          {familyMembers.length ? (
            <div className="mt-table-wrap">
              <table className="mt-table">
                <thead><tr><th>Member</th><th>Practice trades</th><th>Win rate</th><th>Joined</th></tr></thead>
                <tbody>
                  {familyMembers.map((m) => (
                    <tr key={m.id}>
                      <td>{m.name} <span className="mt-muted">@{m.username}</span></td>
                      <td>{m.practice?.trades ?? 0}</td>
                      <td>{pct(m.practice?.winRate, 0)}</td>
                      <td>{fmtDate(m.joinedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="mt-empty">No one has joined the family yet.</p>
          )}
        </section>
      )}

      {e.studentNote && (
        <section className="mt-card">
          <h3>What they want to work on</h3>
          <p className="mt-quote">{e.studentNote}</p>
        </section>
      )}

      {e.status === "requested" && (
        <section className="mt-card mt-card-accent">
          <h3>New request</h3>
          <p>Accept to build a plan around the times they're free ({tz}): {e.availability.slots.map((s) => `${DAYS[s.day]} ${s.from}–${s.to}`).join(", ")}.</p>
          {actionError && <p className="mt-error" role="alert">{actionError}</p>}
          {declining ? (
            <div className="mt-form">
              <div className="mt-field">
                <label htmlFor="mt-decline">Reason (the student sees this)</label>
                <textarea id="mt-decline" rows={2} maxLength={1000} value={reason} onChange={(ev) => setReason(ev.target.value)} />
              </div>
              <div className="mt-actions">
                <button type="button" className="mx-btn mx-btn-primary" onClick={() => act("decline", { reason })} disabled={busy || reason.trim().length < 10}>Decline request</button>
                <button type="button" className="mx-btn mx-btn-secondary" onClick={() => setDeclining(false)}>Back</button>
              </div>
            </div>
          ) : (
            <div className="mt-actions">
              <button type="button" className="mx-btn mx-btn-primary" onClick={() => act("accept")} disabled={busy}><Check size={16} aria-hidden="true" /> Accept</button>
              <button type="button" className="mx-btn mx-btn-secondary" onClick={() => setDeclining(true)}><X size={16} aria-hidden="true" /> Decline</button>
            </div>
          )}
        </section>
      )}

      {["planning", "proposed"].includes(e.status) && (
        <>
          {e.status === "proposed" && <p className="mt-note">Version {e.plan.version} is with the student. You can still change it until they agree.</p>}
          <PlanBuilder key={e.plan?.version || 0} enrolment={e} books={books} onSaved={load} />
        </>
      )}

      {["awaiting-payment", "active", "ended"].includes(e.status) && e.plan?.sessions?.length > 0 && (
        <section className="mt-card">
          <h3><CalendarDays size={18} aria-hidden="true" /> Agreed plan</h3>
          {e.status === "awaiting-payment" && <p className="mt-muted">The student agreed on {fmtDate(e.agreedAt)}. It starts once they pay.</p>}
          <WeeklyPlan sessions={e.plan.sessions} timezone={tz} />
          <h4 className="mt-subhead">Course outline</h4>
          <OutlineList outline={e.plan.outline} books={books} />
        </section>
      )}
      {!OPEN.includes(e.status) && e.status !== "ended" && <p className="mt-muted">This request is {e.status}.</p>}
      {e.student?.id && e.status !== "requested" && <StudentJournal studentId={e.student.id} />}
      {e.status !== "requested" && familyMembers.map((m) => (
        <section key={m.id} aria-label={`${m.name}'s journal`}>
          <h3 className="mt-subhead">{m.name}'s journal</h3>
          <StudentJournal studentId={m.id} />
        </section>
      ))}
    </div>
  );
}
