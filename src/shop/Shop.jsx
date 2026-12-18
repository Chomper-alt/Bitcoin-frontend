// src/shop/Shop.jsx
// The shop (it replaced the old wallet), in two sections:
//   Personalization: app themes (and future skins)
//   Loyalty: growth items such as the EXP boost
// Members add anything to one cart and pay for it with a single Bitcoin invoice. Items have no
// cash value, can't be resold and unlock nothing financial. Themes can be previewed for free.
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate, useParams } from "react-router-dom";
import { CalendarDays, ChartColumn, Check, Eye, FileText, Info, LineChart, Lock, Mic, Minus, Palette, Plus, Presentation, Rewind, Sparkles, Store, ShoppingCart, Ticket, Trash2, TrendingUp, Video, X, Zap } from "lucide-react";
import api from "../utils/axiosInstance";
import AppLoader from "../components/AppLoader";
import { useUser } from "../contexts/UserContext";
import { InvoiceView } from "../learn/AcademyPlans";
import { usd } from "../learn/price";
import { applyVipTheme, previewTheme } from "../vip/levels";
import { SHOP_THEMES } from "./items";
import { loadCart, saveCart } from "./cart";
import "../learn/plans.css";
import "./shop.css";

const errText = (err, fallback) => err?.response?.data?.message || fallback;
const fmtDate = (d) => new Date(d).toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" });

// Weekend class tickets go in the cart as one line per kind: "ticket:<kind>:<how many>".
const TICKET_RE = /^ticket:([a-z]+):(\d{1,2})$/;
const ticketLine = (id, types) => {
  const m = TICKET_RE.exec(id);
  const t = m && types.find((x) => x.tier === m[1]);
  const qty = m ? Number(m[2]) : 0;
  if (!t || qty < 1 || qty > 10) return null;
  return { id, kind: "ticket", tier: t.tier, qty, priceUsd: qty * t.priceUsd, owned: false, name: `${qty} × ${t.tier === "video" ? "video" : "text"} class ticket${qty === 1 ? "" : "s"}` };
};

/** Every buyable thing as { id, name, priceUsd, owned, kind }, for the cart and checkout. */
function useShopItems(home, events, ticketIds) {
  return useMemo(() => {
    const out = [];
    for (const id of new Set(ticketIds)) {
      const line = ticketLine(id, home?.tickets?.types || []);
      if (line) out.push(line);
    }
    for (const i of home?.items || []) {
      out.push({ id: i.id, kind: i.kind, priceUsd: i.priceUsd, owned: i.owned, name: i.kind === "theme" ? `${SHOP_THEMES[i.theme]?.label || i.label} theme` : i.label });
    }
    for (const e of events || []) {
      for (const t of e.tiers || []) out.push({ id: t.item, kind: "pass", priceUsd: t.priceUsd, owned: t.owned, name: `${e.title}: ${t.label}`, buyable: t.available });
    }
    return out;
  }, [home, events, ticketIds]);
}

