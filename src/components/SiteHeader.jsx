import React from "react";
import { Link, NavLink } from "react-router-dom";
import { LayoutDashboard } from "lucide-react";
import { useTheme } from "../contexts/ThemeContext.jsx";
import { useUser } from "../contexts/UserContext";
import "../styles/Header.css";

const navLinks = [
  { to: "/about", label: "About" },
  { to: "/review", label: "Reviews" },
  { to: "/support", label: "Support" },
];

const SiteHeader = () => {
  const { theme } = useTheme();
  const { user } = useUser();
  const logoSrc = theme === "light" ? "/logos/MetaX-light.png" : "/logos/MetaX-dark.png";
  const isLoggedIn = Boolean(user);

  return (
    <header className={`site-header ${isLoggedIn ? "site-header-authenticated" : "site-header-guest"}`}>
      <div className="site-header-inner mx-container">
        <div className="logo">
          <Link to="/home" className="site-logo-brand" aria-label="Meta X Broker home">
            <img src={logoSrc} alt="Meta X Broker" className="site-logo-img" />
          </Link>
        </div>

        <nav className="site-nav" aria-label="Main">
          {navLinks.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) => `mx-nav-link ${isActive ? "active" : ""}`}
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="nav-buttons">
          {isLoggedIn ? (
            <Link to="/dashboard/overview" className="mx-btn mx-btn-primary nav-btn-dashboard">
              <LayoutDashboard size={16} aria-hidden="true" />
              <span>Dashboard</span>
            </Link>
          ) : (
            <>
              <Link to="/login" className="mx-btn mx-btn-secondary nav-btn-login">
                Log in
              </Link>
              <Link to="/register" className="mx-btn mx-btn-primary nav-btn-register">
                Create account
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export default SiteHeader;
