// src/admin/AdminEvents.jsx
// Owners: events, the quarterly crypto seminar and weekend classes. Create one as a draft, add
// the confirmed speakers (or teaching mentors), the links members get with their pass, and for
// in-person seminars the venue, seats and travel-pack refund terms; then publish. See who has
// a pass (with travel details for packs) and record refunds.
import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AlertTriangle, ArrowLeft, CalendarDays, Plus, Trash2 } from "lucide-react";
import api from "../utils/axiosInstance";
import AppLoader from "../components/AppLoader";
import "../events/events.css";
import "./AdminForms.css";

const errText = (err, fallback) => err?.response?.data?.message || fallback;
const when = (d) => (d ? new Date(d).toLocaleString([], { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "");
const KINDS = { event: "Live event", seminar: "Crypto seminar", class: "Weekend class" };
const STATUS = { draft: "Draft", published: "Published", cancelled: "Cancelled" };
// <input type="datetime-local"> works in local time.
const toLocal = (d) => {
  if (!d) return "";
  const x = new Date(d);
  return new Date(x.getTime() - x.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

function EventForm({ initial, passes, onSaved, submitLabel }) {
  const [f, setF] = useState(() => ({
    kind: initial?.kind || "seminar",
    title: initial?.title || "",
    summary: initial?.summary || "",
    description: initial?.description || "",
    topic: initial?.topic || (initial ? "" : "Technical analysis"),
    startsAt: toLocal(initial?.startsAt),
    endsAt: toLocal(initial?.endsAt),
    speakers: initial?.speakers?.length ? initial.speakers : [{ name: "", role: "" }],
    venue: initial?.venue || "",
    seats: initial?.seats ?? "",
    tiers: initial?.tiers || [],
    content: { text: "", podcastUrl: "", streamUrl: "", recordingUrl: "", venueDetails: "", ...(initial?.content || {}) },
    travelTerms: initial?.travelTerms || "",
  }));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const setC = (k) => (e) => setF((x) => ({ ...x, content: { ...x.content, [k]: e.target.value } }));
  const setSpeaker = (i, k) => (e) => setF((x) => ({ ...x, speakers: x.speakers.map((s, j) => (j === i ? { ...s, [k]: e.target.value } : s)) }));
  const kindPasses = passes[f.kind] || {};
  const hasSeats = Object.values(kindPasses).some((t) => t.seat);
  const hasTravel = Object.values(kindPasses).some((t) => t.travel);
  const toggleTier = (t) => setF((x) => ({ ...x, tiers: x.tiers.includes(t) ? x.tiers.filter((y) => y !== t) : [...x.tiers, t] }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const body = {
      ...f,
      startsAt: f.startsAt ? new Date(f.startsAt).toISOString() : "",
      endsAt: f.endsAt ? new Date(f.endsAt).toISOString() : null,
      seats: f.seats === "" ? null : Number(f.seats),
      speakers: f.speakers.filter((s) => s.name.trim()),
    };
    try {
      const res = initial ? await api.put(`/api/events/admin/${initial.id}`, body) : await api.post("/api/events/admin", body);
      onSaved(res.data.event);
    } catch (err) {
      setError(errText(err, "Couldn't save it."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="acl-fields aev-form" onSubmit={submit}>
      {!initial && (
        <label>
          Type
          <select value={f.kind} onChange={(e) => setF((x) => ({ ...x, kind: e.target.value, tiers: [] }))}>
            {Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
      )}
      <label>Title<input value={f.title} onChange={set("title")} maxLength={120} required /></label>
      <label>Short summary (shown in the list)<input value={f.summary} onChange={set("summary")} maxLength={300} /></label>
      {f.kind === "class" && <label>Topic<input value={f.topic} onChange={set("topic")} maxLength={120} /></label>}
      <div className="aev-row">
        <label>Starts<input type="datetime-local" value={f.startsAt} onChange={set("startsAt")} required /></label>
        <label>Ends (optional)<input type="datetime-local" value={f.endsAt} onChange={set("endsAt")} /></label>
      </div>
      <label>Description<textarea rows={5} value={f.description} onChange={set("description")} maxLength={4000} /></label>

      <fieldset className="aev-fieldset">
        <legend>{f.kind === "class" ? "Mentors teaching" : "Confirmed speakers"}</legend>
        {f.kind !== "class" && <small>List only traders who have confirmed. Members see these names.</small>}
        {f.speakers.map((s, i) => (
          <div key={i} className="aev-speaker">
            <input placeholder="Name" value={s.name} onChange={setSpeaker(i, "name")} maxLength={80} />
            <input placeholder="Role or short bio" value={s.role} onChange={setSpeaker(i, "role")} maxLength={160} />
            <button type="button" className="sh-link" aria-label="Remove" onClick={() => setF((x) => ({ ...x, speakers: x.speakers.filter((_, j) => j !== i) }))}><Trash2 size={15} aria-hidden="true" /></button>
          </div>
        ))}
        <button type="button" className="sh-link" onClick={() => setF((x) => ({ ...x, speakers: [...x.speakers, { name: "", role: "" }] }))}>+ Add person</button>
      </fieldset>

      <fieldset className="aev-fieldset">
        <legend>Passes on sale</legend>
        <small>Leave all unticked to sell every pass for this type. Seat passes need a venue; travel packs also need refund terms.</small>
        <div className="aev-tiers">
          {Object.entries(kindPasses).map(([k, t]) => (
            <label key={k} className="acl-check"><input type="checkbox" checked={f.tiers.includes(k)} onChange={() => toggleTier(k)} /> {t.label} · ${t.priceUsd.toLocaleString()}</label>
          ))}
        </div>
      </fieldset>

      {hasSeats && (
        <fieldset className="aev-fieldset">
          <legend>In person</legend>
          <label>Venue (city and venue name, shown to everyone)<input value={f.venue} onChange={set("venue")} maxLength={300} /></label>
          <label>Seats (empty for no limit)<input type="number" min="1" value={f.seats} onChange={set("seats")} /></label>
          <label>Venue details for seat holders (address, check-in)<textarea rows={3} value={f.content.venueDetails} onChange={setC("venueDetails")} maxLength={2000} /></label>
          {hasTravel && (
            <label>
              Travel pack refund terms (packs go on sale only once these are written)
              <textarea rows={4} value={f.travelTerms} onChange={set("travelTerms")} maxLength={4000} placeholder="For example: full refund if the seminar is cancelled or your visa is refused; ..." />
            </label>
          )}
        </fieldset>
      )}

      <fieldset className="aev-fieldset">
        <legend>What pass holders get</legend>
        <small>Use private links (unlisted YouTube or Vimeo, a Zoom webinar, a podcast link). Only members with a pass see them.</small>
        <label>Live stream link<input value={f.content.streamUrl} onChange={setC("streamUrl")} placeholder="https://" /></label>
        {f.kind !== "class" && <label>Podcast link<input value={f.content.podcastUrl} onChange={setC("podcastUrl")} placeholder="https://" /></label>}
        <label>Recording / video link<input value={f.content.recordingUrl} onChange={setC("recordingUrl")} placeholder="https://" /></label>
        <label>Notes (the text format)<textarea rows={5} value={f.content.text} onChange={setC("text")} maxLength={20000} /></label>
      </fieldset>

      {error && <p className="sh-error" role="alert">{error}</p>}
      <button type="submit" className="mx-btn mx-btn-primary" disabled={busy}>{busy ? "Saving…" : submitLabel}</button>
    </form>
  );
}

function Attendees({ id, version }) {
  const [list, setList] = useState(null);
  const load = useCallback(() => {
    api.get(`/api/events/admin/${id}/attendees`).then((r) => setList(r.data.attendees)).catch(() => setList([]));
  }, [id]);
  useEffect(load, [load, version]);
  const refunded = async (a) => {
    if (!window.confirm(`Mark ${a.member}'s ${a.label} as refunded? Do this after sending the Bitcoin refund.`)) return;
    await api.post(`/api/events/admin/passes/${a.id}/refunded`, {}).catch(() => {});
    load();
  };
  if (!list) return <AppLoader label="Loading..." compact />;
  if (!list.length) return <p className="sh-muted">No passes yet.</p>;
  return (
    <div className="mt-table-wrap">
      <table className="acl-table">
        <thead><tr><th>Member</th><th>Pass</th><th>Bought</th><th>Travel details</th><th /></tr></thead>
        <tbody>
          {list.map((a) => (
            <tr key={a.id} className={a.status === "refunded" ? "revoked" : ""}>
              <td>{a.member}<div className="sh-muted">{a.email}</div></td>
              <td>{a.label}<div className="sh-muted">${(a.priceUsd || 0).toLocaleString()}</div></td>
              <td>{when(a.at)}</td>
              <td>
                {a.travel === undefined ? "–" : a.travel ? (
                  <span className="aev-travel">{a.travel.fullName} · from {a.travel.departure}{a.travel.nationality ? ` · ${a.travel.nationality}` : ""}{a.travel.phone ? ` · ${a.travel.phone}` : ""}{a.travel.dietary ? ` · ${a.travel.dietary}` : ""}{a.travel.notes ? ` · ${a.travel.notes}` : ""}</span>
                ) : <span className="sh-error">Not filled in yet</span>}
              </td>
              <td>{a.status === "active" ? <button type="button" className="sh-link" onClick={() => refunded(a)}>Refunded</button> : <span className="sh-muted">Refunded</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Detail({ id, passes, reload }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const load = useCallback(() => {
    api.get(`/api/events/admin/${id}`).then((r) => setData(r.data.event)).catch((err) => setError(errText(err, "Couldn't load it.")));
  }, [id]);
  useEffect(load, [load, version]);
  const status = async (s) => {
    if (s === "cancelled" && !window.confirm("Cancel this for everyone? Members with passes need refunding in Bitcoin.")) return;
    setError("");
    try {
      await api.post(`/api/events/admin/${id}/status`, { status: s });
      setVersion((v) => v + 1);
      reload();
    } catch (err) {
      setError(errText(err, "Couldn't change it."));
    }
  };
  if (!data) return error ? <p className="sh-error">{error}</p> : <AppLoader label="Loading..." compact />;
  const e = data;
  return (
    <div className="acl-detail">
      <Link to="/admin/events" className="mt-back"><ArrowLeft size={16} aria-hidden="true" /> Events</Link>
      <header className="acl-head">
        <div>
          <span className="ev-kind">{KINDS[e.kind]}</span>
          <h2>{e.title}</h2>
          <p className="sh-muted">{STATUS[e.status]} · {when(e.startsAt)} · {e.passTotal} passes{e.seats != null ? ` · ${e.seatsTaken} of ${e.seats} seats` : ""}</p>
          {e.travelWaiting && <p className="sh-muted">Travel packs aren't on sale until you write their refund terms.</p>}
        </div>
        <div className="acl-status">
          {e.status !== "published" && <button type="button" className="mx-btn mx-btn-primary" onClick={() => status("published")}>Publish</button>}
          {e.status === "published" && <button type="button" className="mx-btn mx-btn-secondary" onClick={() => status("cancelled")}>Cancel event</button>}
          {e.status === "published" && e.passTotal === 0 && <button type="button" className="mx-btn mx-btn-secondary" onClick={() => status("draft")}>Back to draft</button>}
        </div>
      </header>
      {error && <p className="sh-error" role="alert">{error}</p>}
      <section className="acl-card"><h3>Details</h3><EventForm key={e.updatedAt} initial={e} passes={passes} onSaved={() => { setVersion((v) => v + 1); reload(); }} submitLabel="Save changes" /></section>
      <section className="acl-card"><h3>Passes and attendees</h3><Attendees id={id} version={version} /></section>
    </div>
  );
}

export default function AdminEvents() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const load = useCallback(async () => {
    try {
      const r = await api.get("/api/events/admin");
      setData(r.data);
    } catch (err) {
      setError(errText(err, "Couldn't load events."));
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  const resolve = async (i) => {
    if (!window.confirm(`Mark the ${i.name} refund for ${i.member} as done?`)) return;
    await api.post(`/api/events/admin/issues/${i.invoice}/resolve`, { item: i.item }).catch(() => {});
    load();
  };

  if (error && !data) return <div className="mt-page mt-admin"><p className="sh-error" role="alert">{error}</p></div>;
  if (!data) return <AppLoader label="Loading events..." compact />;
  if (id) return <div className="mt-page mt-admin"><Detail id={id} passes={data.passes} reload={load} /></div>;

  return (
    <div className="mt-page mt-admin">
      <header className="mt-head">
        <span className="mx-eyebrow">Catalogue</span>
        <h2>Events and weekend classes</h2>
        <p>Live events, the quarterly crypto seminar and Lecture Theater classes. Create a draft, add the confirmed speakers or teaching mentors and the links pass holders get, then publish. Weekend classes are free for members with an active mentorship plan.</p>
      </header>
      {data.issues.length > 0 && (
        <section className="acl-issues" aria-label="Refunds needed">
          <h3><AlertTriangle size={18} aria-hidden="true" /> Refunds needed</h3>
          <p className="sh-muted">These members paid for something that couldn't be given: a seat after the last one went, or a collectible (no longer sold) on an older invoice. Refund them in Bitcoin, then mark it done.</p>
          <ul>
            {data.issues.map((i) => (
              <li key={`${i.invoice}-${i.item}`}>
                <span><strong>{i.member}</strong> ({i.email}) · {i.name}{i.priceUsd ? ` · $${i.priceUsd}` : ""} · receipt {i.receipt || "–"}</span>
                <button type="button" className="mx-btn mx-btn-secondary" onClick={() => resolve(i)}>Refunded</button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="acl-toolbar">
        <button type="button" className="mx-btn mx-btn-primary" onClick={() => setCreating((v) => !v)}><Plus size={16} aria-hidden="true" /> {creating ? "Close" : "New event or class"}</button>
      </div>
      {creating && (
        <section className="acl-card">
          <h3>New</h3>
          <EventForm passes={data.passes} onSaved={(e) => { setCreating(false); load(); navigate(`/admin/events/${e.id}`); }} submitLabel="Create draft" />
        </section>
      )}
      {data.events.length ? (
        <div className="ev-list">
          {data.events.map((e) => (
            <Link key={e.id} to={`/admin/events/${e.id}`} className={`ev-card ${e.kind}`}>
              <span className="ev-date" aria-hidden="true"><small>{new Date(e.startsAt).toLocaleDateString([], { month: "short" })}</small><strong>{new Date(e.startsAt).getDate()}</strong></span>
              <span className="ev-card-body">
                <span className="ev-kind">{KINDS[e.kind]}{e.topic ? ` · ${e.topic}` : ""}</span>
                <strong>{e.title}</strong>
                <span className="ev-meta">{when(e.startsAt)} · {e.passTotal} passes{e.seats != null ? ` · ${e.seatsTaken}/${e.seats} seats` : ""}</span>
              </span>
              <span className="ev-card-side"><span className={`ev-tag ${e.status === "published" ? "good" : e.status === "cancelled" ? "cancelled" : ""}`}>{STATUS[e.status]}</span></span>
            </Link>
          ))}
        </div>
      ) : (
        <div className="ev-empty"><CalendarDays size={28} aria-hidden="true" /><p>No events yet.</p></div>
      )}
    </div>
  );
}
