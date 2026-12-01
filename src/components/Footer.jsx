// src/components/Footer.jsx
import React from "react";
import { Link } from "react-router-dom";
import { useTheme } from "../contexts/ThemeContext.jsx";
import "../styles/Footer.css";

const columns = [
  {
    title: "Account",
    links: [
      { to: "/dashboard/overview", label: "Dashboard" },
      { to: "/dashboard/trade", label: "Trade" },
      { to: "/dashboard/settings", label: "Settings" },
    ],
  },
  {
    title: "Company",
    links: [
      { to: "/about", label: "About us" },
      { to: "/review", label: "Reviews" },
      { to: "/support", label: "Support" },
    ],
  },
  {
    title: "Legal",
    links: [
      { to: "/terms", label: "Terms & Conditions" },
      { to: "/terms", label: "Privacy Policy" },
      { to: "/terms", label: "Cookie Policy" },
      { to: "/terms", label: "Risk Disclosure" },
    ],
  },
];

const Footer = () => {
  const { theme } = useTheme();
  const logoSrc = theme === "light" ? "/logos/MetaX-light.png" : "/logos/MetaX-dark.png";
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="mx-container">
        <div className="footer-top">
          <div className="footer-brand">
            <img src={logoSrc} alt="MetaTraderX" className="footer-logo" />
            <p>Crypto trading with live market pricing.</p>
            <a href="mailto:support@MetaX.com" className="footer-email">
              support@MetaX.com
            </a>
          </div>

          {columns.map((column) => (
            <nav key={column.title} className="footer-column" aria-label={column.title}>
              <h3>{column.title}</h3>
              <ul>
                {column.links.map((link) => (
                  <li key={link.label}>
                    <Link to={link.to}>{link.label}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="footer-bottom">
          <p>© {year} MetaTraderX. All rights reserved.</p>
          <p className="footer-risk">
            Trading cryptocurrencies carries a high level of risk and may not be suitable for all
            investors. You could lose some or all of the money you trade.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
