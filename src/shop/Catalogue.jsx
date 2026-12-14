// src/shop/Catalogue.jsx
// The catalogue (it grew out of the shop, which replaced the old wallet), in three sections:
//   Personalization: app themes (and future skins)
//   NFT: digital collectibles recorded on MetaTrader X (not blockchain tokens)
//   Loyalty: growth items such as the EXP boost
// Members add anything to one cart and pay for it with a single Bitcoin invoice. Items have no
// cash value, can't be resold and unlock nothing financial. Themes can be previewed for free.
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CalendarDays, Check, Eye, Gem, Gift, Info, Lock, Mic, Palette, Presentation, Sparkles, Store, ShoppingCart, Ticket, Trash2, TrendingUp, X, Zap } from "lucide-react";
import api from "../utils/axiosInstance";
import AppLoader from "../components/AppLoader";
import { useUser } from "../contexts/UserContext";
import { InvoiceView } from "../learn/AcademyPlans";
import { usd } from "../learn/price";
import { applyVipTheme, previewTheme } from "../vip/levels";
import { normalizeImageUrl } from "../utils/normalizeImageUrl";
import { SHOP_THEMES } from "./items";
import { RARITY, editionText } from "./nft";
import { loadCart, saveCart } from "./cart";
import "../learn/plans.css";
import "./shop.css";

const errText = (err, fallback) => err?.response?.data?.message || fallback;
const fmtDate = (d) => new Date(d).toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" });

/** Every buyable thing as { id, name, priceUsd, owned, kind }, for the cart and checkout. */
function useCatalogueItems(home, collectibles, events) {
  return useMemo(() => {
    const out = [];
    for (const i of home?.items || []) {
      out.push({ id: i.id, kind: i.kind, priceUsd: i.priceUsd, owned: i.owned, name: i.kind === "theme" ? `${SHOP_THEMES[i.theme]?.label || i.label} theme` : i.label });
    }
    for (const c of collectibles || []) {
      out.push({ id: c.item, kind: "nft", priceUsd: c.priceUsd, owned: Boolean(c.owned), name: c.name, buyable: c.status === "live" && c.forSale && !c.soldOut });
    }
    for (const e of events || []) {
      for (const t of e.tiers || []) out.push({ id: t.item, kind: "pass", priceUsd: t.priceUsd, owned: t.owned, name: `${e.title}: ${t.label}`, buyable: t.available });
    }
    return out;
  }, [home, collectibles, events]);
}

export function RarityBadge({ rarity }) {
  const r = RARITY[rarity] || RARITY.common;
  return <span className="nft-rarity" style={{ "--rarity": r.color }}>{r.label}</span>;
}

