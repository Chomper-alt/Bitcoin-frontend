// src/family/Family.jsx
// Family access: start a family, invite people (by username or a single-use link), answer
// invites, pay the monthly family plan, and see the family's mentor, classes and live sessions.
// The host pays; members have access while the host's mentorship and family plan are paid.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AlertTriangle, CalendarDays, Check, Copy, Crown, Home, Link2, LogOut, MessageCircle, Search, Trash2, UserPlus, UsersRound, X } from "lucide-react";
import api from "../utils/axiosInstance";
import AppLoader from "../components/AppLoader";
import { useUser } from "../contexts/UserContext";
import { InvoiceView } from "../learn/AcademyPlans";
import { MentorAvatar, SessionCalendar, WeeklyPlan } from "../mentorship/shared";
import { MENTORSHIP_STATUS, errText, fmtDate, localTimeZone } from "../mentorship/format";
import { PANEL } from "../mentorship/summary";
import { PENDING_INVITE } from "../utils/afterLogin";
import "../mentorship/mentorship.css";
import "../learn/plans.css";
import "./family.css";

const usd = (v) => `$${Number(v).toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 })}`;

function useFamily() {
  const [state, setState] = useState({ loading: true, error: "", data: null });
  const load = useCallback(async () => {
    try {
      const res = await api.get("/api/family");
      setState({ loading: false, error: "", data: res.data });
    } catch (err) {
      setState({ loading: false, error: errText(err, "Your family couldn't be loaded."), data: null });
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  return { ...state, reload: load };
}

function Person({ person, children, badge }) {
  return (
    <li className="fm-person">
      <MentorAvatar name={person?.username || "?"} photo={person?.photo} />
      <span className="fm-person-name">
        <strong>@{person?.username}</strong>
        {badge}
      </span>
      {children}
    </li>
  );
}

// ---------- The agreement and invite screen ----------
function Agreement({ agreement, accepted, onChange, id = "fm-agree" }) {
  return (
    <>
      <div className="mt-rules-box">
        <strong>Family agreement</strong>
        <ol className="mt-rules">
          {agreement.points.map((p) => <li key={p}>{p}</li>)}
        </ol>
      </div>
      <label className="mt-accept" htmlFor={id}>
        <input id={id} type="checkbox" checked={accepted} onChange={(e) => onChange(e.target.checked)} />
        <span>I've read the family agreement and I'm 18 or over.</span>
      </label>
    </>
  );
}

export function InviteCard({ invite, agreement, me, onAccept, onDecline }) {
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const act = async (fn) => {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (err) {
      setError(errText(err, "That didn't work. Please try again."));
      setBusy(false);
    }
  };
  return (
    <section className="mt-card mt-card-accent fm-invite" aria-labelledby={`fm-inv-${invite.id}`}>
      <div className="fm-invite-head">
        <MentorAvatar name={invite.host?.username || "?"} photo={invite.host?.photo} large />
        <div>
          <h3 id={`fm-inv-${invite.id}`}>Family invite</h3>
          <p>
            Greetings{me ? `, @${me}` : ""}! <strong>@{invite.host?.username}</strong> has invited you to join their family on MetaTrader X, to learn
            trading together with one mentor.
          </p>
        </div>
      </div>
      <ul className="fm-facts">
        <li>{invite.planLabel} · {invite.members} of {invite.places} places taken</li>
        <li>{invite.mentor ? `Mentor: ${invite.mentor.name}` : "The family hasn't chosen a mentor yet"}</li>
        <li>Free for you: the host pays for the family. You keep your own account, practice trading and Academy progress.</li>
        <li>Invite expires {fmtDate(invite.expiresAt)}</li>
      </ul>
      <Agreement agreement={agreement} accepted={accepted} onChange={setAccepted} id={`fm-agree-${invite.id}`} />
      {error && <p className="mt-error" role="alert">{error}</p>}
      <div className="mt-actions">
        <button type="button" className="mx-btn mx-btn-primary" disabled={!accepted || busy} onClick={() => act(onAccept)}>
          <Check size={16} aria-hidden="true" /> Accept and join
        </button>
        <button type="button" className="mx-btn mx-btn-secondary" disabled={busy} onClick={() => act(onDecline)}>
          <X size={16} aria-hidden="true" /> Decline
        </button>
      </div>
    </section>
  );
}

// ---------- Costs and questions ----------
export function FamilyFaq({ plans, mentorshipMonthUsd }) {
  const month = mentorshipMonthUsd || 300;
  return (
    <section className="mt-card fm-faq" aria-labelledby="fm-faq-title">
      <h3 id="fm-faq-title">What a family plan costs per person</h3>
      <p className="mt-muted">
        The host pays a mentorship plan (from {usd(month)} for one month) and a monthly family plan. Members pay nothing. Places include the host.
      </p>
      <div className="mt-table-wrap">
        <table className="mt-table">
          <thead>
            <tr><th>Plan</th><th>People</th><th>Family plan a month</th><th>With a one-month mentorship plan</th><th>Each person</th></tr>
          </thead>
          <tbody>
            <tr>
              <td>On your own</td><td>1</td><td>–</td><td>{usd(month)}</td><td>{usd(month)}</td>
            </tr>
            {plans.map((p) => {
              const total = p.priceUsd + month * (1 - (p.mentorshipDiscountPct || 0) / 100);
              return (
                <tr key={p.id}>
                  <td>{p.label.replace(" family plan", "")}</td>
                  <td>{p.people}</td>
                  <td>{usd(p.priceUsd)}</td>
                  <td>{usd(total)}{p.mentorshipDiscountPct ? ` (incl. ${p.mentorshipDiscountPct}% off)` : ""}</td>
                  <td>{usd(Math.round((total / p.people) * 100) / 100)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-hint">Each person's figure assumes every place is filled. Longer mentorship plans cost less per month.</p>
      <dl className="fm-qa">
        <dt>Is a family plan an investment, or does anyone earn from inviting people?</dt>
        <dd>No. Family access is education only. It pays no returns or commissions, nobody earns from inviting anyone, and it adds nothing to any balance.</dd>
        <dt>Who has to meet the student requirements?</dt>
        <dd>Any one person in the family: all the published Tracks 1–4 books and 100 closed practice trades. Then the host can choose a mentor for the family.</dd>
        <dt>What does Premium add?</dt>
        <dd>A fifth place, and 5% off the host's mentorship plans while Premium is paid. It's added to the host's own referral discount. Members' referrals don't count towards it.</dd>
        <dt>What if the host stops paying?</dt>
        <dd>Members keep family access for 3 days after the family plan runs out, then lose it until the host pays again. Everyone keeps their own account and progress.</dd>
        <dt>Can members see each other's trades?</dt>
        <dd>No. Each member's practice trading stays their own. The mentor can read each member's journal to teach them.</dd>
        <dt>Can I be in two families?</dt>
        <dd>No. One family per person, and a host can't join another family.</dd>
      </dl>
    </section>
  );
}

// ---------- Starting a family ----------
function StartFamily({ data, onDone }) {
  const [tier, setTier] = useState("standard");
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const start = async () => {
    setBusy(true);
    setError("");
    try {
      await api.post("/api/family", { tier, acceptAgreement: accepted });
      onDone();
    } catch (err) {
      setError(errText(err, "Your family couldn't be started."));
      setBusy(false);
    }
  };
  return (
    <section className="mt-card" aria-labelledby="fm-start-title">
      <h3 id="fm-start-title"><Home size={18} aria-hidden="true" /> Start a family</h3>
      <p>
        Learn with people you know, with one mentor. You host: you invite them, choose the mentor and pay. Nothing is charged now; you pay once
        your mentor has agreed a plan with you.
      </p>
      <div className="mt-plan-pick">
        {data.plans.map((p) => (
          <label key={p.id} className={tier === p.id ? "on" : ""}>
            <input type="radio" name="fm-tier" value={p.id} checked={tier === p.id} onChange={() => setTier(p.id)} />
            <strong>{p.label}</strong>
            <span>{usd(p.priceUsd)} a month · {p.people} people (you + {p.invites})</span>
            {p.mentorshipDiscountPct > 0 && <span className="mt-muted">Plus {p.mentorshipDiscountPct}% off your mentorship plans</span>}
          </label>
        ))}
      </div>
      <Agreement agreement={data.agreement} accepted={accepted} onChange={setAccepted} />
      {error && <p className="mt-error" role="alert">{error}</p>}
      <div className="mt-actions">
        <button type="button" className="mx-btn mx-btn-primary" onClick={start} disabled={!accepted || busy}>
          {busy ? "Starting..." : "Start my family"}
        </button>
      </div>
    </section>
  );
}

// ---------- Host: invites ----------
function InvitePeople({ family, onChange }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const timer = useRef(null);

  useEffect(() => {
    window.clearTimeout(timer.current);
    const term = q.trim().replace(/^@/, "");
    if (term.length < 3) {
      setResults([]);
      return undefined;
    }
    timer.current = window.setTimeout(async () => {
      setSearching(true);
      try {
        const res = await api.get("/api/family/search", { params: { q: term } });
        setResults(res.data.people || []);
      } catch (err) {
        setError(errText(err, "Search isn't working right now."));
      } finally {
        setSearching(false);
      }
    }, 350);
    return () => window.clearTimeout(timer.current);
  }, [q]);

  const invite = async (username) => {
    setBusy(true);
    setError("");
    try {
      await api.post("/api/family/invites", { username });
      setQ("");
      setResults([]);
      onChange();
    } catch (err) {
      setError(errText(err, "The invite couldn't be sent."));
    } finally {
      setBusy(false);
    }
  };
  const makeLink = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await api.post("/api/family/invites/link", {});
      setLink(`${window.location.origin}/family/join/${res.data.token}`);
      setCopied(false);
      onChange();
    } catch (err) {
      setError(errText(err, "The link couldn't be made."));
    } finally {
      setBusy(false);
    }
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };
  const full = family.freePlaces < 1;

  return (
    <section className="mt-card" aria-labelledby="fm-invite-title">
      <h3 id="fm-invite-title"><UserPlus size={18} aria-hidden="true" /> Invite people you know</h3>
      {full ? (
        <p className="mt-muted">Every place is taken or already invited. Cancel an invite{family.paidOnce ? "" : " or choose a bigger plan"} to invite someone else.</p>
      ) : (
        <>
          <p className="mt-muted">{family.freePlaces} place{family.freePlaces === 1 ? "" : "s"} left. Invites last 7 days.</p>
          <div className="mt-field">
            <label htmlFor="fm-search">Find a member by username</label>
            <div className="fm-search">
              <Search size={16} aria-hidden="true" />
              <input id="fm-search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="@username" autoComplete="off" maxLength={40} />
            </div>
          </div>
          {searching && <p className="mt-muted">Searching...</p>}
          {results.length > 0 && (
            <ul className="fm-people">
              {results.map((p) => (
                <Person key={p.username} person={p}>
                  <button type="button" className="mx-btn mx-btn-secondary mt-btn-sm" disabled={busy} onClick={() => invite(p.username)}>Invite</button>
                </Person>
              ))}
            </ul>
          )}
          {q.trim().replace(/^@/, "").length >= 3 && !searching && !results.length && <p className="mt-muted">No member with a username starting "{q.trim()}".</p>}
          <div className="fm-or"><span>or</span></div>
          <p className="mt-muted">Not on MetaTrader X yet? Send them an invite link. It works once, for 7 days. They register, then see your invite.</p>
          <button type="button" className="mx-btn mx-btn-secondary" onClick={makeLink} disabled={busy}>
            <Link2 size={16} aria-hidden="true" /> Make an invite link
          </button>
        </>
      )}
      {link && (
        <div className="fm-link">
          <input readOnly value={link} aria-label="Invite link" onFocus={(e) => e.target.select()} />
          <button type="button" className="mx-btn mx-btn-primary mt-btn-sm" onClick={copy}><Copy size={15} aria-hidden="true" /> {copied ? "Copied" : "Copy"}</button>
          <p className="mt-hint">Send it only to the person you're inviting. We show it once; make a new one if you lose it.</p>
        </div>
      )}
      {error && <p className="mt-error" role="alert">{error}</p>}
    </section>
  );
}

// ---------- Host: paying ----------
function FamilyPayment({ data, family, onDone }) {
  const [invoice, setInvoice] = useState(data.invoice);
  const [tier, setTier] = useState(family.tier);
  const [accept, setAccept] = useState(false);
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);
  const [checkMessage, setCheckMessage] = useState("");
  const [error, setError] = useState("");
  const people = family.members.length + 1;
  const ready = family.mentorship && ["awaiting-payment", "active"].includes(family.mentorship.status);

  const pick = async (id) => {
    setError("");
    if (family.paidOnce) {
      setTier(id);
      return;
    }
    try {
      await api.put("/api/family/tier", { tier: id });
      setTier(id);
      onDone();
    } catch (err) {
      setError(errText(err, "The plan couldn't be changed."));
    }
  };
  const create = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await api.post("/api/family/invoice", { tier, acceptTerms: accept });
      setInvoice(res.data);
    } catch (err) {
      setError(errText(err, "We couldn't create your invoice."));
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
        isTest={data.payments.testMode}
        subject="your family plan"
        onCheck={check}
        checking={checking}
        checkMessage={checkMessage}
        onChangePlan={invoice.pendingSats || invoice.receivedSats ? null : () => setInvoice(null)}
      />
    );
  }

  return (
    <section className="mt-card" aria-labelledby="fm-pay-title">
      <h3 id="fm-pay-title"><Crown size={18} aria-hidden="true" /> {family.plan.paid ? "Family plan" : "Pay the family plan"}</h3>
      {family.plan.paid && <p>Paid until {fmtDate(family.plan.paidUntil)}. Paying again adds 30 days{family.paidOnce ? "; a different plan takes effect when it's paid" : ""}.</p>}
      <div className="mt-plan-pick">
        {data.plans.map((p) => (
          <label key={p.id} className={`${tier === p.id ? "on" : ""} ${p.people < people ? "fm-too-small" : ""}`}>
            <input type="radio" name="fm-pay-tier" value={p.id} checked={tier === p.id} disabled={p.people < people} onChange={() => pick(p.id)} />
            <strong>{p.label}</strong>
            <span>{usd(p.priceUsd)} a month · {p.people} people</span>
            {p.mentorshipDiscountPct > 0 && <span className="mt-muted">Plus {p.mentorshipDiscountPct}% off your mentorship plans</span>}
          </label>
        ))}
      </div>
      {!data.payments.open ? (
        <p className="mt-note">Family plan payments aren't open yet. Your family is saved; you'll be able to pay here soon.</p>
      ) : !ready ? (
        <p className="mt-note">
          You can pay once your mentor has agreed a plan with you. <Link to={PANEL.general}>Open your mentorship</Link>
        </p>
      ) : (
        <>
          <div className="mt-rules-box">
            <strong>Family plan terms</strong>
            <ol className="mt-rules">
              {data.terms.points.map((p) => <li key={p}>{p}</li>)}
            </ol>
          </div>
          <label className="mt-accept">
            <input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} />
            <span>I accept the family plan terms.</span>
          </label>
          <div className="mt-actions">
            <button type="button" className="mx-btn mx-btn-primary" onClick={create} disabled={busy || !accept}>
              {busy ? "Creating..." : "Pay with Bitcoin"}
            </button>
          </div>
        </>
      )}
      {error && <p className="mt-error" role="alert">{error}</p>}
    </section>
  );
}

// ---------- Shared parts ----------
const ACCESS_TEXT = {
  closed: "This family has closed.",
  mentorship: "Members get access once the host's mentorship plan is paid.",
  "family-plan": "Members get access once the host's family plan is paid.",
};

function StatusBanner({ family }) {
  const { plan, access, role } = family;
  if (plan.inGrace) {
    return (
      <p className="mt-error" role="status">
        <AlertTriangle size={16} aria-hidden="true" /> The family plan ran out on {fmtDate(plan.paidUntil)}. Members keep access until {fmtDate(plan.graceEnds)}
        {role === "host" ? ". Pay the next month to keep it." : "."}
      </p>
    );
  }
  if (plan.dueSoon && role === "host") {
    return (
      <p className="mt-note" role="status">
        Your family plan ends in {plan.daysLeft} day{plan.daysLeft === 1 ? "" : "s"} ({fmtDate(plan.paidUntil)}). Pay the next month below to keep everyone's access.
      </p>
    );
  }
  if (!access.active) return <p className="mt-note">{ACCESS_TEXT[access.reason] || ""}</p>;
  return null;
}

function MentorCard({ family }) {
  const m = family.mentorship;
  const tz = m?.schedule?.timezone;
  return (
    <section className="mt-card" aria-labelledby="fm-mentor-title">
      <h3 id="fm-mentor-title"><CalendarDays size={18} aria-hidden="true" /> Mentor, classes and live sessions</h3>
      {!m ? (
        <p className="mt-muted">
          {family.role === "host" ? (
            <>
              No mentor yet. {family.eligibility?.eligible ? "Your family meets the requirements: " : "Once anyone in your family meets the student requirements, "}
              <Link to={PANEL.general}>choose a mentor for the family</Link>.
            </>
          ) : (
            "The host hasn't chosen a mentor yet."
          )}
        </p>
      ) : (
        <>
          <div className="fm-mentor">
            {family.mentor && <MentorAvatar name={family.mentor.name} photo={family.mentor.photo} />}
            <div>
              <strong>{family.mentor?.name}</strong>
              <span className="mt-muted"> · {m.planLabel} · {m.active ? `active until ${fmtDate(m.endsAt)}` : MENTORSHIP_STATUS[m.status] || m.status}</span>
            </div>
            {family.role === "host" && <Link to={PANEL.general} className="mx-btn mx-btn-secondary mt-btn-sm">Open</Link>}
          </div>
          {m.schedule?.sessions?.length > 0 ? (
            <>
              <SessionCalendar sessions={m.schedule.sessions} timezone={tz} localZone={localTimeZone()} empty="No sessions in the next two weeks." />
              <WeeklyPlan sessions={m.schedule.sessions} timezone={tz} />
              <p className="mt-note">
                Classes and live sessions are for the whole family. The live session room opens here at session time once in-site video is switched on;
                until then sessions are arranged only through support, never through outside contact details.
              </p>
            </>
          ) : (
            <p className="mt-muted">{m.schedule ? "The weekly plan appears here once the mentor proposes it." : "The family's classes appear here once members have access."}</p>
          )}
        </>
      )}
      {m && ["planning", "proposed", "awaiting-payment", "active"].includes(m.status) && (
        <Link to={PANEL.messages} className="mx-btn mx-btn-primary fm-chat-btn"><MessageCircle size={16} aria-hidden="true" /> Family group chat</Link>
      )}
    </section>
  );
}

// ---------- Views ----------
function HostView({ data, reload }) {
  const family = data.family;
  const [error, setError] = useState("");
  const [closing, setClosing] = useState(false);
  const navigate = useNavigate();
  const run = async (fn, fallback) => {
    setError("");
    try {
      await fn();
      reload();
    } catch (err) {
      setError(errText(err, fallback));
    }
  };
  return (
    <>
      <StatusBanner family={family} />
      <section className="mt-card" aria-labelledby="fm-members-title">
        <div className="mt-card-head">
          <h3 id="fm-members-title"><UsersRound size={18} aria-hidden="true" /> Your family</h3>
          <span className={`mt-pill ${family.access.active ? "good" : ""}`}>{family.access.active ? "Members have access" : "Not active yet"}</span>
        </div>
        <p className="mt-muted">{family.planLabel} · {family.members.length + 1} of {family.places} people</p>
        <ul className="fm-people">
          <Person person={family.host} badge={<span className="mt-pill">Host · you</span>} />
          {family.members.map((m) => (
            <Person key={m.id} person={m} badge={m.meetsRequirements ? <span className="mt-pill good">Meets the requirements</span> : null}>
              <button
                type="button"
                className="mx-btn mx-btn-secondary mt-btn-sm"
                onClick={() => window.confirm(`Remove @${m.username} from your family?`) && run(() => api.delete(`/api/family/members/${m.id}`), "They couldn't be removed.")}
              >
                <Trash2 size={14} aria-hidden="true" /> Remove
              </button>
            </Person>
          ))}
          {family.invites.map((i) => (
            <li key={i.id} className="fm-person fm-pending">
              <MentorAvatar name={i.invitee?.username || "?"} photo={i.invitee?.photo} />
              <span className="fm-person-name">
                <strong>{i.invitee ? `@${i.invitee.username}` : "Invite link"}</strong>
                <span className="mt-muted">Invited · expires {fmtDate(i.expiresAt)}</span>
              </span>
              <button type="button" className="mx-btn mx-btn-secondary mt-btn-sm" onClick={() => run(() => api.post(`/api/family/invites/${i.id}/cancel`, {}), "The invite couldn't be cancelled.")}>
                Cancel
              </button>
            </li>
          ))}
        </ul>
        {error && <p className="mt-error" role="alert">{error}</p>}
      </section>
      <InvitePeople family={family} onChange={reload} />
      <MentorCard family={family} />
      <FamilyPayment data={data} family={family} onDone={reload} />
      <section className="mt-card fm-danger">
        <h3>Close your family</h3>
        <p className="mt-muted">Members lose family access straight away and pending invites are cancelled. Your own mentorship carries on. Family plan fees aren't refunded.</p>
        {closing ? (
          <div className="mt-actions">
            <button type="button" className="mx-btn mx-btn-primary" onClick={() => run(async () => { await api.post("/api/family/close", { confirm: true }); navigate("/dashboard/family"); }, "The family couldn't be closed.")}>
              Yes, close my family
            </button>
            <button type="button" className="mx-btn mx-btn-secondary" onClick={() => setClosing(false)}>Keep it</button>
          </div>
        ) : (
          <button type="button" className="mx-btn mx-btn-secondary" onClick={() => setClosing(true)}>Close family</button>
        )}
      </section>
    </>
  );
}

function MemberView({ data, reload }) {
  const family = data.family;
  const [error, setError] = useState("");
  const leave = async () => {
    if (!window.confirm("Leave this family? You keep your own account and progress.")) return;
    try {
      await api.post("/api/family/leave", {});
      reload();
    } catch (err) {
      setError(errText(err, "You couldn't leave just now."));
    }
  };
  return (
    <>
      <StatusBanner family={family} />
      <section className="mt-card" aria-labelledby="fm-members-title">
        <div className="mt-card-head">
          <h3 id="fm-members-title"><UsersRound size={18} aria-hidden="true" /> Your family</h3>
          <span className={`mt-pill ${family.access.active ? "good" : ""}`}>{family.access.active ? "Access on" : "No access yet"}</span>
        </div>
        <p className="mt-muted">{family.planLabel} · hosted by @{family.host?.username}</p>
        <ul className="fm-people">
          <Person person={family.host} badge={<span className="mt-pill">Host</span>} />
          {family.members.map((m) => <Person key={m.id} person={m} />)}
        </ul>
      </section>
      <MentorCard family={family} />
      <section className="mt-card fm-danger">
        <h3>Leave the family</h3>
        <p className="mt-muted">You keep your own account, practice trading and Academy progress.</p>
        <button type="button" className="mx-btn mx-btn-secondary" onClick={leave}><LogOut size={16} aria-hidden="true" /> Leave family</button>
        {error && <p className="mt-error" role="alert">{error}</p>}
      </section>
    </>
  );
}

export default function FamilyPage() {
  const { loading, error, data, reload } = useFamily();
  const { user } = useUser();
  if (loading) return <AppLoader label="Loading your family..." compact />;
  if (error) {
    return (
      <div className="mt-page">
        <p className="mt-error" role="alert">{error}</p>
        <button type="button" className="mx-btn mx-btn-secondary" onClick={reload}>Try again</button>
      </div>
    );
  }
  const family = data.family;
  return (
    <div className="mt-page fm-page">
      <header className="mt-head">
        <span className="mx-eyebrow">MetaTrader X Family</span>
        <h2>{family ? (family.role === "host" ? "Your family" : `@${family.host?.username}'s family`) : "Family"}</h2>
        {!family && <p>Learn trading together with one mentor: a host and up to four people they know.</p>}
      </header>
      {!family &&
        data.invitesForMe.map((i) => (
          <InviteCard
            key={i.id}
            invite={i}
            agreement={data.agreement}
            me={user?.username}
            onAccept={async () => {
              await api.post(`/api/family/invites/${i.id}/accept`, { acceptAgreement: true });
              reload();
            }}
            onDecline={async () => {
              await api.post(`/api/family/invites/${i.id}/decline`, {});
              reload();
            }}
          />
        ))}
      {family?.role === "host" && <HostView data={data} reload={reload} />}
      {family?.role === "member" && <MemberView data={data} reload={reload} />}
      {!family && data.canStart && <StartFamily data={data} onDone={reload} />}
      {!family && !data.canStart && <p className="mt-muted">Mentors can't host or join a family.</p>}
      <FamilyFaq plans={data.plans} mentorshipMonthUsd={data.mentorshipMonthUsd} />
    </div>
  );
}

// ---------- /family/join/:token ----------
export function JoinFamily() {
  const { token } = useParams();
  const { user } = useUser();
  const navigate = useNavigate();
  const [state, setState] = useState({ loading: Boolean(user), error: "", data: null });

  useEffect(() => {
    if (!user) {
      try {
        localStorage.setItem(PENDING_INVITE, token);
      } catch {
        /* private mode: they can open the link again after logging in */
      }
      return;
    }
    api
      .get(`/api/family/link/${encodeURIComponent(token)}`)
      .then((res) => setState({ loading: false, error: "", data: res.data }))
      .catch((err) => {
        localStorage.removeItem(PENDING_INVITE);
        setState({ loading: false, error: errText(err, "This invite couldn't be opened."), data: null });
      });
  }, [token, user]);

  const done = () => {
    localStorage.removeItem(PENDING_INVITE);
    navigate("/dashboard/family", { replace: true });
  };

  return (
    <div className="mt-page fm-page fm-join">
      <header className="mt-head">
        <span className="mx-eyebrow">MetaTrader X Family</span>
        <h2>You've been invited to a family</h2>
      </header>
      {!user ? (
        <section className="mt-card">
          <p>Someone you know has invited you to learn trading with their family on MetaTrader X. Register or log in to see the invite and decide.</p>
          <div className="mt-actions">
            <Link to="/register?type=personal" className="mx-btn mx-btn-primary">Register</Link>
            <Link to="/login" className="mx-btn mx-btn-secondary">Log in</Link>
          </div>
          <p className="mt-hint">Everyone in a family must be 18 or over. Joining is free for members.</p>
        </section>
      ) : state.loading ? (
        <AppLoader label="Opening the invite..." compact />
      ) : state.error ? (
        <section className="mt-card">
          <p className="mt-error" role="alert">{state.error}</p>
          <Link to="/dashboard/family" className="mx-btn mx-btn-secondary">Go to Family</Link>
        </section>
      ) : (
        <InviteCard
          invite={state.data.invite}
          agreement={state.data.agreement}
          me={user.username}
          onAccept={async () => {
            await api.post(`/api/family/link/${encodeURIComponent(token)}/accept`, { acceptAgreement: true });
            done();
          }}
          onDecline={async () => {
            await api.post(`/api/family/link/${encodeURIComponent(token)}/decline`, {});
            done();
          }}
        />
      )}
    </div>
  );
}
