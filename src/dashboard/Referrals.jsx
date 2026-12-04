// src/dashboard/Referrals.jsx
// Invite friends: every friend who signs up with your link and either reads the whole of
// Track 1 (free) or starts an Academy or mentorship plan gives you 1% off your own plans,
// up to 20%, for good.
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpenCheck, Check, Copy, Gift, GraduationCap, Share2, UserPlus } from "lucide-react";
import api from "../utils/axiosInstance.js";
import AppLoader from "../components/AppLoader";
import "./Referrals.css";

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

const fmtDate = (d) => (d ? new Date(d).toLocaleDateString([], { year: "numeric", month: "short", day: "numeric" }) : "");

const STEPS = [
  { icon: Share2, title: "Share your link", text: "Send your link or code to friends who want to learn to trade." },
  { icon: UserPlus, title: "They learn with us", text: "A friend counts once they sign up with your link and either read the whole of Track 1, which is free, or start any Academy or mentorship plan." },
  { icon: Gift, title: "You get 1% off, for good", text: "Each friend adds 1% off your own Academy and mentorship plans, up to 20%." },
];

export default function Referrals() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");

  useEffect(() => {
    api
      .get("/api/referrals")
      .then((res) => setData(res.data))
      .catch((err) => setError(err?.response?.data?.message || "Your referrals couldn't be loaded. Please try again."));
  }, []);

  const handleCopy = async (type, value) => {
    if (await copyToClipboard(value)) {
      setCopied(type);
      window.setTimeout(() => setCopied(""), 1800);
    }
  };

  if (!data && !error) return <AppLoader label="Loading referrals..." compact />;

  const code = data?.code || "";
  const link = code ? `${window.location.origin}/register?ref=${code}` : "";
  const d = data?.discount || { pct: 0, qualified: 0, invited: 0, maxPct: 20, pctPerFriend: 1 };
  const friends = data?.friends || [];
  const maxed = d.pct >= d.maxPct;
  const toGo = Math.max(0, Math.ceil((d.maxPct - d.pct) / d.pctPerFriend));

  const shareItems = [
    { key: "link", title: "Your invite link", hint: "Friends who sign up with it are linked to you.", value: link, button: "Copy link" },
    { key: "code", title: "Your code", hint: "Or they can enter this code when they register.", value: code, button: "Copy code", mono: true },
  ];

  return (
    <div className="referral-container">
      <p className="referral-subtitle">
        Invite friends to MetaTrader X. For every friend who reads the whole of Track 1 (free) or starts an Academy or
        mentorship plan, you get 1% off your own plans, up to 20%. Your discount never expires.
      </p>

      {error && <p className="referral-error" role="alert">{error}</p>}

      <section className="referral-discount" aria-labelledby="referral-discount-title">
        <div className="referral-discount-main">
          <span id="referral-discount-title" className="referral-discount-label">Your referral discount</span>
          <strong className="referral-discount-pct">{d.pct}%</strong>
          <span className="referral-discount-sub">
            {maxed
              ? "You've reached the maximum discount. It applies to every Academy and mentorship plan you buy."
              : d.pct > 0
                ? `Off every Academy and mentorship plan you buy. ${toGo} more friend${toGo === 1 ? "" : "s"} to reach ${d.maxPct}%.`
                : "Invite a friend who finishes Track 1 or starts a plan to get your first 1% off."}
          </span>
        </div>
        <div className="referral-meter" role="meter" aria-valuemin={0} aria-valuemax={d.maxPct} aria-valuenow={d.pct} aria-label="Referral discount">
          <span style={{ width: `${(d.pct / d.maxPct) * 100}%` }} />
        </div>
        <div className="referral-meter-scale" aria-hidden="true">
          <span>0%</span>
          <span>{d.maxPct}%</span>
        </div>
        <dl className="referral-counts">
          <div>
            <dt>Friends invited</dt>
            <dd>{d.invited}</dd>
          </div>
          <div>
            <dt>Counting towards your discount</dt>
            <dd>{d.qualified}</dd>
          </div>
        </dl>
        {d.pct > 0 && (
          <div className="referral-use">
            <Link to="/dashboard/learn/plans" className="mx-btn mx-btn-primary">Academy plans</Link>
            <Link to="/dashboard/mentorship/student" className="mx-btn mx-btn-secondary">Mentorship</Link>
          </div>
        )}
      </section>

      <section className="referral-share-card" aria-label="Share your invite link">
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

      <section className="referral-how" aria-labelledby="referral-how-title">
        <h3 id="referral-how-title">How it works</h3>
        <ol>
          {STEPS.map((s) => (
            <li key={s.title}>
              <span className="referral-how-icon">{React.createElement(s.icon, { size: 18, "aria-hidden": true })}</span>
              <div>
                <strong>{s.title}</strong>
                <p>{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="referral-fine">
          The discount is a lower price on plans, never cash, credit or a balance. It is applied when you create an invoice:
          a plan you've already paid for keeps its price, and a bigger discount applies to your next purchase. Signing up,
          or reading only part of Track 1, doesn't count. Each friend counts once. See the <Link to="/terms#referrals">Terms</Link>.
        </p>
      </section>

      <section className="referral-list-card" aria-labelledby="referral-list-title">
        <div className="referral-list-head">
          <h3 id="referral-list-title">Friends you invited</h3>
          <span>{friends.length}</span>
        </div>

        {friends.length === 0 ? (
          <div className="referral-empty-state">No friends yet. People who sign up with your link will appear here.</div>
        ) : (
          <ul className="referrals-list">
            {friends.map((f, i) => (
              <li key={`${f.name}-${f.joinedAt}-${i}`} className="referral-card">
                <div>
                  <strong>{f.name}</strong>
                  <small>Joined {fmtDate(f.joinedAt)}</small>
                </div>
                {f.counts === "plan" || (!f.counts && f.startedPlan) ? (
                  <span className="referral-status"><GraduationCap size={13} aria-hidden="true" /> Started a plan · +1%</span>
                ) : f.counts === "track1" ? (
                  <span className="referral-status"><BookOpenCheck size={13} aria-hidden="true" /> Finished Track 1 · +1%</span>
                ) : (
                  <span className="referral-status waiting">Joined</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
