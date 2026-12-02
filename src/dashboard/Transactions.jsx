import React, { useEffect, useMemo, useState } from "react";
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight } from "lucide-react";
import api from "../utils/axiosInstance.js";
import "./Transactions.css";
import AppLoader from "../components/AppLoader";
import AcademyReceipts from "./AcademyReceipts";

const FILTERS = [
  { key: "All", label: "All" },
  { key: "Deposit", label: "Deposits" },
  { key: "Withdraw", label: "Withdrawals" },
  { key: "CopyTrade", label: "Copy trades" },
];

const TYPE_LABELS = { Deposit: "Deposit", Withdraw: "Withdrawal", CopyTrade: "Copy trade" };

const formatAmount = (amt) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(Math.abs(Number(amt) || 0));

// Withdrawals and copy-trade debits reduce the balance; everything else adds to it.
const isOutgoing = (tx) => tx.type === "Withdraw" || Number(tx.amount) < 0;

const TypeIcon = ({ tx }) => {
  if (tx.type === "Withdraw") return <ArrowUpRight size={18} aria-hidden="true" />;
  if (tx.type === "Deposit") return <ArrowDownLeft size={18} aria-hidden="true" />;
  return <ArrowLeftRight size={18} aria-hidden="true" />;
};

const Transactions = () => {
  const [transactions, setTransactions] = useState([]);
  const [balance, setBalance] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("All");

  useEffect(() => {
    (async () => {
      try {
        const [balanceRes, txRes] = await Promise.all([
          api.get("/api/wallet/balance"),
          api.get("/api/wallet/transactions"),
        ]);
        setBalance(balanceRes.data.balance ?? 0);
        setTransactions(txRes.data.transactions || []);
      } catch (err) {
        console.error(err);
        setError("Failed to load transactions");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const filtered = useMemo(
    () => (filter === "All" ? transactions : transactions.filter((tx) => tx.type === filter)),
    [filter, transactions]
  );

  const pendingCount = transactions.filter((tx) => tx.status === "Pending").length;

  // Only show filter tabs for types this account actually has.
  const visibleFilters = FILTERS.filter((f) => f.key === "All" || transactions.some((tx) => tx.type === f.key));

  if (loading) return <AppLoader label="Loading transactions..." compact />;

  return (
    <div className="transactions-page">
      <div className="tx-summary">
        <div className="tx-summary-item">
          <span>Available balance</span>
          <strong>{formatAmount(balance)}</strong>
        </div>
        <div className="tx-summary-item">
          <span>Transactions</span>
          <strong>{transactions.length}</strong>
        </div>
        <div className="tx-summary-item">
          <span>Pending</span>
          <strong>{pendingCount}</strong>
        </div>
      </div>

      {error && <p className="tx-error">{error}</p>}

      <section className="tx-card" aria-labelledby="tx-title">
        <div className="tx-card-head">
          <h3 id="tx-title">History</h3>
          {visibleFilters.length > 1 && (
            <div className="tx-filters" role="tablist" aria-label="Filter transactions">
              {visibleFilters.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  role="tab"
                  aria-selected={filter === f.key}
                  className={`tx-filter ${filter === f.key ? "active" : ""}`}
                  onClick={() => setFilter(f.key)}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {filtered.length === 0 ? (
          <p className="tx-empty">No transactions yet. Trades you place are listed under Overview and Live trading.</p>
        ) : (
          <ul className="tx-list">
            {filtered.map((tx, index) => {
              const outgoing = isOutgoing(tx);
              return (
                <li className="tx-row" key={tx._id || index}>
                  <span className={`tx-icon ${outgoing ? "out" : "in"}`}>
                    <TypeIcon tx={tx} />
                  </span>
                  <div className="tx-main">
                    <span className="tx-type">{TYPE_LABELS[tx.type] || tx.type}</span>
                    <span className="tx-date">
                      {new Date(tx.createdAt).toLocaleString([], {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  <div className="tx-side">
                    <span className={`tx-amount ${outgoing ? "out" : "in"}`}>
                      {outgoing ? "−" : "+"}
                      {formatAmount(tx.amount)}
                    </span>
                    <span className={`tx-status ${String(tx.status).toLowerCase()}`}>{tx.status}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <AcademyReceipts />
    </div>
  );
};

export default Transactions;
