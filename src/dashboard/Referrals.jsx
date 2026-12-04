import React, { useEffect, useMemo, useState } from "react";
import { Check, Copy } from "lucide-react";
import api from "../utils/axiosInstance.js";
import "./Referrals.css";
import AppLoader from "../components/AppLoader";

const copyToClipboard = async (value) => {
  if (!value) return false;

  if (navigator?.clipboard?.writeText) {
    await navigator.clipboard.writeText(value);
    return true;
  }

  const input = document.createElement("textarea");
  input.value = value;
  input.setAttribute("readonly", "");
  input.style.position = "fixed";
  input.style.opacity = "0";
  document.body.appendChild(input);
  input.select();
  const copied = document.execCommand("copy");
  document.body.removeChild(input);
  return copied;
};

const Referrals = () => {
  const [referrals, setReferrals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [referralLink, setReferralLink] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const [copied, setCopied] = useState("");

  const token = localStorage.getItem("token");

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }

    const fetchData = async () => {
      try {
        setLoading(true);
        setError("");

        const refRes = await api.get("/api/referrals", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setReferrals(refRes.data.referrals || []);

        const meRes = await api.get("/api/users/me", {
          headers: { Authorization: `Bearer ${token}` },
        });

        const code = meRes.data?.referralCode || "";
        setReferralCode(code);
        setReferralLink(code ? `${window.location.origin}/register?ref=${code}` : "");
      } catch (err) {
        console.error(err);
        setError("Failed to load referrals.");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [token]);

  const referralEarnings = useMemo(() => {
    return referrals.reduce((total, ref) => {
      const value = Number(ref.earnings || ref.commission || ref.reward || ref.bonus || 0);
      return total + (Number.isFinite(value) ? value : 0);
    }, 0);
  }, [referrals]);

  const handleCopy = async (type, value) => {
    const ok = await copyToClipboard(value);
    if (ok) {
      setCopied(type);
      window.setTimeout(() => setCopied(""), 1800);
    }
  };

  if (loading) return <AppLoader label="Loading referrals..." compact />;

  const shareItems = [
    { key: "link", title: "Referral link", hint: "Share the full sign-up link.", value: referralLink, button: "Copy link" },
    { key: "code", title: "Referral code", hint: "Or share just your code.", value: referralCode, button: "Copy code", mono: true },
  ];

  return (
    <div className="referral-container">
      <p className="referral-subtitle">Invite friends to MetaTrader X with your personal link or code.</p>

      {error && <p className="referral-error">{error}</p>}

      <div className="referral-stats-grid">
        <div className="referral-stat-card">
          <span>Total referrals</span>
          <strong>{referrals.length}</strong>
        </div>
        <div className="referral-stat-card">
          <span>Referral earnings</span>
          <strong>${referralEarnings.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong>
        </div>
      </div>

      <section className="referral-share-card" aria-label="Share your referral details">
        {shareItems.map((item) => (
          <div key={item.key} className="referral-share-row">
            <div className="referral-share-text">
              <h3>{item.title}</h3>
              <p>{item.hint}</p>
            </div>
            <div className="referral-share-field">
              <span className={`referral-value-box ${item.mono ? "referral-code-box" : ""}`} title={item.value || "Unavailable"}>
                {item.value || "Unavailable"}
              </span>
              <button
                type="button"
                className="mx-btn mx-btn-secondary referral-copy-btn"
                disabled={!item.value}
                onClick={() => handleCopy(item.key, item.value)}
              >
                {copied === item.key ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                {copied === item.key ? "Copied" : item.button}
              </button>
            </div>
          </div>
        ))}
      </section>

      <section className="referral-list-card" aria-labelledby="referral-list-title">
        <div className="referral-list-head">
          <h3 id="referral-list-title">Your referrals</h3>
          <span>{referrals.length}</span>
        </div>

        {referrals.length === 0 ? (
          <div className="referral-empty-state">No referrals yet. People who sign up with your link will appear here.</div>
        ) : (
          <ul className="referrals-list">
            {referrals.map((ref) => (
              <li key={ref._id || ref.email} className="referral-card">
                <div>
                  <strong>{ref.email || ref.name || "Referral user"}</strong>
                  <small>Joined {ref.createdAt ? new Date(ref.createdAt).toLocaleDateString([], { year: "numeric", month: "short", day: "numeric" }) : "recently"}</small>
                </div>
                <span className="referral-status">Active</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};

export default Referrals;
