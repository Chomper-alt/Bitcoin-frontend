// src/shop/Shop.jsx
// The shop (it replaced the old wallet): an EXP boost and app themes, paid with a Bitcoin
// invoice like Academy plans. Items are kept once paid. They have no cash value and unlock
// nothing financial.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Check, Eye, Info, Lock, Palette, ShoppingBag, Sparkles, X, Zap } from "lucide-react";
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

function Checkout({ item, home, onDone, onCancel }) {
  const [accept, setAccept] = useState(false);
  const [invoice, setInvoice] = useState(home.invoice?.plan === item.id ? home.invoice : null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);
  const [checkMessage, setCheckMessage] = useState("");

  const create = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await api.post("/api/shop/invoices", { item: item.id, acceptTerms: accept });
      setInvoice(res.data.invoice);
    } catch (err) {
      setError(errText(err, "We couldn't create your invoice. Please try again."));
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

  // Keep checking an open invoice every 30 seconds.
  useEffect(() => {
    if (!invoice || invoice.status === "paid") return undefined;
    const t = setInterval(() => document.visibilityState === "visible" && check(), 30000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invoice?.id, invoice?.status]);

  if (invoice && invoice.status !== "paid") {
    return (
      <div className="sh-checkout">
        <InvoiceView
          invoice={invoice}
          isTest={home.payments.testMode}
          subject={null}
          onCheck={check}
          checking={checking}
          checkMessage={checkMessage}
          onChangePlan={invoice.pendingSats || invoice.receivedSats ? null : () => { setInvoice(null); onCancel(); }}
        />
      </div>
    );
  }

  return (
    <section className="sh-checkout sh-panel" aria-labelledby="sh-checkout-title">
      <h3 id="sh-checkout-title">Buy {item.label} · {usd(item.priceUsd)}</h3>
      <p className="sh-muted">Paid in Bitcoin. The item is added to your account once the payment confirms.</p>
      <ul className="sh-terms">
        {home.terms.points.map((t) => <li key={t}>{t}</li>)}
      </ul>
      <label className="sh-accept">
        <input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} />
        <span>I accept these terms</span>
      </label>
      {error && <p className="sh-error" role="alert">{error}</p>}
      <div className="sh-actions">
        <button type="button" className="mx-btn mx-btn-primary" onClick={create} disabled={!accept || busy}>
          {busy ? "Creating invoice…" : `Pay ${usd(item.priceUsd)} in Bitcoin`}
        </button>
        <button type="button" className="mx-btn mx-btn-secondary" onClick={onCancel}>Cancel</button>
      </div>
    </section>
  );
}

function ThemePreview({ theme }) {
  const t = SHOP_THEMES[theme];
  return (
    <div className={`sh-preview ${theme}`} style={{ "--swatch": t?.swatch }} aria-hidden="true">
      <span className="sh-preview-bar" />
      <span className="sh-preview-lines"><i /><i /><i /></span>
      <span className="sh-preview-btn" />
    </div>
  );
}

