// src/shop/items.js
// How shop items look in the app. Prices, ownership and the EXP boost rules come from the
// server (bitcoin-backend/config/shopConfig.js); theme ids here must match its SHOP_ITEMS.
export const SHOP_THEMES = {
  "shop-pink": { label: "Pink", swatch: "linear-gradient(135deg, #ff7eb6, #e0368a)" },
  "shop-red": { label: "Red", swatch: "linear-gradient(135deg, #ff6b81, #c8102e)" },
  "shop-green": { label: "Green", swatch: "linear-gradient(135deg, #34d399, #047857)" },
  "shop-yellow": { label: "Yellow", swatch: "linear-gradient(135deg, #fde047, #eab308)" },
  "shop-rainbow": { label: "Rainbow", swatch: "linear-gradient(135deg, #ff4d6d, #ffb347, #ffe14d, #3ddc97, #3aa0ff, #a06bff)" },
  "shop-gold": { label: "Gold Luxe", swatch: "linear-gradient(135deg, #fff1a8, #d4a017 45%, #8a6210 70%, #f6d77a)" },
};
export const SHOP_THEME_IDS = Object.keys(SHOP_THEMES);