export function Artwork({ src, name, className = "" }) {
  const url = normalizeImageUrl(src);
  return url ? <img className={`nft-art ${className}`} src={url} alt={name} loading="lazy" /> : <span className={`nft-art empty ${className}`} aria-hidden="true"><Gem size={32} /></span>;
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
        <button type="button" className="sh-link" onClick={onBack}>Back to the catalogue</button>
      </div>
      <ul className="sh-lines">
        {items.map((i) => (
          <li key={i.id}>
            <span>{i.name}{i.kind === "nft" ? " (collectible)" : ""}</span>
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
        {items.some((i) => i.kind === "nft") && (
          <li>Collectibles are digital collectibles recorded on MetaTrader X, not blockchain NFTs. Limited editions are numbered in the order payments confirm; if one sells out before your payment confirms, it is refunded.</li>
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
  { to: "/dashboard/theater", icon: Presentation, title: "Weekend class passes", price: "$100 / $150", text: "Text pass ($100): the class notes. Video pass ($150): join the class live and watch the recording, notes included. Free with an active mentorship plan." },
  { to: "/dashboard/events", icon: Mic, title: "Crypto seminar passes", price: "From $100", text: "The quarterly seminar: text, podcast, live stream or a seat at the venue, and travel packs with flights and hotel." },
];

function Loyalty({ boost, multiplier, cartButton }) {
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
      <div className="sh-section-head loy-passes-head">
        <h3><Ticket size={18} aria-hidden="true" /> Passes</h3>
        <span className="sh-muted">Pick the event or class first; the pass is for that one.</span>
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

function NftCard({ c, cartButton }) {
  return (
    <article className={`nft-card ${c.soldOut && !c.owned ? "sold" : ""}`} style={{ "--rarity": (RARITY[c.rarity] || RARITY.common).color }}>
      <Link to={`/dashboard/catalogue/nft/${c.slug}`} className="nft-card-art" aria-label={`${c.name}: details`}>
        <Artwork src={c.image} name={c.name} />
        {c.owned && <span className="nft-owned"><Check size={12} aria-hidden="true" /> #{c.owned.serial}</span>}
      </Link>
      <div className="nft-card-body">
        <div className="nft-card-top">
          <RarityBadge rarity={c.rarity} />
          <span className="sh-muted">{editionText(c)}</span>
        </div>
        <Link to={`/dashboard/catalogue/nft/${c.slug}`} className="nft-card-name">{c.name}</Link>
      </div>
      <div className="nft-card-foot">
        {c.owned ? (
          <Link to="/dashboard/collection" className="mx-btn mx-btn-secondary sh-buy wide">In your collection</Link>
        ) : !c.forSale ? (
          <span className="sh-soon"><Gift size={14} aria-hidden="true" /> Given by the owners</span>
        ) : c.soldOut ? (
          <span className="sh-soon">Sold out</span>
        ) : (
          <>
            <span className="nft-price">{usd(c.priceUsd)}</span>
            {cartButton(c.item, c.priceUsd, true)}
          </>
        )}
      </div>
    </article>
  );
}

function NftMarket({ collectibles, cartButton }) {
  const [rarity, setRarity] = useState("all");
  const shown = collectibles.filter((c) => c.status === "live" && (rarity === "all" || c.rarity === rarity));
  return (
    <section aria-labelledby="sh-nft-title">
      <div className="sh-section-head">
        <h3 id="sh-nft-title"><Gem size={18} aria-hidden="true" /> NFT collectibles</h3>
        <Link to="/dashboard/collection" className="sh-link">My collection</Link>
      </div>
      <p className="sh-note nft-note">
        <Info size={16} aria-hidden="true" /> Digital collectibles recorded on MetaTrader X, each with its own number and ID.
        They aren't blockchain tokens, have no cash value and can't be resold.
      </p>
      <div className="nft-filters" role="tablist" aria-label="Rarity">
        {[["all", "All"], ...Object.entries(RARITY).map(([k, v]) => [k, v.label])].map(([k, label]) => (
          <button key={k} type="button" role="tab" aria-selected={rarity === k} className={rarity === k ? "on" : ""} onClick={() => setRarity(k)}>{label}</button>
        ))}
      </div>
      {shown.length ? (
        <div className="nft-grid">
          {shown.map((c) => <NftCard key={c.id} c={c} cartButton={cartButton} />)}
        </div>
      ) : (
        <div className="nft-empty">
          <Gem size={28} aria-hidden="true" />
          <p>{collectibles.length ? "Nothing with this rarity right now." : "The first collectibles are on their way. Check back soon."}</p>
        </div>
      )}
    </section>
  );
}

function NftDetail({ slug, cartButton }) {
  const [state, setState] = useState({ loading: true, error: "", c: null });
  useEffect(() => {
    let live = true;
    api
      .get(`/api/catalogue/collectibles/${encodeURIComponent(slug)}`)
      .then((res) => live && setState({ loading: false, error: "", c: res.data.collectible }))
      .catch((err) => live && setState({ loading: false, error: errText(err, "This collectible couldn't be loaded."), c: null }));
    return () => {
      live = false;
    };
  }, [slug]);
  const back = <Link to="/dashboard/catalogue/nft" className="sh-link nft-back"><ArrowLeft size={16} aria-hidden="true" /> All collectibles</Link>;
  if (state.loading) return <AppLoader label="Loading..." compact />;
  if (state.error) return <div>{back}<p className="sh-error" role="alert">{state.error}</p></div>;
  const c = state.c;
  return (
    <div className="nft-detail" style={{ "--rarity": (RARITY[c.rarity] || RARITY.common).color }}>
      {back}
      <div className="nft-detail-grid">
        <div className="nft-detail-art"><Artwork src={c.image} name={c.name} /></div>
        <div className="nft-detail-info">
          <RarityBadge rarity={c.rarity} />
          <h2>{c.name}</h2>
          {c.description && <p className="nft-desc">{c.description}</p>}
          <dl className="nft-facts">
            <div><dt>Edition</dt><dd>{c.editionSize == null ? "Unlimited" : `${c.editionSize} copies`}</dd></div>
            <div><dt>Available</dt><dd>{c.owned ? "You own one" : !c.forSale ? "Gift only" : c.soldOut ? "Sold out" : c.remaining == null ? "Yes" : `${c.remaining} left`}</dd></div>
            <div><dt>Owners</dt><dd>{c.owners}</dd></div>
            {c.forSale && <div><dt>Price</dt><dd>{usd(c.priceUsd)}</dd></div>}
          </dl>
          {c.owned ? (
            <div className="nft-yours">
              <Check size={16} aria-hidden="true" />
              <span>Your copy: <strong>#{c.owned.serial}</strong>{c.editionSize ? ` of ${c.editionSize}` : ""} · ID {c.owned.uid}</span>
            </div>
          ) : c.forSale && !c.soldOut && c.status === "live" ? (
            cartButton(c.item, c.priceUsd, true)
          ) : null}
          <p className="sh-muted nft-fine">A digital collectible recorded on MetaTrader X, not a blockchain NFT. It has no cash value and can't be resold or transferred.</p>
        </div>
      </div>
    </div>
  );
}

// ---------- Page ----------
const SECTIONS = [
  { key: "personalization", to: "/dashboard/catalogue", label: "Personalization", icon: Palette, end: true },
  { key: "nft", to: "/dashboard/catalogue/nft", label: "NFT", icon: Gem },
  { key: "loyalty", to: "/dashboard/catalogue/loyalty", label: "Loyalty", icon: TrendingUp },
];

export default function Catalogue() {
  const { section = "personalization", slug } = useParams();
  const navigate = useNavigate();
  const { user, setUser } = useUser();
  const [home, setHome] = useState(null);
  const [collectibles, setCollectibles] = useState([]);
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
      const [shop, nft, ev] = await Promise.all([
        api.get("/api/shop"),
        api.get("/api/catalogue/collectibles").catch(() => ({ data: { collectibles: [] } })),
        api.get("/api/events").catch(() => ({ data: { upcoming: [] } })),
      ]);
      setHome(shop.data);
      setCollectibles(nft.data.collectibles || []);
      setEvents(ev.data.upcoming || []);
      setError("");
      if (shop.data.invoice && shop.data.invoice.status !== "paid") setCheckout(true);
    } catch (err) {
      setError(errText(err, "The catalogue couldn't be loaded. Please try again."));
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const all = useCatalogueItems(home, collectibles, events);
  // Event pages send members here to pay ("Go to checkout").
  useEffect(() => {
    if (location.state?.checkout && home && loadCart().length) setCheckout(true);
  }, [location.state, home]);
  // Drop anything already owned or no longer for sale from the cart.
  useEffect(() => {
    if (!home) return;
    setCart((c) => {
      const next = c.filter((id) => all.some((i) => i.id === id && !i.owned && i.buyable !== false));
      if (next.length !== c.length) saveCart(next);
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
  if (!home) return <AppLoader label="Loading the catalogue..." compact />;

  const boost = home.items.find((i) => i.kind === "boost");
  const themes = home.items.filter((i) => i.kind === "theme");
  const ownedCount = home.items.filter((i) => i.owned).length + collectibles.filter((c) => c.owned).length;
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
          <span className="sh-eyebrow"><Store size={14} aria-hidden="true" /> Catalogue</span>
          <h2>Make MetaTrader X yours</h2>
          <p>Redesign the app, collect digital pieces and grow faster. Add anything to your cart and pay once in Bitcoin.</p>
        </div>
        <div className="sh-hero-stat">
          <strong>{ownedCount}</strong>
          <span>items owned</span>
          <Link to="/dashboard/collection" className="sh-link">My collection</Link>
        </div>
      </header>

      <nav className="cat-tabs" aria-label="Catalogue sections">
        {SECTIONS.map((s) => (
          <NavLink key={s.key} to={s.to} end={s.end} className={() => `cat-tab ${(slug ? "nft" : section) === s.key ? "on" : ""}`}>
            {React.createElement(s.icon, { size: 16, "aria-hidden": true })}
            <span>{s.label}</span>
          </NavLink>
        ))}
      </nav>

      {home.payments.testMode && (
        <p className="sh-note"><Info size={16} aria-hidden="true" /> Test mode: payments use the Bitcoin test network and only admins can pay. Items bought in test mode don't carry over to the live catalogue.</p>
      )}

      {preview && (
        <div className="sh-previewing" role="status">
          <Eye size={16} aria-hidden="true" />
          <span>Previewing <strong>{SHOP_THEMES[preview]?.label}</strong>. Your own theme comes back when you leave the catalogue.</span>
          {(() => {
            const item = themes.find((t) => t.theme === preview);
            return item && !item.owned ? cartButton(item.id, item.priceUsd) : null;
          })()}
          <button type="button" className="mx-btn mx-btn-secondary" onClick={stopPreview}>Stop preview</button>
        </div>
      )}

      {slug ? (
        <NftDetail slug={slug} cartButton={cartButton} />
      ) : section === "nft" ? (
        <NftMarket collectibles={collectibles} cartButton={cartButton} />
      ) : section === "loyalty" ? (
        <Loyalty boost={boost} multiplier={home.xpMultiplier} cartButton={cartButton} />
      ) : section === "personalization" ? (
        <Personalization themes={themes} current={current} preview={preview} startPreview={startPreview} stopPreview={stopPreview} chooseTheme={chooseTheme} saving={saving} cartButton={cartButton} themeError={themeError} />
      ) : (
        <p className="sh-muted">
          That section doesn't exist. <button type="button" className="sh-link" onClick={() => navigate("/dashboard/catalogue")}>Open the catalogue</button>
        </p>
      )}

      <p className="sh-fine">
        Catalogue items have no cash value and can't be sold, transferred or withdrawn. They unlock no trading or money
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
