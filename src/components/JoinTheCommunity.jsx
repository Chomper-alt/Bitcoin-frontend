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
            <h2 className="mx-section-title">Ready to start trading?</h2>
            <p className="mx-section-lead">
              Practise in the demo, then trade live when you're ready. Questions? Our support team
              is here to help.
            </p>
          </div>
          <div className="community-actions">
            <Link to="/dashboard/trade" className="mx-btn mx-btn-primary">
              Start trading
            </Link>
            <Link to="/support" className="mx-btn mx-btn-secondary">
              Contact support
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default JoinTheCommunity;
