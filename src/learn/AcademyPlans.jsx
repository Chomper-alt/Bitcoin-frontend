// src/learn/AcademyPlans.jsx
// Academy plans and Bitcoin checkout. Each invoice has its own address; access unlocks
// automatically once the payment is confirmed on the blockchain.
import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { ArrowLeft, Check, Clock, Copy, FlaskConical, RefreshCw } from "lucide-react";
import api from "../utils/axiosInstance";
import AppLoader from "../components/AppLoader";
import { fetchCatalog } from "./books";
import "./learn.css";
import "./plans.css";
import { PlanPrice, ReferralNote } from "./PlanPrice";
import { usd } from "./price";

const SATS = 100_000_000;
const btc = (sats) => (Number(sats) / SATS).toFixed(8);
const formatDate = (value) => new Date(value).toLocaleDateString([], { year: "numeric", month: "long", day: "numeric" });
// The monthly cost is worked out from the price this member pays (after any referral discount).
const perMonth = (p) => usd(Math.round((p.finalUsd ?? p.priceUsd) / Math.max(1, Math.round(p.days / 30.4))));
const planNote = (p) =>
  ({
    monthly: "Billed once for 30 days",
    halfyear: `About ${perMonth(p)} a month`,
    yearly: `About ${perMonth(p)} a month, with PDFs`,
    fiveyear: `Best value: about ${perMonth(p)} a month`,
  })[p.id];
const tracksText = (tracks) => (tracks == null ? "every track" : `Tracks 1–${tracks}`);

const useCountdown = (until) => {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, []);
  const left = Math.max(0, new Date(until).getTime() - now);
  return { left, text: `${Math.floor(left / 60000)}:${String(Math.floor((left % 60000) / 1000)).padStart(2, "0")}` };
};

function CopyField({ label, value }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard unavailable: the value is still selectable */
    }
  };
  return (
    <div className="pl-copy">
      <span className="pl-copy-label">{label}</span>
      <div className="pl-copy-row">
        <code>{value}</code>
        <button type="button" className="mx-btn mx-btn-secondary" onClick={copy}>
          {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />} {copied ? "Copied" : "Copy"}
        </button>
      </div>
    </div>
  );
}

export function InvoiceView({ invoice, isTest, onCheck, checking, checkMessage, onChangePlan, subject = "Academy access" }) {
  const { left, text } = useCountdown(invoice.expiresAt);
  const expired = invoice.status === "expired" || left === 0;
  const seen = invoice.pendingSats + invoice.receivedSats;
  const uri = `bitcoin:${invoice.address}?amount=${invoice.amountBtc}`;

  let status;
  if (invoice.receivedSats > 0 || invoice.pendingSats > 0) {
    status = invoice.remainingSats > 0
      ? { tone: "warn", text: `We've seen ${btc(seen)} BTC. ${btc(invoice.remainingSats)} BTC is still needed to complete this payment.` }
      : { tone: "ok", text: `Payment seen. Waiting for ${invoice.confirmationsRequired} confirmation${invoice.confirmationsRequired > 1 ? "s" : ""}; this usually takes 10 to 30 minutes. You can leave this page.` };
  } else if (expired) {
    status = { tone: "warn", text: "This invoice has expired. If you haven't paid yet, choose a plan again for a fresh amount and address." };
  } else {
    status = { tone: "info", text: "Waiting for your payment." };
  }

  return (
    <section className="pl-invoice" aria-labelledby="invoice-title">
      <div className="pl-invoice-head">
        <div>
          <span className="mx-eyebrow">Invoice</span>
          <h3 id="invoice-title">{invoice.planLabel} of {subject} · {usd(invoice.priceUsd)}</h3>
        </div>
        {!expired && (
          <span className="pl-timer"><Clock size={15} aria-hidden="true" /> Amount held for {text}</span>
        )}
      </div>

      {isTest && (
        <p className="pl-test-banner"><FlaskConical size={15} aria-hidden="true" /> Test network: send test coins only. They have no value.</p>
      )}

      <div className="pl-invoice-body">
        <div className="pl-qr">
          <QRCodeSVG value={uri} size={188} marginSize={2} />
          <a href={uri} className="pl-wallet-link">Open in wallet app</a>
        </div>
        <div className="pl-fields">
          <CopyField label="Send exactly" value={`${invoice.amountBtc}`} />
          <CopyField label="To this address" value={invoice.address} />
          <p className="pl-rate">
            {invoice.discountPct > 0 && <>Includes your {invoice.discountPct}% referral discount (normal price {usd(invoice.listPriceUsd)}). </>}
            {usd(invoice.priceUsd)} at 1 BTC = {usd(invoice.btcUsd)}. This address is unique to this invoice. Don't reuse it
            for anything else.
          </p>
        </div>
      </div>

      <p className={`pl-status ${status.tone}`} role="status">{status.text}</p>

      <div className="pl-invoice-actions">
        <button type="button" className="mx-btn mx-btn-primary" onClick={onCheck} disabled={checking}>
          <RefreshCw size={16} aria-hidden="true" /> {checking ? "Checking..." : "I've paid: check now"}
        </button>
        {!seen && onChangePlan && (
          <button type="button" className="mx-btn mx-btn-secondary" onClick={onChangePlan}>
            Choose a different plan
          </button>
        )}
      </div>
      {checkMessage && <p className="pl-check-msg">{checkMessage}</p>}
      <p className="pl-fineprint">
        Payments are checked automatically every few minutes, so you don't need to keep this page open. Access unlocks by
        itself once the payment is confirmed.
      </p>
    </section>
  );
}

