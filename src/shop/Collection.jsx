// src/shop/Collection.jsx
// My Collection: the member's digital collectibles (recorded on MetaTrader X, not blockchain
// NFTs), with each copy's number, unique ID, and how and when it was acquired.
import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Gem, Gift, ShoppingCart } from "lucide-react";
import api from "../utils/axiosInstance";
import AppLoader from "../components/AppLoader";
import { Artwork, RarityBadge } from "./Catalogue";
import { RARITY } from "./nft";
import "./shop.css";

const fmtDate = (d) => new Date(d).toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" });

export default function Collection() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    api
      .get("/api/catalogue/collection")
      .then((res) => live && setData(res.data))
      .catch((err) => live && setError(err?.response?.data?.message || "Your collection couldn't be loaded. Please try again."));
    return () => {
      live = false;
    };
  }, []);

  if (error) return <div className="sh"><p className="sh-error" role="alert">{error}</p></div>;
  if (!data) return <AppLoader label="Loading your collection..." compact />;

  const copies = data.copies;
  const gifts = copies.filter((c) => c.how === "gift").length;
  const rarest = copies.reduce((best, c) => {
    const order = Object.keys(RARITY);
    return !best || order.indexOf(c.collectible.rarity) > order.indexOf(best) ? c.collectible.rarity : best;
  }, null);

  return (
    <div className="sh">
      <header className="sh-hero">
        <div>
          <span className="sh-eyebrow"><Gem size={14} aria-hidden="true" /> My collection</span>
          <h2>Your collectibles</h2>
          <p>Every piece you own, with its number and ID. Digital collectibles recorded on MetaTrader X: they have no cash value and can't be resold.</p>
        </div>
        <div className="sh-hero-stat">
          <strong>{copies.length}</strong>
          <span>{copies.length === 1 ? "piece" : "pieces"}{gifts ? ` · ${gifts} gifted` : ""}</span>
          {rarest && <RarityBadge rarity={rarest} />}
        </div>
      </header>

      {copies.length ? (
        <div className="nft-grid">
          {copies.map((c) => (
            <article key={c.uid} className="nft-card owned" style={{ "--rarity": (RARITY[c.collectible.rarity] || RARITY.common).color }}>
              <Link to={`/dashboard/catalogue/nft/${c.collectible.slug}`} className="nft-card-art" aria-label={`${c.collectible.name}: details`}>
                <Artwork src={c.collectible.image} name={c.collectible.name} />
                <span className="nft-owned">#{c.serial}{c.collectible.editionSize ? ` / ${c.collectible.editionSize}` : ""}</span>
              </Link>
              <div className="nft-card-body">
                <div className="nft-card-top">
                  <RarityBadge rarity={c.collectible.rarity} />
                  <span className="nft-how">
                    {c.how === "gift" ? <Gift size={13} aria-hidden="true" /> : <ShoppingCart size={13} aria-hidden="true" />}
                    {c.how === "gift" ? "Gift" : "Bought"} · {fmtDate(c.at)}
                  </span>
                </div>
                <strong className="nft-card-name">{c.collectible.name}</strong>
                <code className="nft-uid">{c.uid}</code>
                {c.note && <p className="nft-gift-note">“{c.note}”</p>}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="nft-empty">
          <Gem size={30} aria-hidden="true" />
          <p>No collectibles yet. Browse the NFT section of the catalogue to start your collection.</p>
          <Link to="/dashboard/catalogue/nft" className="mx-btn mx-btn-primary">Browse collectibles</Link>
        </div>
      )}
    </div>
  );
}

/** On the profile: a strip of the member's collectibles. Hidden when they have none. */
export function CollectionShowcase() {
  const [copies, setCopies] = useState(null);
  useEffect(() => {
    let live = true;
    api
      .get("/api/catalogue/collection")
      .then((res) => live && setCopies(res.data.copies || []))
      .catch(() => live && setCopies([]));
    return () => {
      live = false;
    };
  }, []);
  if (!copies?.length) return null;
  return (
    <section className="nft-showcase" aria-labelledby="nft-showcase-title">
      <div className="nft-showcase-head">
        <h3 id="nft-showcase-title"><Gem size={17} aria-hidden="true" /> Collection</h3>
        <Link to="/dashboard/collection" className="sh-link">See all {copies.length}</Link>
      </div>
      <div className="nft-showcase-row">
        {copies.slice(0, 6).map((c) => (
          <Link key={c.uid} to={`/dashboard/catalogue/nft/${c.collectible.slug}`} className="nft-showcase-item" style={{ "--rarity": (RARITY[c.collectible.rarity] || RARITY.common).color }} title={`${c.collectible.name} #${c.serial}`}>
            <Artwork src={c.collectible.image} name={c.collectible.name} />
            <span>#{c.serial}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
