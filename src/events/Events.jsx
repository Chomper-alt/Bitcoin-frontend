// src/events/Events.jsx
// Events and the Lecture Theater.
//   /dashboard/events: live events and the quarterly crypto seminar
//   /dashboard/theater: weekend classes hosted by the owners, taught by different mentors
// Each pass is for one event or class and goes in the shop cart (one Bitcoin invoice).
// Content (stream, podcast, recording, notes, venue) is shown only to members with a pass,
// and weekend classes also to members with an active mentorship plan.
import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft, CalendarDays, Check, ExternalLink, FileText, Headphones, Info, Lock, MapPin, Mic, Plane, Presentation, Radio, ShoppingCart, Ticket, Video, X,
} from "lucide-react";
import api from "../utils/axiosInstance";
import AppLoader from "../components/AppLoader";
import { usd } from "../learn/price";
import { loadCart, onCartChange, saveCart } from "../shop/cart";
import "./events.css";

const errText = (err, fallback) => err?.response?.data?.message || fallback;
const KIND = {
  event: { label: "Live event", icon: Radio },
  seminar: { label: "Crypto seminar", icon: Mic },
  class: { label: "Weekend class", icon: Presentation },
};
const GIVES = { text: "Notes", podcast: "Voice podcast", stream: "Live video stream", recording: "Recording", venue: "Seat at the venue", travel: "Flight, hotel and meals" };
const dayOf = (d) => new Date(d).toLocaleDateString([], { weekday: "short", day: "numeric", month: "short", year: "numeric" });
const timeOf = (d) => new Date(d).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
const initials = (n = "") => n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

function useCart() {
  const [cart, setCart] = useState(loadCart);
  useEffect(() => onCartChange(() => setCart(loadCart())), []);
  const toggle = (id) => saveCart(cart.includes(id) ? cart.filter((x) => x !== id) : [...cart, id]);
  return { cart, toggle };
}

function CartBar({ cart }) {
  const navigate = useNavigate();
  if (!cart.length) return null;
  return (
    <aside className="ev-cartbar" aria-label="Your cart">
      <ShoppingCart size={18} aria-hidden="true" />
      <span>{cart.length} {cart.length === 1 ? "item" : "items"} in your cart</span>
      <button type="button" className="mx-btn mx-btn-primary" onClick={() => navigate("/dashboard/shop", { state: { checkout: true } })}>Go to checkout</button>
    </aside>
  );
}

function DateBlock({ at }) {
  const d = new Date(at);
  return (
    <span className="ev-date" aria-hidden="true">
      <small>{d.toLocaleDateString([], { month: "short" })}</small>
      <strong>{d.getDate()}</strong>
    </span>
  );
}

function EventCard({ e, base }) {
  const k = KIND[e.kind] || KIND.event;
  const from = Math.min(...e.tiers.map((t) => t.priceUsd));
  return (
    <Link to={`${base}/${e.slug}`} className={`ev-card ${e.kind} ${e.status === "cancelled" ? "cancelled" : ""}`}>
      <DateBlock at={e.startsAt} />
      <span className="ev-card-body">
        <span className="ev-kind">{React.createElement(k.icon, { size: 13, "aria-hidden": true })} {k.label}{e.topic ? ` · ${e.topic}` : ""}</span>
        <strong>{e.title}</strong>
        {e.summary && <span className="ev-summary">{e.summary}</span>}
        <span className="ev-meta">
          <CalendarDays size={13} aria-hidden="true" /> {dayOf(e.startsAt)}, {timeOf(e.startsAt)}
          {e.location && <><MapPin size={13} aria-hidden="true" /> {e.location}</>}
        </span>
        {e.speakers.length > 0 && <span className="ev-speakers-line">{e.kind === "class" ? "Taught by" : "With"} {e.speakers.map((s) => s.name).join(", ")}</span>}
      </span>
      <span className="ev-card-side">
        {e.status === "cancelled" ? (
          <span className="ev-tag cancelled">Cancelled</span>
        ) : e.join?.open && !e.join.joined && !e.join.free ? (
          <span className="ev-tag live"><Radio size={13} aria-hidden="true" /> Open now · Join</span>
        ) : e.access.via ? (
          <span className="ev-tag good"><Check size={13} aria-hidden="true" /> {e.access.via === "mentorship" ? "Included" : "You're in"}</span>
        ) : e.tiers.length ? (
          <span className="ev-from">{e.tiers.length > 1 ? "From " : ""}{usd(from)}</span>
        ) : null}
      </span>
    </Link>
  );
}