/** Weekend class tickets: bought any time, kept, and used one at a time when joining a class. */
function ClassTickets({ tickets, cart, setCartIds, open }) {
  const [qty, setQty] = useState({ video: 1, text: 1 });
  const inCart = (tier) => cart.find((id) => id.startsWith(`ticket:${tier}:`));
  const add = (tier) => setCartIds([...cart.filter((id) => !id.startsWith(`ticket:${tier}:`)), `ticket:${tier}:${qty[tier] || 1}`]);
  const remove = (tier) => setCartIds(cart.filter((id) => !id.startsWith(`ticket:${tier}:`)));
  return (
    <section className="sh-tickets" aria-labelledby="sh-tickets-title">
      <div className="sh-section-head">
        <h3 id="sh-tickets-title"><Ticket size={18} aria-hidden="true" /> Weekend class tickets</h3>
        <span className="sh-muted">Buy now, keep them, and use one when you join a class.</span>
      </div>
      <div className="sh-ticket-grid">
        {tickets.types.map((t) => {
          const have = tickets.balance?.[t.tier]?.left || 0;
          const line = inCart(t.tier);
          const n = qty[t.tier] || 1;
          return (
            <article key={t.tier} className="sh-ticket">
              <span className="sh-ticket-icon">{t.tier === "video" ? <Video size={22} aria-hidden="true" /> : <FileText size={22} aria-hidden="true" />}</span>
              <div className="sh-ticket-body">
                <strong>{t.tier === "video" ? "Video ticket" : "Text ticket"}</strong>
                <span className="sh-muted">{t.tier === "video" ? "Join a class live and keep its recording and notes." : "The notes for one class."}</span>
                <span className="sh-ticket-have">You have {have}</span>
              </div>
              <div className="sh-ticket-buy">
                <span className="sh-price">{usd(t.priceUsd)}</span>
                {!open ? (
                  <span className="sh-soon"><Lock size={14} aria-hidden="true" /> Opens soon</span>
                ) : line ? (
                  <>
                    <span className="sh-owned"><Check size={14} aria-hidden="true" /> {line.split(":")[2]} in cart</span>
                    <button type="button" className="sh-link" onClick={() => remove(t.tier)}>Remove</button>
                  </>
                ) : (
                  <>
                    <div className="sh-qty" role="group" aria-label={`How many ${t.tier} tickets`}>
                      <button type="button" onClick={() => setQty({ ...qty, [t.tier]: Math.max(1, n - 1) })} disabled={n <= 1} aria-label="One fewer"><Minus size={14} aria-hidden="true" /></button>
                      <span aria-live="polite">{n}</span>
                      <button type="button" onClick={() => setQty({ ...qty, [t.tier]: Math.min(tickets.maxPerOrder || 10, n + 1) })} disabled={n >= (tickets.maxPerOrder || 10)} aria-label="One more"><Plus size={14} aria-hidden="true" /></button>
                    </div>
                    <button type="button" className="mx-btn mx-btn-primary sh-buy" onClick={() => add(t.tier)}>Add · {usd(n * t.priceUsd)}</button>
                  </>
                )}
              </div>
            </article>
          );
        })}
      </div>
      <p className="sh-muted sh-ticket-how">
        When a class opens (15 minutes before it starts), press <strong>Join class</strong> on its page in the <Link to="/dashboard/theater">Lecture Theater</Link>: it uses one ticket.
        Tickets don't expire, and one used on a class that's cancelled comes back. Free with an active mentorship plan.
      </p>
    </section>
  );
}

/** A small working copy of the app, drawn in the theme's own colours. */
function ThemePreview({ theme }) {
  return (
    <div className="theme-scope" data-shop-theme={theme} aria-hidden="true">
      <div className="tp-side">
        <span className="tp-logo" />
        <span className="tp-nav on" />
        <span className="tp-nav" />
        <span className="tp-nav" />
        <span className="tp-nav" />
      </div>
      <div className="tp-main">
        <span className="tp-title" />
        <div className="tp-card">
          <svg viewBox="0 0 100 30" preserveAspectRatio="none">
            <path d="M0 24 L12 20 L24 22 L36 14 L48 16 L60 9 L72 12 L84 5 L100 7" fill="none" stroke="var(--accent)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          </svg>
          <span className="tp-line" />
          <span className="tp-line short" />
        </div>
        <span className="tp-btn" />
      </div>
    </div>
  );
}

