// src/dashboard/Purchases.jsx
// Receipts for everything a member has paid for: Academy plans, mentorship, HPDM and shop
// items. Every purchase is a Bitcoin invoice paid straight to an address made for it.
import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, Crown, ExternalLink, GraduationCap, ShoppingBag } from "lucide-react";
import api from "../utils/axiosInstance.js";
import AppLoader from "../components/AppLoader";
import { usd } from "../learn/price";
import "./Purchases.css";

const EXPLORERS = {
  mainnet: "https://mempool.space/tx/",
  testnet: "https://mempool.space/testnet/tx/",
  testnet4: "https://mempool.space/testnet4/tx/",
  signet: "https://mempool.space/signet/tx/",
};

const PRODUCTS = {
  academy: { label: "Academy plan", icon: BookOpen },
  mentorship: { label: "Mentorship", icon: GraduationCap },
  hpdm: { label: "HPDM", icon: Crown },
  shop: { label: "Catalogue", icon: ShoppingBag },
};

const FILTERS = [["all", "All"], ["academy", "Academy"], ["mentorship", "Mentorship"], ["hpdm", "HPDM"], ["shop", "Catalogue"]];

const formatDate = (value) =>
  new Date(value).toLocaleString([], { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

export default function Purchases() {
  const [receipts, setReceipts] = useState(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    let active = true;
    api
      .get("/api/academy/receipts")
      .then((res) => active && setReceipts(res.data.receipts || []))
      .catch(() => {
        if (!active) return;
        setReceipts([]);
        setError("Your receipts couldn't be loaded. Please try again.");
      });
    return () => {
      active = false;
    };
  }, []);

  const shown = useMemo(() => (receipts || []).filter((r) => filter === "all" || (r.product || "academy") === filter), [receipts, filter]);
  if (!receipts) return <AppLoader label="Loading your purchases..." compact />;
  const total = receipts.reduce((s, r) => s + (r.priceUsd || 0), 0);

  return (
    <div className="transactions-page">
      <div className="tx-summary">
        <div className="tx-summary-item">
          <span>Purchases</span>
          <strong>{receipts.length}</strong>
        </div>
        <div className="tx-summary-item">
          <span>Total paid</span>
          <strong>{usd(total)}</strong>
        </div>
        <div className="tx-summary-item">
          <span>Last purchase</span>
          <strong>{receipts[0]?.paidAt ? new Date(receipts[0].paidAt).toLocaleDateString([], { day: "numeric", month: "short" }) : "–"}</strong>
        </div>
      </div>

      {error && <p className="tx-error">{error}</p>}

      <section className="tx-card" id="receipts" aria-labelledby="receipts-title">
        <div className="tx-card-head">
          <h3 id="receipts-title">Receipts</h3>
          <div className="tx-filters" role="tablist" aria-label="Filter purchases">
            {FILTERS.map(([key, label]) => (
              <button key={key} type="button" role="tab" aria-selected={filter === key} className={`tx-filter ${filter === key ? "active" : ""}`} onClick={() => setFilter(key)}>
                {label}
              </button>
            ))}
          </div>
        </div>

        {shown.length === 0 ? (
          <p className="tx-empty">
            {receipts.length === 0 ? (
              <>No purchases yet. Receipts appear here once a Bitcoin payment confirms: <Link to="/dashboard/learn/plans">Academy plans</Link>, mentorship and the <Link to="/dashboard/catalogue">catalogue</Link>.</>
            ) : (
              "Nothing in this category yet."
            )}
          </p>
        ) : (
          <ul className="tx-list">
            {shown.map((r) => {
              const explorer = EXPLORERS[r.chain];
              const kind = PRODUCTS[r.product || "academy"] || PRODUCTS.academy;
              return (
                <li className="tx-row tx-receipt" key={r.id}>
                  <span className="tx-icon receipt">{React.createElement(kind.icon, { size: 18, "aria-hidden": true })}</span>
                  <div className="tx-main">
                    <span className="tx-type">{kind.label} · {r.planLabel}</span>
                    <span className="tx-date">{formatDate(r.paidAt)}</span>
                    <span className="tx-receipt-meta">
                      Receipt {r.receiptNumber}
                      {r.payments.map((p) =>
                        explorer ? (
                          <a key={p.txid} href={explorer + p.txid} target="_blank" rel="noopener noreferrer" className="tx-txid">
                            {p.txid.slice(0, 10)}… <ExternalLink size={12} aria-hidden="true" />
                          </a>
                        ) : (
                          <span key={p.txid} className="tx-txid">{p.txid.slice(0, 10)}…</span>
                        )
                      )}
                    </span>
                  </div>
                  <div className="tx-side">
                    <span className="tx-amount">{usd(r.priceUsd)}</span>
                    {r.discountPct > 0 && <span className="tx-btc">{r.discountPct}% referral discount</span>}
                    <span className="tx-btc">{r.amountBtc} BTC{r.chain !== "mainnet" ? ` (${r.chain})` : ""}</span>
                    <span className="tx-status completed">Paid</span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
