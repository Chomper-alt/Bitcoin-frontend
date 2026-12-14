// src/shop/nft.js
// How collectible rarities look. Rarity describes how many copies there are, not a value:
// collectibles have no cash value and can't be resold.
export const RARITY = {
  common: { label: "Common", color: "#94a3b8" },
  uncommon: { label: "Uncommon", color: "#22c55e" },
  rare: { label: "Rare", color: "#3b82f6" },
  epic: { label: "Epic", color: "#a855f7" },
  legendary: { label: "Legendary", color: "#f59e0b" },
};

export const editionText = (c) => {
  if (c.editionSize == null) return c.forSale ? "Unlimited edition" : "Gift only";
  if (c.soldOut) return `Sold out · ${c.editionSize} made`;
  return `${c.remaining} of ${c.editionSize} left`;
};
