// src/shop/Shop.jsx
// The shop (it replaced the old wallet): an EXP boost and app themes. Members add items to a
// cart and pay for the whole cart with one Bitcoin invoice, like Academy plans. Items are kept
// once paid. They have no cash value and unlock nothing financial. Themes can be previewed
// for free first: the preview shows on this page and is never saved.
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Check, Eye, Info, Lock, Palette, ShoppingBag, ShoppingCart, Sparkles, Trash2, X, Zap } from "lucide-react";
import api from "../utils/axiosInstance";
import AppLoader from "../components/AppLoader";
import { useUser } from "../contexts/UserContext";
import { InvoiceView } from "../learn/AcademyPlans";
import { usd } from "../learn/price";
import { applyVipTheme, previewTheme } from "../vip/levels";
import { SHOP_THEMES } from "./items";
import "../learn/plans.css";
import "./shop.css";

const errText = (err, fallback) => err?.response?.data?.message || fallback;
const fmtDate = (d) => new Date(d).toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" });
const nameOf = (item) => (item.kind === "theme" ? `${SHOP_THEMES[item.theme]?.label || item.label} theme` : item.label);

// The cart survives a reload on this device.
const CART_KEY = "shopCart";
const loadCart = () => {
  try {
    const v = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
};
const saveCart = (ids) => {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(ids));
  } catch {
    /* private window: the cart just isn't kept */
  }
};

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

  // Keep checking an open invoice every 30 seconds.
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
            <span>{nameOf(i)}</span>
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

export default function Shop() {
  const { user, setUser } = useUser();
  const [home, setHome] = useState(null);
  const [error, setError] = useState("");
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
      const res = await api.get("/api/shop");
      setHome(res.data);
      setError("");
      // Drop anything already owned from the cart.
      setCart((c) => {
        const next = c.filter((id) => res.data.items.some((i) => i.id === id && !i.owned));
        saveCart(next);
        return next;
      });
      // An unpaid invoice from before: carry on with it.
      if (res.data.invoice && res.data.invoice.status !== "paid") setCheckout(true);
    } catch (err) {
      setError(errText(err, "The shop couldn't be loaded. Please try again."));
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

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

  const items = useMemo(() => home?.items || [], [home]);
  const cartItems = useMemo(() => items.filter((i) => cart.includes(i.id)), [items, cart]);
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

  const boost = items.find((i) => i.kind === "boost");
  const themes = items.filter((i) => i.kind === "theme");
  const owned = items.filter((i) => i.owned).length;
  const openInvoice = home.invoice && home.invoice.status !== "paid" ? home.invoice : null;
  const checkoutItems = openInvoice ? items.filter((i) => (openInvoice.items || [openInvoice.plan]).includes(i.id)) : cartItems;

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

  const cartButton = (item) => {
    if (!home.payments.open) return <span className="sh-soon"><Lock size={14} aria-hidden="true" /> Opens soon</span>;
    const inCart = cart.includes(item.id);
    return (
      <button type="button" className={`mx-btn ${inCart ? "mx-btn-secondary sh-incart" : "mx-btn-primary"} sh-buy`} onClick={() => toggleCart(item.id)} aria-pressed={inCart}>
        {inCart ? <><Check size={14} aria-hidden="true" /> In cart</> : <>Add · {usd(item.priceUsd)}</>}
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
          <span className="sh-eyebrow"><ShoppingBag size={14} aria-hidden="true" /> Shop</span>
          <h2>Make MetaTrader X yours</h2>
          <p>Redesign the whole app and level up faster. Add what you like to your cart and pay once in Bitcoin.</p>
        </div>
        <div className="sh-hero-stat">
          <strong>{owned}</strong>
          <span>of {items.length} items owned</span>
        </div>
      </header>

      {home.payments.testMode && (
        <p className="sh-note"><Info size={16} aria-hidden="true" /> Test mode: payments use the Bitcoin test network and only admins can pay. Items bought in test mode don't carry over to the live shop.</p>
      )}

      {preview && (
        <div className="sh-previewing" role="status">
          <Eye size={16} aria-hidden="true" />
          <span>
            Previewing <strong>{SHOP_THEMES[preview]?.label}</strong>. Your own theme comes back when you leave the shop.
          </span>
          {(() => {
            const item = themes.find((t) => t.theme === preview);
            return item && !item.owned ? cartButton(item) : null;
          })()}
          <button type="button" className="mx-btn mx-btn-secondary" onClick={stopPreview}>Stop preview</button>
        </div>
      )}

      <section className={`sh-boost ${boost.owned ? "owned" : ""}`} aria-labelledby="sh-boost-title">
        <div className="sh-boost-art" aria-hidden="true">
          <Zap size={34} />
          <span>{home.xpMultiplier}×</span>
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
              {cartButton(boost)}
            </>
          )}
        </div>
      </section>

      <section aria-labelledby="sh-themes-title">
        <div className="sh-section-head">
          <h3 id="sh-themes-title"><Palette size={18} aria-hidden="true" /> App themes</h3>
          <span className="sh-muted">Each theme redesigns the whole app. Preview any of them free.</span>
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
                        <button type="button" className="mx-btn mx-btn-secondary sh-buy" onClick={stopPreview}>
                          <X size={14} aria-hidden="true" /> Stop
                        </button>
                      ) : (
                        <button type="button" className="mx-btn mx-btn-secondary sh-buy" onClick={() => startPreview(t.theme)}>
                          <Eye size={14} aria-hidden="true" /> Preview
                        </button>
                      )}
                      {cartButton(t)}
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
                {nameOf(i)}
                <button type="button" onClick={() => toggleCart(i.id)} aria-label={`Remove ${nameOf(i)} from the cart`}><X size={12} aria-hidden="true" /></button>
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