function ListPage({ kind }) {
  const theater = kind === "class";
  const base = theater ? "/dashboard/theater" : "/dashboard/events";
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const { cart } = useCart();
  useEffect(() => {
    let live = true;
    api
      .get(`/api/events?kind=${theater ? "class" : "events"}`)
      .then((r) => live && setData(r.data))
      .catch((err) => live && setError(errText(err, "Couldn't load the events.")));
    return () => {
      live = false;
    };
  }, [theater]);
  if (error) return <div className="ev"><p className="ev-error" role="alert">{error}</p></div>;
  if (!data) return <AppLoader label="Loading..." compact />;

  return (
    <div className="ev">
      <header className={`ev-hero ${theater ? "theater" : ""}`}>
        <span className="ev-eyebrow">{theater ? <><Presentation size={14} aria-hidden="true" /> Lecture Theater</> : <><Ticket size={14} aria-hidden="true" /> Events</>}</span>
        <h2>{theater ? "Weekend classes with our mentors" : "Live events and the crypto seminar"}</h2>
        <p>
          {theater
            ? "Every weekend the owners host a class: different mentors teach, take questions and share how they trade. Join live, or watch the video afterwards."
            : "Live sessions with the owners and the quarterly crypto seminar: assessments, interviews and teaching from confirmed guest traders. Choose how you join, from notes to a seat at the venue."}
        </p>
      </header>

      {theater && (
        <div className={`ev-access-banner ${data.mentorship ? "good" : ""}`}>
          {data.mentorship ? <Check size={18} aria-hidden="true" /> : <Info size={18} aria-hidden="true" />}
          <span>
            {data.mentorship
              ? "Your mentorship plan includes every weekend class, live and on video."
              : <>
                  Classes use tickets. Buy them in the <Link to="/dashboard/shop/loyalty">shop</Link> any time and keep them: a <strong>video ticket ($150)</strong> joins live and
                  keeps the recording and notes; a <strong>text ticket ($100)</strong> gives the notes. Pressing Join on a class uses one ticket.
                  {data.tickets && <> You have <strong>{data.tickets.video || 0} video</strong> and <strong>{data.tickets.text || 0} text</strong> ticket{(data.tickets.text || 0) === 1 ? "" : "s"}.</>}{" "}
                  Members with an active <Link to="/dashboard/mentorship">mentorship plan</Link> join every class free.
                </>}
          </span>
        </div>
      )}

      <section aria-labelledby="ev-up">
        <h3 id="ev-up" className="ev-section-title">Coming up</h3>
        {data.upcoming.length ? (
          <div className="ev-list">{data.upcoming.map((e) => <EventCard key={e.id} e={e} base={base} />)}</div>
        ) : (
          <div className="ev-empty">
            {theater ? <Presentation size={28} aria-hidden="true" /> : <CalendarDays size={28} aria-hidden="true" />}
            <p>{theater ? "The next weekend classes will be announced here." : "New events and the next seminar will be announced here."}</p>
          </div>
        )}
      </section>

      {data.past.length > 0 && (
        <section aria-labelledby="ev-past">
          <h3 id="ev-past" className="ev-section-title">Past</h3>
          <div className="ev-list past">{data.past.map((e) => <EventCard key={e.id} e={e} base={base} />)}</div>
        </section>
      )}
      <CartBar cart={cart} />
    </div>
  );
}

function TravelForm({ travel }) {
  const [f, setF] = useState({ fullName: "", departure: "", nationality: "", phone: "", dietary: "", notes: "", ...travel.details });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ ok: "", err: "" });
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setMsg({ ok: "", err: "" });
    try {
      await api.put(`/api/events/passes/${travel.passId}/travel`, f);
      setMsg({ ok: "Saved. The owners will contact you to book your flight and hotel.", err: "" });
    } catch (err) {
      setMsg({ ok: "", err: errText(err, "Couldn't save your details.") });
    } finally {
      setBusy(false);
    }
  };
  return (
    <form className="ev-travel" onSubmit={save}>
      <h4><Plane size={17} aria-hidden="true" /> Your travel details</h4>
      <p className="ev-muted">The owners use these to book your flight and hotel. Don't enter passport numbers here; they'll ask you directly when booking.</p>
      <div className="ev-travel-grid">
        <label>Full name as on your passport<input value={f.fullName} onChange={set("fullName")} required maxLength={120} /></label>
        <label>City or airport you'll fly from<input value={f.departure} onChange={set("departure")} required maxLength={160} /></label>
        <label>Nationality (for visas)<input value={f.nationality} onChange={set("nationality")} maxLength={80} /></label>
        <label>Phone<input value={f.phone} onChange={set("phone")} maxLength={40} /></label>
        <label>Dietary needs<input value={f.dietary} onChange={set("dietary")} maxLength={300} /></label>
        <label>Anything else<input value={f.notes} onChange={set("notes")} maxLength={1000} /></label>
      </div>
      {msg.err && <p className="ev-error" role="alert">{msg.err}</p>}
      {msg.ok && <p className="ev-ok">{msg.ok}</p>}
      <button type="submit" className="mx-btn mx-btn-primary" disabled={busy}>{busy ? "Saving…" : "Save travel details"}</button>
    </form>
  );
}

