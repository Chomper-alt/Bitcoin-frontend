// src/mentorship/AdminMentors.jsx
// Owners' mentor hiring: the application queue, one application's review (interview, identity,
// appoint or reject) and the decision log. Every action records who did it and why.
import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Check, CircleAlert, RefreshCw } from "lucide-react";
import api from "../utils/axiosInstance";
import AppLoader from "../components/AppLoader";
import { ChecksTable, RecordLabel, StatTiles } from "./shared";
import { EXCHANGE_LABELS, STATUS_LABELS, errText, fmtDate, fmtDateTime } from "./format";
import "./mentorship.css";

const TABS = [
  ["", "In review"],
  ["appointed", "Appointed"],
  ["rejected", "Not accepted"],
  ["withdrawn", "Withdrawn"],
  ["log", "Decision log"],
];

const ACTION_LABELS = {
  interview: "Moved to interview",
  "identity-verified": "Identity checked",
  appoint: "Appointed",
  reject: "Not accepted",
  suspend: "Suspended",
  reinstate: "Reinstated",
  remove: "Removed as mentor",
  "record-connected": "Connected an exchange record",
  "record-rechecked": "Record re-checked",
  "record-disconnected": "Disconnected the exchange record",
  "student-request": "Student asked to join",
  "student-accepted": "Mentor accepted a student",
  "student-declined": "Mentor declined a student",
  "plan-proposed": "Plan proposed",
  "plan-changes": "Student asked for plan changes",
  "plan-agreed": "Plan agreed",
  "enrolment-paid": "Mentorship paid",
  "enrolment-cancelled": "Student cancelled",
  "enrolment-ended": "Mentorship ended",
};

const ENROLMENT_LABELS = {
  requested: "Requested",
  planning: "Planning",
  proposed: "Plan proposed",
  "awaiting-payment": "Awaiting payment",
  active: "Active",
  declined: "Declined",
  cancelled: "Cancelled",
  ended: "Ended",
};

