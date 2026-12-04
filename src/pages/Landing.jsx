// src/pages/Landing.jsx
// Minimal entry page: the site name and account actions only.
import React from "react";
import { Link } from "react-router-dom";
import { useTheme } from "../contexts/ThemeContext.jsx";
import { useUser } from "../contexts/UserContext";
import "../styles/Landing.css";

const Landing = () => {
  const { theme } = useTheme();
  const { user } = useUser();
  const logoSrc = theme === "light" ? "/logos/MetaX-light.png" : "/logos/MetaX-dark.png";

  return (
    <main className="landing">
      <div className="landing-card">
        <img src={logoSrc} alt="MetaTrader X" className="landing-logo" />
        <h1 className="landing-name">MetaTrader X</h1>

        <div className="landing-actions">
          {user ? (
            <Link to="/dashboard/overview" className="mx-btn mx-btn-primary">
              Open dashboard
            </Link>
          ) : (
            <>
              <Link to="/register" className="mx-btn mx-btn-primary">
                Register
              </Link>
              <Link to="/login" className="mx-btn mx-btn-secondary">
                Log in
              </Link>
            </>
          )}
        </div>
      </div>
    </main>
  );
};

export default Landing;