function ContentPanel({ e }) {
  const c = e.content || {};
  const has = Object.keys(c).length > 0;
  const via = e.access.via;
  const title =
    via === "mentorship"
      ? "Included with your mentorship plan"
      : e.kind === "class" && e.access.passes.length
        ? `You've joined: ${e.access.passes.map((p) => p.label.replace("Weekend class: ", "")).join(", ")}`
        : e.access.passes.length
          ? `Your pass: ${e.access.passes.map((p) => p.label).join(", ")}`
          : "Admin preview";
  return (
    <section className="ev-content" aria-label="Your access">
      <div className="ev-content-head">
        <span className="ev-tag good"><Check size={13} aria-hidden="true" /> {title}</span>
      </div>
      {c.streamUrl && (
        <a href={c.streamUrl} target="_blank" rel="noopener noreferrer" className="ev-link stream">
          <Video size={20} aria-hidden="true" /><span><strong>Join the live stream</strong><small>Opens at the start time</small></span><ExternalLink size={16} aria-hidden="true" />
        </a>
      )}
      {c.podcastUrl && (
        <a href={c.podcastUrl} target="_blank" rel="noopener noreferrer" className="ev-link">
          <Headphones size={20} aria-hidden="true" /><span><strong>Listen to the podcast</strong></span><ExternalLink size={16} aria-hidden="true" />
        </a>
      )}
      {c.recordingUrl && (
        <a href={c.recordingUrl} target="_blank" rel="noopener noreferrer" className="ev-link">
          <Video size={20} aria-hidden="true" /><span><strong>Watch the video</strong></span><ExternalLink size={16} aria-hidden="true" />
        </a>
      )}
      {c.venueDetails && (
        <div className="ev-venue"><MapPin size={18} aria-hidden="true" /><p>{c.venueDetails}</p></div>
      )}
      {c.text && (
        <div className="ev-notes"><h4><FileText size={16} aria-hidden="true" /> Notes</h4><p>{c.text}</p></div>
      )}
      {!has && <p className="ev-muted">The owners haven't added the links yet. They'll appear here before it starts.</p>}
      {e.travel && <TravelForm travel={e.travel} />}
    </section>
  );
}

// ---------- Joining a class with a ticket ----------
const TICKET_NAME = { video: "video ticket", text: "text ticket" };

