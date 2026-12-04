// src/components/Footer.jsx
import React from "react";
import { Link } from "react-router-dom";
import { useTheme } from "../contexts/ThemeContext.jsx";
import { LEGAL_DOCS, SUPPORT_EMAIL } from "../legal/legalDocs";
import "../styles/Footer.css";

const columns = [
  {
    title: "Learn",
    links: [
      { to: "/dashboard/learn", label: "Academy" },
      { to: "/dashboard/trade/demo", label: "Practice trading" },
      { to: "/dashboard/mentorship", label: "Mentorship" },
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
    links: LEGAL_DOCS.map((d) => ({ to: d.path, label: d.label })),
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
            <img src={logoSrc} alt="MetaTrader X" className="footer-logo" />
            <p>Crypto education: the Academy library, practice trading at live prices, and one-to-one mentorship.</p>
            <a href={`mailto:${SUPPORT_EMAIL}`} className="footer-email">
              {SUPPORT_EMAIL}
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
          <p>© {year} MetaTrader X. All rights reserved.</p>
          <p className="footer-risk">
            MetaTrader X is an education platform, not a broker or investment adviser, and nothing on it is financial
            advice. We never take deposits, manage money or offer copy trading. Trading crypto with real money is high
            risk and you can lose all of it. Read our <Link to="/risk">Risk Disclosure</Link>.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
