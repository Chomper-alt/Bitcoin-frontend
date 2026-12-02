// Hero.jsx
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import "../styles/Hero.css";

const MARKETS = [
  { id: "bitcoin", symbol: "BTC", name: "Bitcoin" },
  { id: "ethereum", symbol: "ETH", name: "Ethereum" },
  { id: "binancecoin", symbol: "BNB", name: "BNB" },
  { id: "solana", symbol: "SOL", name: "Solana" },
];

const PRICE_URL = `https://api.coingecko.com/api/v3/simple/price?ids=${MARKETS.map((m) => m.id).join(",")}&vs_currencies=usd&include_24hr_change=true`;

const formatPrice = (value) =>
  Number.isFinite(value)
    ? value.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: value < 100 ? 2 : 0 })
    : "—";

const formatChange = (value) => (Number.isFinite(value) ? `${value >= 0 ? "+" : ""}${value.toFixed(2)}%` : "—");

// Live prices for the hero panel. Shows dashes if the price service can't be reached.
const useMarketPrices = () => {
  const [prices, setPrices] = useState({});
  const [updatedAt, setUpdatedAt] = useState(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch(PRICE_URL, { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (active) {
          setPrices(data);
          setUpdatedAt(new Date());
        }
      } catch {
        /* keep the last prices */
      }
    };
    load();
    const timer = window.setInterval(load, 60000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, []);

  return { prices, updatedAt };
};

const Hero = () => {
  const { prices, updatedAt } = useMarketPrices();

  return (
    <section className="hero-section">
      <div className="hero-container mx-container">
        <div className="hero-text">
          <span className="mx-eyebrow">Crypto trading platform</span>
          <h1>Trade the crypto markets with clarity.</h1>
          <p>
            Live and practice trading on Bitcoin, Ethereum, BNB and Solana, with professional charts and
            prices taken from major exchanges in real time.
          </p>
          <div className="hero-actions">
            <Link to="/dashboard/overview" className="mx-btn mx-btn-primary">
              Open dashboard <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <Link to="/dashboard/trade/demo" className="mx-btn mx-btn-secondary">
              Try practice trading
            </Link>
          </div>
        </div>

        <div className="hero-markets" aria-label="Market prices">
          <div className="hero-markets-head">
            <span>Markets</span>
            <span className="hero-markets-status">
              <span className="hero-live-dot" aria-hidden="true" />
              {updatedAt ? `Updated ${updatedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : "Loading prices"}
            </span>
          </div>
          <table className="hero-markets-table">
            <thead>
              <tr>
                <th scope="col">Asset</th>
                <th scope="col">Price</th>
                <th scope="col">24h</th>
              </tr>
            </thead>
            <tbody>
              {MARKETS.map((m) => {
                const price = prices[m.id]?.usd;
                const change = prices[m.id]?.usd_24h_change;
                const direction = !Number.isFinite(change) ? "" : change >= 0 ? "up" : "down";
                return (
                  <tr key={m.id}>
                    <td>
                      <span className="hero-asset-symbol">{m.symbol}</span>
                      <span className="hero-asset-name">{m.name}</span>
                    </td>
                    <td className="hero-num">{formatPrice(price)}</td>
                    <td className={`hero-num hero-change ${direction}`}>{formatChange(change)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="hero-markets-foot">Prices in USD · Source: CoinGecko</p>
        </div>
      </div>
    </section>
  );
};

export default Hero;
