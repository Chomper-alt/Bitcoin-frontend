// src/components/JoinTheCommunity.jsx
// Closing call to action at the bottom of the home page.
import React from "react";
import { Link } from "react-router-dom";
import "../styles/JoinTheCommunity.css";

const JoinTheCommunity = () => {
  return (
    <section className="community-section">
      <div className="mx-container">
        <div className="community-panel">
          <div className="community-text">
            <h2 className="mx-section-title">Ready to begin your trading journey, from novice to professional?</h2>
            <p className="mx-section-lead">
              Learn in the Academy, practise at real prices without risking money, and study with a mentor when you're
              ready.
            </p>
          </div>
          <div className="community-actions">
            <Link to="/dashboard/learn" className="mx-btn mx-btn-primary">
              Join the Academy
            </Link>
            <Link to="/dashboard/mentorship" className="mx-btn mx-btn-secondary">
              Join mentorship
            </Link>
            <Link to="/dashboard/trade/demo" className="mx-btn mx-btn-secondary">
              Start practice trading
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default JoinTheCommunity;