export default function Shop() {
  const { user, setUser } = useUser();
  const [home, setHome] = useState(null);
  const [error, setError] = useState("");
  const [buying, setBuying] = useState(null);
  const [saving, setSaving] = useState("");
  const [themeError, setThemeError] = useState("");
  const current = user?.vipTheme || "classic";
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
      // An unpaid invoice from before: carry on with it.
      if (res.data.invoice && res.data.invoice.status !== "paid") {
        const item = res.data.items.find((i) => i.id === res.data.invoice.plan && !i.owned);
        if (item) setBuying((b) => b || item);
      }
    } catch (err) {
      setError(errText(err, "The shop couldn't be loaded. Please try again."));
    }
  }, []);
  useEffect(() => {
    load();
  }, [load]);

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
  const owned = home.items.filter((i) => i.owned).length;
  const done = () => {
    setBuying(null);
    load();
  };

  const buyButton = (item) =>
    home.payments.open ? (
      <button type="button" className="mx-btn mx-btn-primary sh-buy" onClick={() => setBuying(item)} disabled={Boolean(buying)}>
        Buy · {usd(item.priceUsd)}
      </button>
    ) : (
      <span className="sh-soon"><Lock size={14} aria-hidden="true" /> Opens soon</span>
    );

  return (
    <div className="sh">
      <header className="sh-hero">
        <div>
          <span className="sh-eyebrow"><ShoppingBag size={14} aria-hidden="true" /> Shop</span>
          <h2>Make MetaTrader X yours</h2>
          <p>Level up faster and give the app your own look. Paid once in Bitcoin, yours to keep.</p>
        </div>
        <div className="sh-hero-stat">
          <strong>{owned}</strong>
          <span>of {home.items.length} items owned</span>
        </div>
      </header>

      {home.payments.testMode && (
        <p className="sh-note"><Info size={16} aria-hidden="true" /> Test mode: payments use the Bitcoin test network and only admins can pay. Items bought in test mode don't carry over to the live shop.</p>
      )}

      {preview && (
        <div className="sh-previewing" role="status">
          <Eye size={16} aria-hidden="true" />
          <span>
            Previewing <strong>{SHOP_THEMES[preview]?.label}</strong>. It goes back to your own theme when you leave the shop.
          </span>
          {(() => {
            const item = themes.find((t) => t.theme === preview);
            return item && home.payments.open ? (
              <button type="button" className="mx-btn mx-btn-primary sh-buy" onClick={() => setBuying(item)} disabled={Boolean(buying)}>
                Buy · {usd(item.priceUsd)}
              </button>
            ) : null;
          })()}
          <button type="button" className="mx-btn mx-btn-secondary" onClick={stopPreview}>Stop preview</button>
        </div>
      )}

      {buying && <Checkout item={buying} home={home} onDone={done} onCancel={() => setBuying(null)} />}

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
              {buyButton(boost)}
            </>
          )}
        </div>
      </section>

      <section aria-labelledby="sh-themes-title">
        <div className="sh-section-head">
          <h3 id="sh-themes-title"><Palette size={18} aria-hidden="true" /> App themes</h3>
          <span className="sh-muted">Your VIP level themes are on the <Link to="/dashboard/vip">VIP page</Link>.</span>
        </div>
        {themeError && <p className="sh-error" role="alert">{themeError}</p>}
        <div className="sh-grid">
          {themes.map((t) => {
            const inUse = current === t.theme;
            return (
              <article key={t.id} className={`sh-item ${t.premium ? "premium" : ""} ${inUse ? "in-use" : ""}`}>
                <ThemePreview theme={t.theme} />
                <div className="sh-item-body">
                  <div className="sh-item-top">
                    <strong>{SHOP_THEMES[t.theme]?.label || t.label}</strong>
                    {t.premium && <span className="sh-tag">Premium</span>}
                  </div>
                  <span className="sh-muted">{t.premium ? "Custom buttons, menu and background" : "Accent colour and background glow"}</span>
                </div>
                <div className="sh-item-foot">
                  {t.owned ? (
                    <button type="button" className={`mx-btn ${inUse ? "mx-btn-secondary" : "mx-btn-primary"} sh-buy`} onClick={() => chooseTheme(t.theme)} disabled={inUse || Boolean(saving)}>
                      {inUse ? <><Check size={14} aria-hidden="true" /> In use</> : saving === t.theme ? "Saving…" : "Use theme"}
                    </button>
                  ) : (
                    <div className="sh-item-actions">
                      {preview === t.theme ? (
                        <button type="button" className="mx-btn mx-btn-secondary sh-buy" onClick={stopPreview}>
                          <X size={14} aria-hidden="true" /> Stop preview
                        </button>
                      ) : (
                        <button type="button" className="mx-btn mx-btn-secondary sh-buy" onClick={() => startPreview(t.theme)}>
                          <Eye size={14} aria-hidden="true" /> Preview
                        </button>
                      )}
                      {buyButton(t)}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
        {current.startsWith("shop-") && (
          <button type="button" className="sh-reset" onClick={() => chooseTheme("classic")} disabled={Boolean(saving)}>Switch back to Classic Blue</button>
        )}
      </section>

      <p className="sh-fine">
        Shop items have no cash value and can't be sold, transferred or withdrawn. They unlock no trading or money
        features. Receipts are under <Link to="/dashboard/purchases">Purchases</Link>.
      </p>
    </div>
  );
}
