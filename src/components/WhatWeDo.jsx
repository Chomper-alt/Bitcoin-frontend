// src/components/WhatWeDo.jsx
import React from "react";
import { Link } from "react-router-dom";
import { Check } from "lucide-react";
import "../styles/WhatWeDo.css";

const points = [
  "Buy or sell the four largest crypto markets against USDT",
  "Short, fixed trade durations of 1, 5 or 15 minutes",
  "Clear entry, exit and result on every trade in your history",
  "Light and dark themes on web and the Android app",
];

const specs = [
  { label: "Markets", value: "BTC · ETH · BNB · SOL" },
  { label: "Quote currency", value: "USDT" },
  { label: "Trade durations", value: "1m · 5m · 15m" },
  { label: "Pricing", value: "Live exchange prices" },
  { label: "Charts", value: "TradingView" },
  { label: "Practice mode", value: "Demo trading" },
];

const WhatWeDo = () => {
  return (
    <section className="what-we-do-section">
      <div className="what-we-do-content mx-container">
        <div className="what-we-do-text">
          <span className="mx-eyebrow">The platform</span>
          <h2 className="mx-section-title what-we-do-title">A focused workspace for short-term trading</h2>
          <p className="mx-section-lead">
            MetaTraderX keeps trading simple: pick a market, choose your direction and duration, and
            follow the result on a live chart.
          </p>

          <ul className="what-we-do-list">
            {points.map((point) => (
              <li key={point}>
                <Check size={16} strokeWidth={2.2} aria-hidden="true" />
                <span>{point}</span>
              </li>
            ))}
          </ul>

          <Link to="/dashboard/trade/live" className="mx-btn mx-btn-primary">
            Go to live trading
          </Link>
        </div>

        <dl className="what-we-do-specs">
          {specs.map((spec) => (
            <div key={spec.label} className="what-spec">
              <dt>{spec.label}</dt>
              <dd>{spec.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
};

export default WhatWeDo;