/** Owners' view of every student–mentor pairing, with ending (for refunds or reassignment). */
export function AdminEnrolments() {
  const [status, setStatus] = useState("");
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [ending, setEnding] = useState(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setError("");
    api
      .get("/api/mentorship/admin/enrolments", { params: status ? { status } : {} })
      .then((r) => setRows(r.data.enrolments))
      .catch((err) => setError(errText(err, "Couldn't load. Please try again.")));
  }, [status]);
  useEffect(() => {
    setRows(null);
    load();
  }, [load]);

  const end = async () => {
    setBusy(true);
    try {
      await api.post(`/api/mentorship/admin/enrolments/${ending}/end`, { reason });
      setEnding(null);
      setReason("");
      load();
    } catch (err) {
      alert(errText(err, "That didn't work."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-page mt-admin">
      <header className="mt-head">
        <span className="mx-eyebrow">Mentorship</span>
        <h2>Students</h2>
        <p>
          Every student and mentor pairing. End a mentorship when a mentor stops mentoring or a rule is broken; then assign a
          new mentor or refund the unused time, as the student terms promise. Refunds are paid outside the app.
        </p>
      </header>
      <div className="mt-tabs" role="tablist">
        {[["", "All"], ["active", "Active"], ["awaiting-payment", "Awaiting payment"], ["requested", "Requested"], ["ended", "Ended"]].map(([id, label]) => (
          <button key={id || "all"} type="button" role="tab" aria-selected={status === id} className={status === id ? "on" : ""} onClick={() => setStatus(id)}>
            {label}
          </button>
        ))}
      </div>
      {error && <p className="mt-error" role="alert">{error}</p>}
      {!rows && !error && <AppLoader label="Loading..." compact />}
      {rows && (rows.length ? (
        <div className="mt-table-wrap">
          <table className="mt-table mt-queue">
            <thead><tr><th>Student</th><th>Mentor</th><th>Status</th><th>Plan</th><th>Period</th><th /></tr></thead>
            <tbody>
              {rows.map((e) => (
                <tr key={e.id}>
                  <td>{e.student?.name}<div className="mt-muted">{e.student?.email}</div></td>
                  <td>{e.mentor?.name}</td>
                  <td><span className={`mt-pill ${e.active ? "good" : ""}`}>{e.status === "active" && !e.active ? "Lapsed" : ENROLMENT_LABELS[e.status]}</span></td>
                  <td>{e.planLabel}{e.sessions ? ` · ${e.sessions}/week` : ""}</td>
                  <td>{e.startsAt ? `${fmtDate(e.startsAt)} – ${fmtDate(e.endsAt)}` : "–"}</td>
                  <td>
                    {["requested", "planning", "proposed", "awaiting-payment", "active"].includes(e.status) && (
                      <button type="button" className="mx-btn mx-btn-secondary mt-btn-sm" onClick={() => setEnding(e.id)}>End</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="mt-empty">No students here.</p>
      ))}
      {ending && (
        <section className="mt-card mt-form" aria-labelledby="mt-end-title">
          <h3 id="mt-end-title">End this mentorship</h3>
          <div className="mt-field">
            <label htmlFor="mt-end-reason">Reason (recorded in the decision log)</label>
            <textarea id="mt-end-reason" rows={2} value={reason} onChange={(ev) => setReason(ev.target.value)} />
          </div>
          <div className="mt-actions">
            <button type="button" className="mx-btn mx-btn-primary" onClick={end} disabled={busy || reason.trim().length < 10}>End mentorship</button>
            <button type="button" className="mx-btn mx-btn-secondary" onClick={() => setEnding(null)}>Cancel</button>
          </div>
        </section>
      )}
    </div>
  );
}

function LogList({ entries }) {
  if (!entries?.length) return <p className="mt-empty">Nothing recorded yet.</p>;
  return (
    <ol className="mt-log">
      {entries.map((e) => (
        <li key={e._id}>
          <div>
            <strong>{ACTION_LABELS[e.action] || e.action}</strong>
            {e.override && <span className="mt-pill warn">Override</span>}
            <span className="mt-muted"> · {e.targetName}{e.actorName && e.actorName !== e.targetName ? `, by ${e.actorName}` : ""}</span>
          </div>
          {e.reason && <p>{e.reason}</p>}
          <time className="mt-muted" dateTime={e.at}>{fmtDateTime(e.at)}</time>
        </li>
      ))}
    </ol>
  );
}

/** Can the server reach Binance and Bybit from where its requests go out (directly or via the relay)? */
function ExchangeAccess() {
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await api.get("/api/mentorship/admin/exchange-check");
      setResult(res.data);
    } catch (err) {
      setError(errText(err, "The check didn't run. Please try again."));
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="mt-card" aria-labelledby="mt-access-title">
      <div className="mt-card-head">
        <h3 id="mt-access-title">Exchange access</h3>
        <button type="button" className="mx-btn mx-btn-secondary mt-btn-sm" onClick={run} disabled={busy}>
          <RefreshCw size={15} aria-hidden="true" /> {busy ? "Checking..." : "Check now"}
        </button>
      </div>
      <p className="mt-muted">
        Binance and Bybit refuse some server locations. This checks whether record checks can reach them, without using
        anyone's key.
      </p>
      {error && <p className="mt-error" role="alert">{error}</p>}
      {result && (
        <>
          <p>
            Requests go {result.via === "relay" ? <>through the exchange relay (<code>{result.relayUrl}</code>)</> : "straight from the main server (no relay set up)"}.
          </p>
          <ul className="mt-checklist">
            {result.results.map((r) => (
              <li key={r.exchange}>
                {r.ok ? <Check size={16} aria-hidden="true" /> : <CircleAlert size={16} aria-hidden="true" className="mt-bad" />}
                <span><strong>{r.exchange}:</strong> {r.message}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

export function AdminMentorQueue() {
  const [tab, setTab] = useState("");
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    setRows(null);
    setError("");
    const req = tab === "log" ? api.get("/api/mentorship/admin/log") : api.get("/api/mentorship/admin/applications", { params: tab ? { status: tab } : {} });
    req
      .then((r) => alive && setRows(tab === "log" ? r.data.log : r.data.applications))
      .catch((err) => alive && setError(errText(err, "Couldn't load. Please try again.")));
    return () => {
      alive = false;
    };
  }, [tab]);

  return (
    <div className="mt-page mt-admin">
      <header className="mt-head">
        <span className="mx-eyebrow">Mentorship</span>
        <h2>Mentor hiring</h2>
        <p>
          Review applications, interview candidates and check their identity yourselves, then appoint or decline. Appointing
          someone whose real-money record hasn't passed is allowed with a reason; students then see "Record not verified".
        </p>
      </header>

      <ExchangeAccess />

      <div className="mt-tabs" role="tablist">
        {TABS.map(([id, label]) => (
          <button key={id || "open"} type="button" role="tab" aria-selected={tab === id} className={tab === id ? "on" : ""} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>

      {error && <p className="mt-error" role="alert">{error}</p>}
      {!rows && !error && <AppLoader label="Loading..." compact />}
      {rows && tab === "log" && <LogList entries={rows} />}
      {rows && tab !== "log" && (rows.length ? (
        <div className="mt-table-wrap">
          <table className="mt-table mt-queue">
            <thead>
              <tr>
                <th>Applicant</th>
                <th>Applied</th>
                <th>Experience</th>
                <th>Record</th>
                <th>Identity</th>
                <th>Status</th>
                <th aria-label="Open" />
              </tr>
            </thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id}>
                  <td>
                    <strong>{a.applicant?.name || "Unknown"}</strong>
                    <span className="mt-muted mt-block">{a.applicant?.email}</span>
                  </td>
                  <td>{fmtDate(a.submittedAt)}</td>
                  <td>
                    {a.experienceYears} yrs
                    <span className="mt-muted mt-block">{a.markets.join(", ")}</span>
                  </td>
                  <td>
                    {a.recordPassed ? (
                      <span className="mt-pill good">Passed</span>
                    ) : a.recordConnected ? (
                      <span className="mt-pill warn">Not passed</span>
                    ) : (
                      <span className="mt-pill">Not connected</span>
                    )}
                  </td>
                  <td>{a.identityVerified ? <span className="mt-pill good">Checked</span> : <span className="mt-pill">Not yet</span>}</td>
                  <td>{STATUS_LABELS[a.status]}</td>
                  <td><Link to={`/admin/mentors/${a.id}`} className="mx-btn mx-btn-secondary mt-btn-sm">Review</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="mt-empty">No applications here.</p>
      ))}
    </div>
  );
}

function ReasonBox({ id, label, value, onChange, placeholder }) {
  return (
    <div className="mt-field">
      <label htmlFor={id}>{label}</label>
      <textarea id={id} rows={2} maxLength={1000} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </div>
  );
}

export function AdminMentorApplication() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");
  const [identityNote, setIdentityNote] = useState("");
  const [appointReason, setAppointReason] = useState("");
  const [override, setOverride] = useState(false);
  const [rejectReason, setRejectReason] = useState("");
  const [mentorReason, setMentorReason] = useState("");

  const load = useCallback(async () => {
    try {
      const r = await api.get(`/api/mentorship/admin/applications/${id}`);
      setData(r.data);
      setError("");
    } catch (err) {
      setError(errText(err, "Couldn't load this application."));
    }
  }, [id]);
  useEffect(() => {
    load();
  }, [load]);

  const post = async (key, path, body, done) => {
    setBusy(key);
    setNotice("");
    try {
      await api.post(path, body);
      done?.();
      await load();
      setNotice("");
    } catch (err) {
      setNotice(errText(err, "That didn't work. Please try again."));
    } finally {
      setBusy("");
    }
  };

  if (error) {
    return (
      <div className="mt-page mt-admin">
        <Link to="/admin/mentors" className="mt-back"><ArrowLeft size={16} aria-hidden="true" /> Mentor hiring</Link>
        <p className="mt-error" role="alert">{error}</p>
      </div>
    );
  }
  if (!data) return <AppLoader label="Loading application..." compact />;

  const { application: a, applicant, mentorship, history } = data;
  const open = ["submitted", "interview"].includes(a.status);
  const record = a.record || {};
  const connected = Boolean(record.connectedAt && !record.disconnectedAt);
  const isMentor = mentorship?.role === "mentor";
  const base = `/api/mentorship/admin/applications/${a._id}`;

  return (
    <div className="mt-page mt-admin">
      <Link to="/admin/mentors" className="mt-back"><ArrowLeft size={16} aria-hidden="true" /> Mentor hiring</Link>
      <header className="mt-head">
        <span className="mx-eyebrow">{STATUS_LABELS[a.status]}</span>
        <h2>{applicant?.name || "Applicant"}</h2>
        <p className="mt-muted">
          @{applicant?.username} · {applicant?.email} · {applicant?.country || "country not set"} · member since {fmtDate(applicant?.joinedAt)} · applied {fmtDate(a.createdAt)}
        </p>
      </header>

      {notice && <p className="mt-error" role="alert">{notice}</p>}

      <div className="mt-review">
        <div className="mt-review-main">
          <section className="mt-card">
            <h3>Application</h3>
            <dl className="mt-answers">
              <dt>Experience</dt>
              <dd>{a.form?.experienceYears} years · {(a.form?.markets || []).join(", ")}</dd>
              <dt>Trading style</dt>
              <dd>{a.form?.tradingStyle}</dd>
              {a.form?.teachingExperience && (<><dt>Teaching experience</dt><dd>{a.form.teachingExperience}</dd></>)}
              <dt>Why they want to mentor</dt>
              <dd>{a.form?.statement}</dd>
              {a.form?.availability && (<><dt>Availability</dt><dd>{a.form.availability}</dd></>)}
              <dt>Rules accepted</dt>
              <dd>Version {a.form?.rulesVersion}</dd>
            </dl>
          </section>

          <section className="mt-card">
            <div className="mt-card-head">
              <h3>Real-money record</h3>
              {record.checks?.length > 0 && (
                <span className={`mt-pill ${record.passed ? "good" : "warn"}`}>{record.passed ? "Passed" : "Not passed"}</span>
              )}
            </div>
            {record.checks?.length > 0 ? (
              <>
                <p className="mt-muted">
                  {EXCHANGE_LABELS[record.source] || record.source} key ending {record.keyHint} · checked {fmtDateTime(record.checkedAt)}
                  {!connected && " · now disconnected"}
                </p>
                <StatTiles stats={record.stats} />
                <ChecksTable checks={record.checks} />
                {connected && (
                  <button type="button" className="mx-btn mx-btn-secondary" disabled={Boolean(busy)} onClick={() => post("recheck", `${base}/recheck`, {})}>
                    <RefreshCw size={15} aria-hidden="true" /> {busy === "recheck" ? "Checking..." : "Re-check now"}
                  </button>
                )}
              </>
            ) : (
              <p>The applicant hasn't connected an exchange account. Appointing them needs an override, and students will see "Record not verified".</p>
            )}
          </section>

          <section className="mt-card">
            <h3>History</h3>
            <LogList entries={history} />
          </section>
        </div>

        <aside className="mt-review-side">
          <section className="mt-card">
            <h3>Identity</h3>
            {a.identity?.verified ? (
              <p className="mt-ok"><Check size={16} aria-hidden="true" /> Checked {fmtDate(a.identity.at)}{a.identity.note ? `: ${a.identity.note}` : ""}</p>
            ) : open ? (
              <>
                <p className="mt-muted">Check who they are yourselves, for example on the interview call. No documents are stored.</p>
                <ReasonBox id="id-note" label="How you checked (optional)" value={identityNote} onChange={setIdentityNote} placeholder="e.g. Passport shown on video call" />
                <button type="button" className="mx-btn mx-btn-secondary" disabled={Boolean(busy)} onClick={() => post("identity", `${base}/identity`, { note: identityNote }, () => setIdentityNote(""))}>
                  Mark identity checked
                </button>
              </>
            ) : (
              <p className="mt-muted">Not checked.</p>
            )}
          </section>

          {open && (
            <section className="mt-card">
              <h3>Decision</h3>
              {a.status === "submitted" && (
                <button type="button" className="mx-btn mx-btn-secondary mt-full" disabled={Boolean(busy)} onClick={() => post("interview", `${base}/interview`, {})}>
                  Move to interview
                </button>
              )}

              <div className="mt-decision">
                <h4>Appoint</h4>
                {!a.identity?.verified && <p className="mt-muted">Check their identity first.</p>}
                {!record.passed && (
                  <label className="mt-accept">
                    <input type="checkbox" checked={override} onChange={(e) => setOverride(e.target.checked)} />
                    <span>Appoint without a passed record. Students will see <RecordLabel verified={false} compact /></span>
                  </label>
                )}
                <ReasonBox
                  id="appoint-reason"
                  label={record.passed ? "Note (optional)" : "Reason for the override"}
                  value={appointReason}
                  onChange={setAppointReason}
                  placeholder={record.passed ? "" : "e.g. Strong interview; trades spot only, so no futures record"}
                />
                <button
                  type="button"
                  className="mx-btn mx-btn-primary mt-full"
                  disabled={Boolean(busy) || !a.identity?.verified || (!record.passed && (!override || appointReason.trim().length < 10))}
                  onClick={() => post("appoint", `${base}/appoint`, { reason: appointReason, override: !record.passed && override })}
                >
                  {record.passed ? "Appoint as mentor" : "Appoint as \"record not verified\""}
                </button>
              </div>

              <div className="mt-decision">
                <h4>Decline</h4>
                <ReasonBox id="reject-reason" label="Reason (shown to the applicant)" value={rejectReason} onChange={setRejectReason} />
                <button
                  type="button"
                  className="mx-btn mx-btn-secondary mt-danger mt-full"
                  disabled={Boolean(busy) || rejectReason.trim().length < 10}
                  onClick={() => window.confirm("Decline this application?") && post("reject", `${base}/reject`, { reason: rejectReason })}
                >
                  Decline application
                </button>
              </div>
            </section>
          )}

          {a.status === "appointed" && (
            <section className="mt-card">
              <h3>Mentor role</h3>
              {isMentor ? (
                <>
                  <p><RecordLabel verified={mentorship.verified} /></p>
                  {mentorship.suspended && <p className="mt-error"><CircleAlert size={15} aria-hidden="true" /> Suspended</p>}
                  <p className="mt-muted">Mentor since {fmtDate(mentorship.since)}{a.decision?.override ? " · appointed with an override" : ""}</p>
                  <ReasonBox id="mentor-reason" label="Reason" value={mentorReason} onChange={setMentorReason} placeholder="Required for any change" />
                  <div className="mt-actions">
                    {mentorship.suspended ? (
                      <button type="button" className="mx-btn mx-btn-secondary" disabled={Boolean(busy) || mentorReason.trim().length < 10} onClick={() => post("reinstate", `/api/mentorship/admin/mentors/${a.user}/reinstate`, { reason: mentorReason }, () => setMentorReason(""))}>
                        Reinstate
                      </button>
                    ) : (
                      <button type="button" className="mx-btn mx-btn-secondary" disabled={Boolean(busy) || mentorReason.trim().length < 10} onClick={() => post("suspend", `/api/mentorship/admin/mentors/${a.user}/suspend`, { reason: mentorReason }, () => setMentorReason(""))}>
                        Suspend
                      </button>
                    )}
                    <button
                      type="button"
                      className="mx-btn mx-btn-secondary mt-danger"
                      disabled={Boolean(busy) || mentorReason.trim().length < 10}
                      onClick={() => window.confirm("Remove this person's mentor role?") && post("remove", `/api/mentorship/admin/mentors/${a.user}/remove`, { reason: mentorReason }, () => setMentorReason(""))}
                    >
                      Remove role
                    </button>
                  </div>
                </>
              ) : (
                <p className="mt-muted">No longer a mentor.</p>
              )}
            </section>
          )}

          {a.status === "rejected" && (
            <section className="mt-card">
              <h3>Declined</h3>
              <p>{a.decision?.reason}</p>
              <p className="mt-muted">{fmtDate(a.decision?.at)}</p>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
