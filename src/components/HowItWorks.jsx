// src/components/HowItWorks.jsx
import React from "react";
import { Link } from "react-router-dom";
import "../styles/HowItWorks.css";

const steps = [
  {
    title: "Create your account",
    text: "Sign up in a couple of minutes with your email and phone number.",
  },
  {
    title: "Practise in demo",
    text: "Learn the trading screen and test ideas on simulated markets first.",
  },
  {
    title: "Trade live markets",
    text: "Choose a pair, size and duration, then buy or sell at the live price.",
  },
];

export default function HowItWorks() {
  return (
    <section className="how-it-works">
      <div className="mx-container">
        <div className="how-head">
          <div>
            <span className="mx-eyebrow">How it works</span>
            <h2 className="mx-section-title">Start trading in three steps</h2>
          </div>
          <Link to="/dashboard/trade" className="mx-btn mx-btn-secondary">
            Start trading
          </Link>
        </div>

        <ol className="how-steps">
          {steps.map((step, index) => (
            <li key={step.title} className="how-step">
              <span className="how-step-number">{String(index + 1).padStart(2, "0")}</span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
