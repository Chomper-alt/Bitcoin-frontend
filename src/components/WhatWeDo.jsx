// src/components/WhatWeDo.jsx
// Home page: the mentorship program, beside a short fact sheet.
import React from "react";
import { Link } from "react-router-dom";
import { Check } from "lucide-react";
import "../styles/WhatWeDo.css";

const points = [
  "Mentors are hired by the owners, and every mentor's identity is checked",
  "Each mentor's label says who checked their trading record: the site, the owners, or nobody yet",
  "A weekly study plan you agree with your mentor, built around the times you're free",
  "Trade classes and live sessions held only on MetaTrader X",
];

const specs = [
  { label: "Plans", value: "1, 3, 6 or 12 months" },
  { label: "Before you join", value: "Academy Tracks 1–4 + 100 practice trades" },
  { label: "Schedule", value: "Built around your free time" },
  { label: "Mentor records", value: "Exchange-verified or owner-reviewed" },
  { label: "Payment", value: "Bitcoin, on the site only" },
  { label: "Mentors never", value: "Ask for money or trade for you" },
];

const WhatWeDo = () => {
  return (
    <section className="what-we-do-section">
      <div className="what-we-do-content mx-container">
        <div className="what-we-do-text">
          <span className="mx-eyebrow">Mentorship</span>
          <h2 className="mx-section-title what-we-do-title">Learn one-to-one from an experienced trader</h2>
          <p className="mx-section-lead">
            Build the groundwork in the Academy and on the practice account, then study with a mentor who teaches you
            their process on real charts, week by week. Mentorship is education, not an investment.
          </p>

          <ul className="what-we-do-list">
            {points.map((point) => (
              <li key={point}>
                <Check size={16} strokeWidth={2.2} aria-hidden="true" />
                <span>{point}</span>
              </li>
            ))}
          </ul>

          <Link to="/dashboard/mentorship" className="mx-btn mx-btn-primary">
            Explore mentorship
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
