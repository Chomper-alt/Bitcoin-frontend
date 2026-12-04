// src/dashboard/AcademyReceipts.jsx
// Trading Academy receipts, shown on the Transactions page. Academy plans are paid in
// Bitcoin straight to an invoice address, so they never touch the trading balance; they
// are listed here for quick access, separately from balance transactions.
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLink, Receipt } from "lucide-react";
import api from "../utils/axiosInstance.js";
import { usd } from "../learn/price";

const EXPLORERS = {
  mainnet: "https://mempool.space/tx/",
  testnet: "https://mempool.space/testnet/tx/",
  testnet4: "https://mempool.space/testnet4/tx/",
  signet: "https://mempool.space/signet/tx/",
};

const formatDate = (value) =>
  new Date(value).toLocaleString([], { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

export default function AcademyReceipts() {
  const [receipts, setReceipts] = useState(null);

  useEffect(() => {
    let active = true;
    api
      .get("/api/academy/receipts")
      .then((res) => active && setReceipts(res.data.receipts || []))
      .catch(() => active && setReceipts([]));
    return () => {
      active = false;
    };
  }, []);

  // Links to /dashboard/transactions#receipts land on this section once it has loaded.
  useEffect(() => {
    if (receipts && window.location.hash === "#receipts") {
      document.getElementById("receipts")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [receipts]);

  if (!receipts) return null;

  return (
    <section className="tx-card tx-receipts" id="receipts" aria-labelledby="receipts-title">
      <div className="tx-card-head">
        <h3 id="receipts-title">Academy receipts</h3>
        <Link to="/dashboard/learn/plans" className="tx-head-link">Academy plans</Link>
      </div>

      {receipts.length === 0 ? (
        <p className="tx-empty">No Academy payments yet. Receipts for Academy plans appear here once the payment confirms.</p>
      ) : (
        <ul className="tx-list">
          {receipts.map((r) => {
            const explorer = EXPLORERS[r.chain];
            return (
              <li className="tx-row tx-receipt" key={r.id}>
                <span className="tx-icon receipt">
                  <Receipt size={18} aria-hidden="true" />
                </span>
                <div className="tx-main">
                  <span className="tx-type">Academy plan · {r.planLabel}</span>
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
  );
}