export default function AcademyPlans() {
  const [data, setData] = useState(null);
  const [invoice, setInvoice] = useState(null);
  const [selected, setSelected] = useState("yearly");
  const [accepted, setAccepted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");
  const [checkMessage, setCheckMessage] = useState("");
  const [choosing, setChoosing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [plans, current] = await Promise.all([
        api.get("/api/academy/plans"),
        api.get("/api/academy/invoices/current"),
      ]);
      setData(plans.data);
      setInvoice(current.data.invoice);
    } catch {
      setError("We couldn't load the plans. Please refresh to try again.");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // While an invoice is open, refresh its status every minute.
  useEffect(() => {
    if (!invoice || invoice.status === "paid") return undefined;
    const t = window.setInterval(async () => {
      try {
        const res = await api.get("/api/academy/invoices/current");
        if (res.data.access?.active && !res.data.invoice) {
          await fetchCatalog({ force: true });
          load();
        } else if (res.data.invoice) setInvoice(res.data.invoice);
      } catch {
        /* try again next minute */
      }
    }, 60000);
    return () => window.clearInterval(t);
  }, [invoice, load]);

  const createInvoice = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await api.post("/api/academy/invoices", { plan: selected, acceptTerms: accepted });
      setInvoice(res.data);
      setChoosing(false);
    } catch (err) {
      setError(err.response?.data?.message || "We couldn't create the invoice. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const checkNow = async () => {
    if (!invoice) return;
    setChecking(true);
    setCheckMessage("");
    try {
      const res = await api.post(`/api/academy/invoices/${invoice.id}/check`);
      if (res.data.invoice.status === "paid") {
        await fetchCatalog({ force: true });
        setInvoice(null);
        await load();
      } else {
        setInvoice(res.data.invoice);
        setCheckMessage(res.data.invoice.payments.length ? "" : "No payment found yet. Bitcoin payments can take a few minutes to appear.");
      }
    } catch (err) {
      setCheckMessage(err.response?.data?.message || "Couldn't check just now. We'll keep checking automatically.");
    } finally {
      setChecking(false);
    }
  };

  if (!data && !error) return <AppLoader label="Loading plans..." compact />;

  const access = data?.access;
  const isTest = data?.chain && data.chain !== "mainnet";
  const showInvoice = invoice && !choosing;

  return (
    <div className="academy pl-page">
      <Link to="/dashboard/learn" className="ac-back"><ArrowLeft size={16} aria-hidden="true" /> Back to the Academy</Link>

      <header className="pl-head">
        <span className="mx-eyebrow">Academy plans</span>
        <h2>Unlock the full Trading Academy</h2>
        <p>
          Each plan covers a set of tracks, including new books released in them during your plan, read here on the site. Books open five at a time: finish the open ones, and the next five open a day later.
          The 1-year and 5-year plans cover every track and can also download PDFs of the books they've unlocked.
          This is an education product: it is not an investment and does not add to any trading balance.
        </p>
      </header>

      {error && <p className="pl-status warn" role="alert">{error}</p>}

      {access?.active && (
        <div className="ac-access active">
          <Check size={18} aria-hidden="true" />
          <p>
            Your <strong>{access.planLabel}</strong> plan covers {tracksText(access.tracks)}
            {access.pdf !== "none" ? ", with PDF downloads," : ""} and is active until <strong>{formatDate(access.endsAt)}</strong>.
            A higher plan upgrades you straight away; any plan's time is added to the end of your current one.
          </p>
          <Link to="/dashboard/transactions#receipts" className="ac-link">Receipts</Link>
          <Link to="/dashboard/learn" className="ac-link">Go to the books</Link>
        </div>
      )}

      {data && !data.available && !access?.active && (
        <div className="ac-access">
          <p>Academy plans aren't available yet. In the meantime, all of Track 1, Foundations, is free to read and download.</p>
          <Link to="/dashboard/learn" className="mx-btn mx-btn-secondary">Read Track 1 free</Link>
        </div>
      )}

      {data?.available && data.testMode && (
        <p className="pl-test-banner">
          <FlaskConical size={15} aria-hidden="true" /> Test mode: only admins can buy plans, and payments use Testnet coins,
          which have no value. Access bought in test mode stops counting when the real wallet is connected.
        </p>
      )}

      {showInvoice ? (
        <InvoiceView
          invoice={invoice}
          isTest={isTest}
          onCheck={checkNow}
          checking={checking}
          checkMessage={checkMessage}
          onChangePlan={() => setChoosing(true)}
        />
      ) : (
        data?.available && (
          <>
            <ReferralNote pct={data.referralDiscount || 0} />
            <div className="pl-plans" role="radiogroup" aria-label="Choose a plan">
              {data.plans.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  role="radio"
                  aria-checked={selected === p.id}
                  className={`pl-plan ${selected === p.id ? "selected" : ""}`}
                  onClick={() => setSelected(p.id)}
                >
                  <span className="pl-plan-label">{p.label}</span>
                  <PlanPrice plan={p} className="pl-plan-price" />
                  {p.approxBtc && <span className="pl-plan-btc">≈ {p.approxBtc} BTC</span>}
                  <span className="pl-plan-note">{planNote(p)}</span>
                  {p.features?.length > 0 && (
                    <ul className="pl-plan-features">
                      {p.features.map((f) => (
                        <li key={f}><Check size={14} aria-hidden="true" /> {f}</li>
                      ))}
                    </ul>
                  )}
                </button>
              ))}
            </div>

            <section className="pl-terms" aria-labelledby="terms-title">
              <h3 id="terms-title">Before you pay</h3>
              <ul>
                {data.terms.points.map((t) => <li key={t}>{t}</li>)}
              </ul>
              <label className="pl-accept">
                <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} />
                <span>I understand and accept these terms.</span>
              </label>
              <div className="pl-terms-actions">
                <button type="button" className="mx-btn mx-btn-primary" onClick={createInvoice} disabled={!accepted || busy}>
                  {busy ? "Creating invoice..." : "Continue to Bitcoin payment"}
                </button>
                {invoice && (
                  <button type="button" className="mx-btn mx-btn-secondary" onClick={() => setChoosing(false)}>
                    Back to my invoice
                  </button>
                )}
              </div>
              <p className="pl-fineprint">
                You'll need Bitcoin from an exchange or wallet you trust. Payment goes to an address that belongs only to
                your invoice, and access unlocks automatically after {data.confirmations} confirmation
                {data.confirmations > 1 ? "s" : ""} on the blockchain.
              </p>
            </section>
          </>
        )
      )}

    </div>
  );
}
