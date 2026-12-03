// src/admin/ManageTransactions.jsx
// Every transaction, newest first. Pending withdrawals can be approved or rejected; pending
// deposits can only be rejected (admins can't credit balances).
import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import api from "../utils/axiosInstance";
import AppLoader from "../components/AppLoader";
import "./Admin.css";

const FILTERS = [
  ["pending", "Pending"],
  ["all", "All"],
  ["approved", "Approved"],
  ["rejected", "Rejected"],
];
const PILL = { pending: "warn", approved: "good", rejected: "bad" };
const errText = (err, fallback) => err?.response?.data?.message || fallback;
const money = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? `$${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : "–";
};

export default function AdminTransactions() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("pending");
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(null);

  const load = async () => {
    try {
      const res = await api.get("/api/admin/transactions");
      const list = res?.data?.transactions || res?.data || [];
      setRows(Array.isArray(list) ? list : []);
      setError("");
    } catch (err) {
      setError(errText(err, "Couldn't load transactions. Please try again."));
    }
  };

  useEffect(() => {
    load();
  }, []);

  const decide = async (tx, status) => {
    const what = `${status === "Approved" ? "Approve" : "Reject"} this ${String(tx.type).toLowerCase()} of ${money(tx.amount)} for ${tx.user?.username || "this user"}?`;
    if (!window.confirm(what)) return;
    setBusy(tx._id);
    setError("");
    try {
      await api.patch(`/api/admin/transactions/${tx._id}`, { status });
      await load();
    } catch (err) {
      setError(errText(err, "That didn't work. Please try again."));
    } finally {
      setBusy(null);
    }
  };

  const counts = useMemo(() => {
    const c = { all: rows?.length || 0 };
    for (const t of rows || []) {
      const s = String(t.status || "").toLowerCase();
      c[s] = (c[s] || 0) + 1;
    }
    return c;
  }, [rows]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (rows || []).filter((t) => {
      const s = String(t.status || "").toLowerCase();
      if (filter !== "all" && s !== filter) return false;
      if (!q) return true;
      return [t.user?.username, t.user?.email, t.type].some((v) => String(v || "").toLowerCase().includes(q));
    });
  }, [rows, filter, query]);

  return (
    <div className="ad-page">
      <header className="ad-head">
        <div>
          <h1>Transactions</h1>
          <p>Deposits can only be rejected: admins can't add to anyone's balance.</p>
        </div>
      </header>

      <div className="ad-toolbar">
        <label className="ad-search">
          <Search size={16} aria-hidden="true" />
          <input type="search" placeholder="Search user or type" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search transactions" />
        </label>
        <div className="ad-filters" role="tablist" aria-label="Filter transactions">
          {FILTERS.map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={filter === id} className={filter === id ? "on" : ""} onClick={() => setFilter(id)}>
              {label}{rows ? ` (${counts[id] || 0})` : ""}
            </button>
          ))}
        </div>
      </div>

      {error && <p className="ad-error" role="alert">{error}</p>}
      {!rows && !error && <AppLoader label="Loading transactions..." compact />}
      {rows && (shown.length ? (
        <div className="ad-table-wrap">
          <table className="ad-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Type</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Date</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {shown.map((tx) => {
                const status = String(tx.status || "unknown").toLowerCase();
                return (
                  <tr key={tx._id}>
                    <td data-label="User">
                      <span className="ad-row-who">
                        <strong>{tx.user?.username || "Unknown"}</strong>
                        {tx.user?.email && <span>{tx.user.email}</span>}
                      </span>
                    </td>
                    <td data-label="Type">{tx.type}</td>
                    <td data-label="Amount" className="ad-num">{money(tx.amount)}{tx.currency ? ` ${tx.currency}` : ""}</td>
                    <td data-label="Status"><span className={`ad-pill ${PILL[status] || ""}`}>{status}</span></td>
                    <td data-label="Date" className="ad-num">{tx.createdAt ? new Date(tx.createdAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" }) : "–"}</td>
                    <td data-label="" className="ad-cell-actions">
                      {status === "pending" && (
                        <div className="ad-actions">
                          {tx.type !== "Deposit" && (
                            <button type="button" className="ad-btn primary" disabled={busy === tx._id} onClick={() => decide(tx, "Approved")}>
                              Approve
                            </button>
                          )}
                          <button type="button" className="ad-btn danger" disabled={busy === tx._id} onClick={() => decide(tx, "Rejected")}>
                            {busy === tx._id ? "Saving..." : "Reject"}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="ad-empty">{filter === "pending" ? "Nothing waiting for a decision." : "No transactions here."}</p>
      ))}
    </div>
  );
}