function Checkout({ items, home, invoice: openInvoice, onPaid, onBack }) {
  const [accept, setAccept] = useState(false);
  const [invoice, setInvoice] = useState(openInvoice || null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);
  const [checkMessage, setCheckMessage] = useState("");
  const total = items.reduce((s, i) => s + i.priceUsd, 0);

  const create = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await api.post("/api/shop/invoices", { items: items.map((i) => i.id), acceptTerms: accept });
      setInvoice(res.data.invoice);
    } catch (err) {
      setError(errText(err, "We couldn't create your invoice. Please try again."));
    } finally {
      setBusy(false);
    }
  };
  const check = useCallback(
    async (quiet = false) => {
      if (!invoice) return;
      if (!quiet) {
        setChecking(true);
        setCheckMessage("");
      }
      try {
        const res = await api.post(`/api/academy/invoices/${invoice.id}/check`);
        const next = res.data.invoice || res.data;
        setInvoice(next);
        if (next.status === "paid") onPaid();
        else if (!quiet) setCheckMessage("Not confirmed yet. We'll keep checking automatically.");
      } catch (err) {
        if (!quiet) setCheckMessage(errText(err, "Couldn't check just now. We'll keep checking automatically."));
      } finally {
        if (!quiet) setChecking(false);
      }
    },
    [invoice, onPaid]
  );

  useEffect(() => {
    if (!invoice || invoice.status === "paid") return undefined;
    const t = setInterval(() => document.visibilityState === "visible" && check(true), 30000);
    return () => clearInterval(t);
  }, [invoice, check]);

  if (invoice && invoice.status !== "paid") {
    return (
      <div className="sh-checkout">
        <InvoiceView
          invoice={invoice}
          isTest={home.payments.testMode}
          subject={null}
          onCheck={() => check()}
          checking={checking}
          checkMessage={checkMessage}
          onChangePlan={invoice.pendingSats || invoice.receivedSats ? null : () => { setInvoice(null); onBack(); }}
        />
      </div>
    );
  }

  return (
    <section className="sh-checkout sh-panel" aria-labelledby="sh-checkout-title">
      <div className="sh-checkout-head">
        <h3 id="sh-checkout-title"><ShoppingCart size={18} aria-hidden="true" /> Checkout</h3>
        <button type="button" className="sh-link" onClick={onBack}>Back to the shop</button>
      </div>
      <ul className="sh-lines">
        {items.map((i) => (
          <li key={i.id}>
            <span>{i.name}</span>
            <strong>{usd(i.priceUsd)}</strong>
          </li>
        ))}
        <li className="total">
          <span>Total, paid in Bitcoin</span>
          <strong>{usd(total)}</strong>
        </li>
      </ul>
      <ul className="sh-terms">
        {home.terms.points.map((t) => <li key={t}>{t}</li>)}
        {items.some((i) => i.kind === "pass") && (
          <li>Each pass is for the one event or class it names. If MetaTrader X cancels it, the pass is refunded in Bitcoin; travel packs follow the refund terms shown on their event.</li>
        )}
      </ul>
      <label className="sh-accept">
        <input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} />
        <span>I accept these terms</span>
      </label>
      {error && <p className="sh-error" role="alert">{error}</p>}
      <button type="button" className="mx-btn mx-btn-primary" onClick={create} disabled={!accept || busy}>
        {busy ? "Creating invoice…" : `Pay ${usd(total)} in Bitcoin`}
      </button>
    </section>
  );
}