function JoinPanel({ e, onJoined }) {
  const j = e.join;
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const left = (tier) => j.tickets?.[tier] || 0;
  const join = async (tier) => {
    setBusy(true);
    setError("");
    try {
      await api.post(`/api/events/${encodeURIComponent(e.slug)}/join`, { tier });
      setConfirm("");
      onJoined();
    } catch (err) {
      setError(errText(err, "You couldn't join just now. Please try again."));
    } finally {
      setBusy(false);
    }
  };
  const shopLink = <Link to="/dashboard/shop/loyalty" className="mx-btn mx-btn-secondary ev-add"><ShoppingCart size={14} aria-hidden="true" /> Buy tickets in the shop</Link>;
  const counts = <p className="ev-muted small">Your tickets: {left("video")} video · {left("text")} text</p>;

  let body;
  if (e.status === "cancelled") body = <p className="ev-muted">This class was cancelled. If you'd joined, your ticket is back on your account.</p>;
  else if (j.free) body = <p className="ev-tag good"><Check size={13} aria-hidden="true" /> Included with your mentorship plan</p>;
  else if (j.joined && !j.canUpgrade) body = <p className="ev-tag good"><Check size={13} aria-hidden="true" /> You've joined this class</p>;
  else if (e.over) body = <p className="ev-muted">This class has finished.</p>;
  else if (!j.open) {
    body = (
      <>
        <p>Opens {dayOf(j.opensAt)}, {timeOf(j.opensAt)} (15 minutes before it starts). Come back then and press Join: it uses one ticket.</p>
        {counts}
        {!left("video") && !left("text") && shopLink}
      </>
    );
  } else if (confirm) {
    body = (
      <div className="ev-confirm" role="group" aria-label="Confirm joining">
        <p>
          <strong>Join class</strong> uses <strong>1 {TICKET_NAME[confirm]}</strong>. You'll have {left(confirm) - 1} left.
        </p>
        <div className="ev-confirm-actions">
          <button type="button" className="mx-btn mx-btn-primary ev-add" disabled={busy} onClick={() => join(confirm)}>
            <Ticket size={14} aria-hidden="true" /> {busy ? "Joining..." : "Use 1 ticket and join"}
          </button>
          <button type="button" className="mx-btn mx-btn-secondary ev-add" disabled={busy} onClick={() => setConfirm("")}>Back</button>
        </div>
      </div>
    );
  } else {
    const upgrade = j.joined && j.canUpgrade;
    body = (
      <>
        <p className="ev-tag live"><Radio size={13} aria-hidden="true" /> Class is open now</p>
        {upgrade && <p className="ev-muted small">You joined with a text ticket. Use a video ticket to watch live and keep the recording.</p>}
        <button type="button" className="mx-btn mx-btn-primary ev-add ev-join" disabled={!left("video")} onClick={() => setConfirm("video")}>
          <Video size={15} aria-hidden="true" /> {upgrade ? "Upgrade to video" : "Join class"} · uses 1 video ticket
        </button>
        {!upgrade && (
          <button type="button" className="mx-btn mx-btn-secondary ev-add" disabled={!left("text")} onClick={() => setConfirm("text")}>
            <FileText size={15} aria-hidden="true" /> Notes only · uses 1 text ticket
          </button>
        )}
        {counts}
        {!left("video") && (upgrade || !left("text")) && shopLink}
      </>
    );
  }
  return (
    <section className="ev-card-plain ev-tiers ev-joinbox" aria-labelledby="ev-join-title">
      <h3 id="ev-join-title"><Ticket size={17} aria-hidden="true" /> Join this class</h3>
      {body}
      {error && <p className="ev-error" role="alert">{error}</p>}
      {!j.free && (
        <p className="ev-muted small">
          {j.ticketTypes.map((t) => `${t.tier === "video" ? "Video" : "Text"} ticket ${usd(t.priceUsd)}`).join(" · ")}. Tickets don't expire. Free with an active{" "}
          <Link to="/dashboard/mentorship">mentorship plan</Link>.
        </p>
      )}
    </section>
  );
}

