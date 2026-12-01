import React, { useEffect, useState } from "react";
import { Crown } from "lucide-react";
import "./VipDashboard.css";
import { useUser } from "../contexts/UserContext";
import api from "../utils/axiosInstance";
import AppLoader from "../components/AppLoader";

const vipNames = [
  "Beginner",
  "Amateur",
  "Senior",
  "Talented",
  "Expert",
  "Professional",
  "Master",
  "Legendary",
  "Eternal",
];

const SOURCE_LABELS = { livetrade: "Live trade", copytrade: "Copy trade", referral: "Referral" };

const levelName = (level) => (Number.isInteger(level) ? vipNames[level] : level) || null;

export default function VipDashboard() {
  const { user } = useUser();
  const [history, setHistory] = useState([]);
  const [progress, setProgress] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [historyRes, progressRes] = await Promise.allSettled([
        api.get("/api/vip/history"),
        api.get("/api/vip/progress"),
      ]);
      if (historyRes.status === "fulfilled") {
        const data = historyRes.value.data;
        const list = data?.history || data?.data || data || [];
        setHistory(Array.isArray(list) ? list : []);
      }
      if (progressRes.status === "fulfilled") setProgress(progressRes.value.data);
      setLoading(false);
    })();
  }, []);

  if (loading) return <AppLoader label="Loading VIP status..." compact />;

  const currentLevel = progress?.level ?? user?.vipLevelNumber ?? 0;
  const currentName = progress?.currentName || user?.vipTitle || levelName(currentLevel) || vipNames[0];
  const points = Number(progress?.points ?? user?.vipPoints ?? 0);
  const nextName = levelName(progress?.nextLevel);
  const nextPoints = Number(progress?.nextLevelPoints);
  const percent = Math.min(100, Math.max(0, Number(progress?.progress) || 0));
  const remaining = Number.isFinite(nextPoints) ? Math.max(0, nextPoints - points) : null;

  return (
    <div className="vip-dashboard">
      <section className="vip-level-card" aria-labelledby="vip-level-title">
        <div className="vip-level-top">
          <span className="vip-level-icon" aria-hidden="true">
            <Crown size={22} strokeWidth={1.8} />
          </span>
          <div>
            <span className="vip-level-label">Current level</span>
            <h2 id="vip-level-title">
              {currentName} <span className="vip-level-number">Level {currentLevel}</span>
            </h2>
          </div>
          <div className="vip-points">
            <span className="vip-level-label">Points</span>
            <strong>{points.toLocaleString("en-US")}</strong>
          </div>
        </div>

        {nextName ? (
          <div className="vip-progress">
            <div className="vip-progress-labels">
              <span>Progress to {nextName}</span>
              <span>{percent.toFixed(0)}%</span>
            </div>
            <div className="vip-progress-bar" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
              <span style={{ width: `${percent}%` }} />
            </div>
            {remaining !== null && (
              <p className="vip-progress-note">
                {remaining.toLocaleString("en-US")} more points to reach {nextName}.
              </p>
            )}
          </div>
        ) : (
          <p className="vip-progress-note">You've reached the highest VIP level.</p>
        )}
      </section>

      <section className="vip-history" aria-labelledby="vip-history-title">
        <div className="vip-history-head">
          <h3 id="vip-history-title">Points history</h3>
        </div>
        {history.length ? (
          <ul className="vip-history-list">
            {history.map((h, idx) => (
              <li key={h._id || idx}>
                <div className="vip-history-main">
                  <span className="vip-history-source">{SOURCE_LABELS[h.source] || h.source || "VIP activity"}</span>
                  <span className="vip-history-details">{h.details || ""}</span>
                </div>
                <div className="vip-history-side">
                  <span className="vip-history-points">+{Number(h.points || 0).toLocaleString("en-US")} pts</span>
                  <span className="vip-history-date">
                    {h.createdAt ? new Date(h.createdAt).toLocaleDateString([], { year: "numeric", month: "short", day: "numeric" }) : "—"}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="vip-empty">No points yet. You earn VIP points from closed live trades.</p>
        )}
      </section>
    </div>
  );
}
