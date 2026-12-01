import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowDownToLine, ArrowUpFromLine, BarChart3, ReceiptText } from "lucide-react";
import api from "../utils/axiosInstance.js";
import "./Wallet.css";
import AppLoader from "../components/AppLoader";
import { DEPOSITS_ENABLED, WITHDRAWALS_ENABLED } from "../config/features";

const money = (value) =>
  (Number.isFinite(Number(value)) ? Number(value) : 0).toLocaleString("en-US", { style: "currency", currency: "USD" });

const Wallet = () => {
  const [balance, setBalance] = useState(0);
  const [inTrades, setInTrades] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      const [balanceRes, tradesRes] = await Promise.allSettled([
        api.get("/api/wallet/balance"),
        api.get("/api/livetrading/mytrades"),
      ]);
      if (balanceRes.status === "fulfilled") {
        setBalance(Number(balanceRes.value.data?.balance) || 0);
      } else {
        setError("Failed to load wallet data");
      }
      if (tradesRes.status === "fulfilled") {
        const trades = Array.isArray(tradesRes.value.data) ? tradesRes.value.data : [];
        setInTrades(trades.filter((t) => t.status === "open").reduce((sum, t) => sum + (Number(t.capital) || 0), 0));
      }
      setLoading(false);
    })();
  }, []);

  if (loading) return <AppLoader label="Loading wallet..." compact />;

  return (
    <section className="wallet-container" aria-labelledby="wallet-title">
      <div className="wallet-hero-card">
        <span className="wallet-kicker">Available balance</span>
        <h2 id="wallet-title" className="wallet-amount">{money(balance)}</h2>
        <span className="wallet-currency">USDT</span>

        {error && <p className="wallet-error">{error}</p>}

        <dl className="wallet-breakdown">
          <div>
            <dt>Available to trade</dt>
            <dd>{money(balance)}</dd>
          </div>
          <div>
            <dt>In open trades</dt>
            <dd>{money(inTrades)}</dd>
          </div>
          <div>
            <dt>Total</dt>
            <dd>{money(balance + inTrades)}</dd>
          </div>
        </dl>

        <div className="wallet-actions" aria-label="Wallet actions">
          <Link to="/dashboard/trade" className="mx-btn mx-btn-primary">
            <BarChart3 size={16} aria-hidden="true" />
            Trade
          </Link>
          <Link to="/dashboard/transactions" className="mx-btn mx-btn-secondary">
            <ReceiptText size={16} aria-hidden="true" />
            Transactions
          </Link>
          {DEPOSITS_ENABLED && (
            <button type="button" className="mx-btn mx-btn-secondary" onClick={() => navigate("/wallet/deposit")}>
              <ArrowDownToLine size={16} aria-hidden="true" />
              Deposit
            </button>
          )}
          {WITHDRAWALS_ENABLED && (
            <button type="button" className="mx-btn mx-btn-secondary" onClick={() => navigate("/wallet/withdraw")}>
              <ArrowUpFromLine size={16} aria-hidden="true" />
              Withdraw
            </button>
          )}
        </div>
      </div>
    </section>
  );
};

export default Wallet;
