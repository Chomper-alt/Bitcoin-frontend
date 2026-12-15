import React from "react";
import { Activity, CandlestickChart, FlaskConical, LifeBuoy } from "lucide-react";
import "../styles/Features.css";

const features = [
  {
    title: "Real-time pricing",
    desc: "Trades open and close at live prices from major exchanges, settled on our servers.",
    icon: <Activity size={20} strokeWidth={1.8} />,
  },
  {
    title: "Practice trading",
    desc: "Practise what you learn at live prices with a free practice balance: spot and futures, with real fees, stops and nothing at risk.",
    icon: <FlaskConical size={20} strokeWidth={1.8} />,
  },
  {
    title: "Professional charts",
    desc: "Full TradingView charts with indicators and timeframes on every supported pair.",
    icon: <CandlestickChart size={20} strokeWidth={1.8} />,
  },
  {
    title: "Responsive support",
    desc: "Raise a ticket from your dashboard and track every reply in one place.",
    icon: <LifeBuoy size={20} strokeWidth={1.8} />,
  },
];

export default function Features() {
  return (
    <section className="features-section">
      <div className="mx-container">
        <div className="features-head">
          <span className="mx-eyebrow">Platform</span>
          <h2 className="mx-section-title features-title">Everything you need to trade with focus</h2>
          <p className="mx-section-lead">
            A clean trading workspace built around the tools traders actually use.
          </p>
        </div>

        <div className="features-grid">
          {features.map(({ title, desc, icon }) => (
            <article key={title} className="feature-card">
              <span className="feature-icon" aria-hidden="true">
                {icon}
              </span>
              <h3>{title}</h3>
              <p>{desc}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
