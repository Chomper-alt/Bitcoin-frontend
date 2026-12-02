// src/dashboard/Trade.jsx
import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, FlaskConical, LineChart, Users } from "lucide-react";
import { COPY_TRADING_ENABLED } from "../config/features";
import "./Trade.css";

const options = [
  {
    title: "Practice trading",
    description: "Practise at real market prices with a free practice balance. It isn't money and can't be withdrawn.",
    route: "/dashboard/trade/demo",
    icon: <FlaskConical size={20} strokeWidth={1.8} />,
    tag: "Practice",
  },
  {
    title: "Live trading",
    description: "Trade BTC, ETH, BNB and SOL at live market prices using your wallet balance.",
    route: "/dashboard/trade/live",
    icon: <LineChart size={20} strokeWidth={1.8} />,
    tag: "Live prices",
  },
  {
    title: "Copy trading",
    description: "Automatically copy the admin’s trades and earn with them.",
    route: "/dashboard/trade/copy",
    icon: <Users size={20} strokeWidth={1.8} />,
    enabled: COPY_TRADING_ENABLED,
  },
].filter((option) => option.enabled !== false);

const Trade = () => (
  <div className="trade-landing">
    <p className="trade-intro">Choose how you want to trade.</p>
    <div className="trade-options">
      {options.map(({ title, description, route, icon, tag }) => (
        <Link key={route} to={route} className="trade-card" aria-label={`Open ${title}`}>
          <span className="trade-card-top">
            <span className="trade-icon" aria-hidden="true">{icon}</span>
            {tag && <span className="trade-tag">{tag}</span>}
          </span>
          <span className="trade-card-copy">
            <h3>{title}</h3>
            <p>{description}</p>
          </span>
          <span className="trade-btn">
            Open <ArrowRight size={16} aria-hidden="true" />
          </span>
        </Link>
      ))}
    </div>
  </div>
);

export default Trade;