// ---------- Sections ----------
function Personalization({ themes, current, preview, startPreview, stopPreview, chooseTheme, saving, cartButton, themeError }) {
  return (
    <section aria-labelledby="sh-themes-title">
      <div className="sh-section-head">
        <h3 id="sh-themes-title"><Palette size={18} aria-hidden="true" /> UI and themes</h3>
        <span className="sh-muted">Each theme redesigns the whole app. Preview any of them free. More skins are on the way.</span>
      </div>
      {themeError && <p className="sh-error" role="alert">{themeError}</p>}
      <div className="sh-grid">
        {themes.map((t) => {
          const meta = SHOP_THEMES[t.theme] || {};
          const inUse = current === t.theme;
          return (
            <article key={t.id} className={`sh-item ${t.premium ? "premium" : ""} ${inUse ? "in-use" : ""} ${preview === t.theme ? "previewing" : ""}`}>
              <ThemePreview theme={t.theme} />
              <div className="sh-item-body">
                <div className="sh-item-top">
                  <strong>{meta.label}</strong>
                  {t.premium ? <span className="sh-tag">Premium</span> : <span className="sh-colour">{meta.colour}</span>}
                  {t.owned && <span className="sh-owned small"><Check size={12} aria-hidden="true" /> Owned</span>}
                </div>
                <ul className="sh-features">
                  {(meta.features || []).map((f) => <li key={f}><Check size={13} aria-hidden="true" /> {f}</li>)}
                </ul>
              </div>
              <div className="sh-item-foot">
                {t.owned ? (
                  <button type="button" className={`mx-btn ${inUse ? "mx-btn-secondary" : "mx-btn-primary"} sh-buy wide`} onClick={() => chooseTheme(t.theme)} disabled={inUse || Boolean(saving)}>
                    {inUse ? <><Check size={14} aria-hidden="true" /> In use</> : saving === t.theme ? "Saving…" : "Use theme"}
                  </button>
                ) : (
                  <div className="sh-item-actions">
                    {preview === t.theme ? (
                      <button type="button" className="mx-btn mx-btn-secondary sh-buy" onClick={stopPreview}><X size={14} aria-hidden="true" /> Stop</button>
                    ) : (
                      <button type="button" className="mx-btn mx-btn-secondary sh-buy" onClick={() => startPreview(t.theme)}><Eye size={14} aria-hidden="true" /> Preview</button>
                    )}
                    {cartButton(t.id, t.priceUsd)}
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
      {current.startsWith("shop-") && (
        <button type="button" className="sh-link sh-reset" onClick={() => chooseTheme("classic")} disabled={Boolean(saving)}>Switch back to Classic Blue</button>
      )}
    </section>
  );
}

const PASS_CARDS = [
  { to: "/dashboard/events", icon: CalendarDays, title: "Event pass", price: "$200", text: "Join a live event: the stream, the podcast, the recording and the notes." },
  { to: "/dashboard/theater", icon: Presentation, title: "Weekend classes", price: "Tickets above", text: "See the upcoming classes in the Lecture Theater and join with a ticket when one opens." },
  { to: "/dashboard/events", icon: Mic, title: "Crypto seminar passes", price: "From $100", text: "The quarterly seminar: text, podcast, live stream or a seat at the venue, and travel packs with flights and hotel." },
];

// Practice tools sold in the shop, with where each one opens.
const TOOL_PAGES = {
  "tool-replay": { to: "/dashboard/trade/replay", open: "Open Market Replay", icon: Rewind, note: "Results in a replay are for your own learning: they don't count towards practice stats, mentorship or XP, and past prices don't predict future ones." },
  "tool-analytics": { to: "/dashboard/trade/analytics", open: "Open Analytics", icon: ChartColumn, note: "It looks back at your practice trades only: it gives no trading signals, and past results don't predict future ones." },
};

function Loyalty({ boost, multiplier, cartButton, tickets, tools = [] }) {
  return (
    <section aria-labelledby="sh-loyalty-title">
      <div className="sh-section-head">
        <h3 id="sh-loyalty-title"><TrendingUp size={18} aria-hidden="true" /> Growth items</h3>
        <span className="sh-muted">Level up faster. More growth items are on the way.</span>
      </div>
      <section className={`sh-boost ${boost.owned ? "owned" : ""}`} aria-labelledby="sh-boost-title">
        <div className="sh-boost-art" aria-hidden="true">
          <Zap size={34} />
          <span>{multiplier}×</span>
        </div>
        <div className="sh-boost-body">
          <span className="sh-eyebrow"><Sparkles size={14} aria-hidden="true" /> Boost</span>
          <h3 id="sh-boost-title">{boost.label}</h3>
          <p>Gain 200% more XP from every source: chapters, books, tracks and practice wins. It counts everything you do from the day it's paid, and it's yours for good.</p>
          <p className="sh-muted">XP moves you up the VIP levels, which unlock badges and app themes. It has no cash value.</p>
        </div>
        <div className="sh-boost-side">
          {boost.owned ? (
            <>
              <span className="sh-owned"><Check size={15} aria-hidden="true" /> Active</span>
              <span className="sh-muted">Since {fmtDate(boost.ownedAt)}</span>
              <Link to="/dashboard/vip" className="mx-btn mx-btn-secondary">See your XP</Link>
            </>
          ) : (
            <>
              <span className="sh-price">{usd(boost.priceUsd)}</span>
              <span className="sh-muted">one payment</span>
              {cartButton(boost.id, boost.priceUsd)}
            </>
          )}
        </div>
      </section>
      {tools.length > 0 && (
        <>
          <div className="sh-section-head loy-passes-head">
            <h3><LineChart size={18} aria-hidden="true" /> Trading tools</h3>
            <span className="sh-muted">Pro tools for practice trading. Practice money only.</span>
          </div>
          {tools.map((t) => {
            const page = TOOL_PAGES[t.id];
            const Icon = page?.icon || LineChart;
            return (
              <section key={t.id} className={`sh-boost sh-tool ${t.owned ? "owned" : ""}`} aria-labelledby={`sh-tool-${t.id}`}>
                <div className="sh-boost-art" aria-hidden="true"><Icon size={34} /></div>
                <div className="sh-boost-body">
                  <span className="sh-eyebrow"><Sparkles size={14} aria-hidden="true" /> Tool</span>
                  <h3 id={`sh-tool-${t.id}`}>{t.label}</h3>
                  <p>{t.description}</p>
                  {page?.note && <p className="sh-muted">{page.note}</p>}
                </div>
                <div className="sh-boost-side">
                  {t.owned ? (
                    <>
                      <span className="sh-owned"><Check size={15} aria-hidden="true" /> Yours</span>
                      {page && <Link to={page.to} className="mx-btn mx-btn-secondary">{page.open}</Link>}
                    </>
                  ) : (
                    <>
                      <span className="sh-price">{usd(t.priceUsd)}</span>
                      <span className="sh-muted">one payment</span>
                      {cartButton(t.id, t.priceUsd)}
                      {page && <Link to={page.to} className="sh-link">See how it works</Link>}
                    </>
                  )}
                </div>
              </section>
            );
          })}
        </>
      )}
      {tickets}
      <div className="sh-section-head loy-passes-head">
        <h3><CalendarDays size={18} aria-hidden="true" /> Events and classes</h3>
        <span className="sh-muted">Event passes are for one event: pick it first.</span>
      </div>
      <div className="loy-passes">
        {PASS_CARDS.map((p) => (
          <Link key={p.title} to={p.to} className="loy-pass">
            <span className="loy-pass-icon">{React.createElement(p.icon, { size: 20, "aria-hidden": true })}</span>
            <span className="loy-pass-body">
              <strong>{p.title}</strong>
              <span>{p.text}</span>
            </span>
            <span className="loy-pass-price">{p.price}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

// ---------- Page ----------
const SECTIONS = [
  { key: "personalization", to: "/dashboard/shop", label: "Personalization", icon: Palette, end: true },
  { key: "loyalty", to: "/dashboard/shop/loyalty", label: "Loyalty", icon: TrendingUp },
];

export default function Shop() {
  const { section = "personalization" } = useParams();
  const navigate = useNavigate();
  const { user, setUser } = useUser();
  const [home, setHome] = useState(null);
  const [events, setEvents] = useState([]);
  const [error, setError] = useState("");
  const location = useLocation();
  const [cart, setCart] = useState(loadCart);
  const [checkout, setCheckout] = useState(false);
  const [saving, setSaving] = useState("");
  const [themeError, setThemeError] = useState("");
  const current = user?.vipTheme || "classic";
  const topRef = useRef(null);

  // Try a theme before buying it: shown on this page only, never saved.
  const [preview, setPreview] = useState("");
  const currentRef = useRef(current);
  currentRef.current = current;
  const previewing = useRef(false);
  useEffect(
    () => () => {
      if (previewing.current) previewTheme(currentRef.current);
    },
    []
  );
  const startPreview = (theme) => {
    previewing.current = true;
    setPreview(theme);
    previewTheme(theme);
  };
  const stopPreview = () => {
    previewing.current = false;
    setPreview("");
    previewTheme(currentRef.current);
  };

  const load = useCallback(async () => {
    try {
      const [shop, ev] = await Promise.all([
        api.get("/api/shop"),
        api.get("/api/events").catch(() => ({ data: { upcoming: [] } })),
      ]);
      setHome(shop.data);
      setEvents(ev.data.upcoming || []);
      setError("");
      if (shop.data.invoice && shop.data.invoice.status !== "paid") setCheckout(true);
    } catch (err) {
      setError(errText(err, "The shop couldn't be loaded. Please try again."));
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const ticketIds = useMemo(() => [...cart, ...(home?.invoice?.items || [])].filter((id) => TICKET_RE.test(id)), [cart, home]);
  const all = useShopItems(home, events, ticketIds);
  // Event pages send members here to pay ("Go to checkout").
  useEffect(() => {
    if (location.state?.checkout && home && loadCart().length) setCheckout(true);
  }, [location.state, home]);
  // Drop anything already owned or no longer for sale from the cart.
  useEffect(() => {
    if (!home) return;
    setCart((c) => {
      const next = c.filter((id) => all.some((i) => i.id === id && !i.owned && i.buyable !== false));
      if (next.length === c.length) return c; // unchanged: keep the same array so this doesn't loop
      saveCart(next);
      return next;
    });
  }, [home, all]);

  const setCartIds = (ids) => {
    setCart(ids);
    saveCart(ids);
  };
  const toggleCart = (id) => setCartIds(cart.includes(id) ? cart.filter((x) => x !== id) : [...cart, id]);

  const chooseTheme = async (theme) => {
    if (theme === current || saving) return;
    previewing.current = false;
    setPreview("");
    setSaving(theme);
    setThemeError("");
    const before = current;
    applyVipTheme(theme);
    try {
      await api.put("/api/vip/theme", { theme });
      setUser?.((u) => (u ? { ...u, vipTheme: theme } : u));
    } catch (err) {
      applyVipTheme(before);
      setThemeError(errText(err, "That theme couldn't be saved. Please try again."));
    } finally {
      setSaving("");
    }
  };

  const cartItems = all.filter((i) => cart.includes(i.id));
  const cartTotal = cartItems.reduce((s, i) => s + i.priceUsd, 0);

  if (error && !home) {
    return (
      <div className="sh">
        <p className="sh-error" role="alert">{error}</p>
        <button type="button" className="mx-btn mx-btn-secondary" onClick={load}>Try again</button>
      </div>
    );
  }
  if (!home) return <AppLoader label="Loading the shop..." compact />;

  const boost = home.items.find((i) => i.kind === "boost");
  const themes = home.items.filter((i) => i.kind === "theme");
  const ownedCount = home.items.filter((i) => i.owned).length;
  const openInvoice = home.invoice && home.invoice.status !== "paid" ? home.invoice : null;
  const checkoutItems = openInvoice ? all.filter((i) => (openInvoice.items || [openInvoice.plan]).includes(i.id)) : cartItems;

  const paid = () => {
    setCartIds([]);
    setCheckout(false);
    load();
  };
  const goCheckout = () => {
    stopPreview();
    setCheckout(true);
    topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const cartButton = (id, priceUsd, wide = false) => {
    if (!home.payments.open) return <span className="sh-soon"><Lock size={14} aria-hidden="true" /> Opens soon</span>;
    const inCart = cart.includes(id);
    return (
      <button type="button" className={`mx-btn ${inCart ? "mx-btn-secondary sh-incart" : "mx-btn-primary"} sh-buy ${wide ? "" : ""}`} onClick={() => toggleCart(id)} aria-pressed={inCart}>
        {inCart ? <><Check size={14} aria-hidden="true" /> In cart</> : <>Add · {usd(priceUsd)}</>}
      </button>
    );
  };

  if (checkout && checkoutItems.length) {
    return (
      <div className="sh" ref={topRef}>
        <Checkout items={checkoutItems} home={home} invoice={openInvoice} onPaid={paid} onBack={() => { setCheckout(false); load(); }} />
      </div>
    );
  }

  return (
    <div className="sh" ref={topRef}>
      <header className="sh-hero">
        <div>
          <span className="sh-eyebrow"><Store size={14} aria-hidden="true" /> Shop</span>
          <h2>Make MetaTrader X yours</h2>
          <p>Redesign the app, grow faster, add pro trading tools like Market Replay and Advanced Analytics, and get tickets for events and weekend classes. Add anything to your cart and pay once in Bitcoin.</p>
        </div>
        <div className="sh-hero-stat">
          <strong>{ownedCount}</strong>
          <span>items owned</span>
        </div>
      </header>

      <nav className="cat-tabs" aria-label="Shop sections">
        {SECTIONS.map((s) => (
          <NavLink key={s.key} to={s.to} end={s.end} className={() => `cat-tab ${section === s.key ? "on" : ""}`}>
            {React.createElement(s.icon, { size: 16, "aria-hidden": true })}
            <span>{s.label}</span>
          </NavLink>
        ))}
      </nav>

      {home.payments.testMode && (
        <p className="sh-note"><Info size={16} aria-hidden="true" /> Test mode: payments use the Bitcoin test network and only admins can pay. Items bought in test mode don't carry over to the live shop.</p>
      )}

      {preview && (
        <div className="sh-previewing" role="status">
          <Eye size={16} aria-hidden="true" />
          <span>Previewing <strong>{SHOP_THEMES[preview]?.label}</strong>. Your own theme comes back when you leave the shop.</span>
          {(() => {
            const item = themes.find((t) => t.theme === preview);
            return item && !item.owned ? cartButton(item.id, item.priceUsd) : null;
          })()}
          <button type="button" className="mx-btn mx-btn-secondary" onClick={stopPreview}>Stop preview</button>
        </div>
      )}

      {section === "loyalty" ? (
        <Loyalty
          boost={boost}
          multiplier={home.xpMultiplier}
          cartButton={cartButton}
          tools={home.items.filter((i) => i.kind === "tool")}
          tickets={home.tickets ? <ClassTickets tickets={home.tickets} cart={cart} setCartIds={setCartIds} open={home.payments.open} /> : null}
        />
      ) : section === "personalization" ? (
        <Personalization themes={themes} current={current} preview={preview} startPreview={startPreview} stopPreview={stopPreview} chooseTheme={chooseTheme} saving={saving} cartButton={cartButton} themeError={themeError} />
      ) : (
        <p className="sh-muted">
          That section doesn't exist. <button type="button" className="sh-link" onClick={() => navigate("/dashboard/shop")}>Open the shop</button>
        </p>
      )}

      <p className="sh-fine">
        Shop items have no cash value and can't be sold, transferred or withdrawn. They unlock no trading or money
        features. Receipts are under <Link to="/dashboard/purchases">Purchases</Link>.
      </p>

      {cartItems.length > 0 && (
        <aside className="sh-cart" aria-label="Your cart">
          <span className="sh-cart-icon"><ShoppingCart size={18} aria-hidden="true" /><b>{cartItems.length}</b></span>
          <div className="sh-cart-items">
            {cartItems.map((i) => (
              <span key={i.id} className="sh-chip">
                {i.name}
                <button type="button" onClick={() => toggleCart(i.id)} aria-label={`Remove ${i.name} from the cart`}><X size={12} aria-hidden="true" /></button>
              </span>
            ))}
          </div>
          <div className="sh-cart-total">
            <span>Total</span>
            <strong>{usd(cartTotal)}</strong>
          </div>
          <button type="button" className="sh-link sh-clear" onClick={() => setCartIds([])} aria-label="Empty the cart"><Trash2 size={15} aria-hidden="true" /></button>
          <button type="button" className="mx-btn mx-btn-primary" onClick={goCheckout}>Checkout</button>
        </aside>
      )}
    </div>
  );
}