function DetailPage({ kind }) {
  const { slug } = useParams();
  const theater = kind === "class";
  const base = theater ? "/dashboard/theater" : "/dashboard/events";
  const [state, setState] = useState({ loading: true, error: "", e: null, terms: [] });
  const { cart, toggle } = useCart();
  const load = useCallback(() => {
    api
      .get(`/api/events/${encodeURIComponent(slug)}`)
      .then((r) => setState({ loading: false, error: "", e: r.data.event, terms: r.data.terms }))
      .catch((err) => setState({ loading: false, error: errText(err, "Couldn't load this."), e: null, terms: [] }));
  }, [slug]);
  useEffect(load, [load]);

  const back = <Link to={base} className="ev-back"><ArrowLeft size={16} aria-hidden="true" /> {theater ? "Lecture Theater" : "All events"}</Link>;
  if (state.loading) return <AppLoader label="Loading..." compact />;
  if (state.error) return <div className="ev">{back}<p className="ev-error" role="alert">{state.error}</p></div>;
  const e = state.e;
  const k = KIND[e.kind] || KIND.event;
  const seminar = e.kind === "seminar";
  // One seminar level or class pass per cart: picking another replaces it.
  const pick = (t) => {
    if ((seminar || theater) && !cart.includes(t.item)) {
      const others = e.tiers.filter((x) => x.item !== t.item).map((x) => x.item);
      saveCart([...cart.filter((id) => !others.includes(id)), t.item]);
    } else toggle(t.item);
  };

  return (
    <div className="ev">
      {back}
      <header className={`ev-hero detail ${e.kind}`}>
        <span className="ev-eyebrow">{React.createElement(k.icon, { size: 14, "aria-hidden": true })} {k.label}{e.topic ? ` · ${e.topic}` : ""}</span>
        <h2>{e.title}</h2>
        <div className="ev-facts">
          <span><CalendarDays size={15} aria-hidden="true" /> {dayOf(e.startsAt)}, {timeOf(e.startsAt)}{e.endsAt ? `–${timeOf(e.endsAt)}` : ""} (your time)</span>
          {e.location && <span><MapPin size={15} aria-hidden="true" /> {e.location}</span>}
          {e.seatsLeft != null && !e.over && <span><Ticket size={15} aria-hidden="true" /> {e.seatsLeft} of {e.seats} seats left</span>}
        </div>
        {e.status === "cancelled" && <p className="ev-cancelled"><X size={16} aria-hidden="true" /> Cancelled. {theater ? "Tickets used on it come back to your account." : "Passes for it are refunded in Bitcoin."}</p>}
        {e.over && e.status !== "cancelled" && <p className="ev-muted">This has taken place.{e.access.via ? " Your recording and notes stay here." : ""}</p>}
      </header>

      <div className="ev-detail-grid">
        <div className="ev-detail-main">
          {e.access.via && <ContentPanel e={e} />}
          {e.description && <section className="ev-card-plain"><h3>About</h3><p className="ev-desc">{e.description}</p></section>}
          {e.speakers.length > 0 && (
            <section className="ev-card-plain">
              <h3>{theater ? "Taught by" : "Confirmed speakers"}</h3>
              <ul className="ev-people">
                {e.speakers.map((s) => (
                  <li key={s.name}><span className="ev-avatar" aria-hidden="true">{initials(s.name)}</span><span><strong>{s.name}</strong>{s.role && <small>{s.role}</small>}</span></li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <aside className="ev-detail-side">
          {theater && e.join && <JoinPanel e={e} onJoined={load} />}
          {!theater && (
          <section className="ev-card-plain ev-tiers" aria-labelledby="ev-tiers-title">
            <h3 id="ev-tiers-title"><Ticket size={17} aria-hidden="true" /> {seminar ? "Choose how you join" : "Passes"}</h3>
            {e.tiers.length ? (
              <ul>
                {e.tiers.map((t) => {
                  const inCart = cart.includes(t.item);
                  return (
                    <li key={t.tier} className={`${t.owned ? "owned" : ""} ${t.travel ? "travel" : ""}`}>
                      <div className="ev-tier-top">
                        <strong>{t.label}</strong>
                        <span className="ev-tier-price">{usd(t.priceUsd)}</span>
                      </div>
                      <span className="ev-tier-gives">{t.includes || t.gives.map((g) => GIVES[g]).join(" · ")}</span>
                      {t.owned ? (
                        <span className="ev-tag good"><Check size={13} aria-hidden="true" /> Yours</span>
                      ) : t.covered ? (
                        <span className="ev-muted small">Included in your pass</span>
                      ) : t.soldOut ? (
                        <span className="ev-muted small">Sold out</span>
                      ) : t.available ? (
                        <button type="button" className={`mx-btn ${inCart ? "mx-btn-secondary" : "mx-btn-primary"} ev-add`} onClick={() => pick(t)} aria-pressed={inCart}>
                          {inCart ? <><Check size={14} aria-hidden="true" /> In cart</> : "Add to cart"}
                        </button>
                      ) : (
                        <span className="ev-muted small"><Lock size={12} aria-hidden="true" /> Not on sale</span>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="ev-muted">No passes on sale.</p>
            )}
            {seminar && <p className="ev-muted small">Each level includes the ones above it in this list.</p>}
          </section>
          )}
          {e.travelTerms && (
            <details className="ev-card-plain ev-terms">
              <summary>Travel pack refund terms</summary>
              <p>{e.travelTerms}</p>
            </details>
          )}
          <details className="ev-card-plain ev-terms">
            <summary>{theater ? "Ticket terms" : "Pass terms"}</summary>
            <ul>{state.terms.map((t) => <li key={t}>{t}</li>)}</ul>
          </details>
        </aside>
      </div>
      <CartBar cart={cart} />
    </div>
  );
}

export const EventsPage = () => <ListPage kind="events" />;
export const TheaterPage = () => <ListPage kind="class" />;
export const EventDetailPage = () => <DetailPage kind="events" />;
export const ClassDetailPage = () => <DetailPage kind="class" />;
