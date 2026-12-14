// src/shop/items.js
// How shop themes look and are described in the app. Prices, ownership and the EXP boost rules
// come from the server (bitcoin-backend/config/shopConfig.js); theme ids here must match its
// SHOP_ITEMS. Each theme is styled in shop-themes.css.
export const SHOP_THEMES = {
  "shop-pink": {
    label: "Blossom",
    colour: "Pink",
    swatch: "linear-gradient(135deg, #ff8dbd, #e0368a)",
    features: ["Plum-dark app with petal glows", "Pink gradient buttons and menu", "Rose-tinted cards, text and borders"],
  },
  "shop-red": {
    label: "Crimson",
    colour: "Red",
    swatch: "linear-gradient(135deg, #ff5c75, #b80d29)",
    features: ["Charcoal-red app with an ember glow", "Crimson gradient buttons and menu", "Red-tinted cards, text and borders"],
  },
  "shop-green": {
    label: "Emerald",
    colour: "Green",
    swatch: "linear-gradient(135deg, #5ee0b8, #0f9f74)",
    features: ["Forest-dark app on a terminal grid", "Emerald gradient buttons and menu", "Mint-tinted cards, text and borders"],
  },
  "shop-yellow": {
    label: "Sunburst",
    colour: "Yellow",
    swatch: "linear-gradient(135deg, #fde047, #f59e0b)",
    features: ["Warm-dark app with sun rays", "Golden-yellow gradient buttons", "Amber-tinted cards, text and borders"],
  },
  "shop-rainbow": {
    label: "Prism",
    colour: "Rainbow",
    swatch: "linear-gradient(135deg, #ff4d6d, #ff9f43, #ffd93d, #3ddc97, #3aa0ff, #a06bff)",
    features: ["A slowly moving aurora behind the app", "Iridescent glass cards", "Flowing rainbow buttons and headings"],
  },
  "shop-gold": {
    label: "Gold Luxe",
    colour: "Gold",
    swatch: "linear-gradient(135deg, #fff1a8, #d4a017 45%, #8a6210 70%, #f6d77a)",
    features: ["Velvet black with a fine gold lattice", "Gold-framed cards and serif titles", "Metallic buttons with a light sweep"],
  },
};
export const SHOP_THEME_IDS = Object.keys(SHOP_THEMES);
