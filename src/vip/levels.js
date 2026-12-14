// src/vip/levels.js
// VIP levels as shown in the app: name, XP needed, badge icon and colour, and the app theme
// each level unlocks. The XP rules and thresholds live on the server
// (bitcoin-backend/config/prestigeConfig.js); keep the two in step.
import { SHOP_THEME_IDS } from "../shop/items";
import { Award, BookOpen, Crown, Flame, Gem, Infinity as InfinityIcon, Leaf, Sprout, Star } from "lucide-react";

export const VIP_LEVELS = [
  { level: 0, name: "Beginner", xp: 0, icon: Sprout, color: "#2f8cff", theme: "classic", themeLabel: "Classic Blue" },
  { level: 1, name: "Amateur", xp: 250, icon: Leaf, color: "#22b8cf", theme: "cyan", themeLabel: "Cyan" },
  { level: 2, name: "Senior", xp: 1000, icon: BookOpen, color: "#6c7cff", theme: "indigo", themeLabel: "Indigo" },
  { level: 3, name: "Talented", xp: 2500, icon: Star, color: "#a06bff", theme: "violet", themeLabel: "Violet" },
  { level: 4, name: "Expert", xp: 5000, icon: Award, color: "#f5a524", theme: "amber", themeLabel: "Amber" },
  { level: 5, name: "Professional", xp: 10000, icon: Gem, color: "#e352d6", theme: "magenta", themeLabel: "Magenta" },
  { level: 6, name: "Master", xp: 17500, icon: Crown, color: "#e8c15a", theme: "gold", themeLabel: "Gold" },
  { level: 7, name: "Legendary", xp: 27500, icon: Flame, color: "#c084fc", theme: "aurora", themeLabel: "Aurora" },
  { level: 8, name: "Eternal", xp: 40000, icon: InfinityIcon, color: "#f0d48a", theme: "eternal", themeLabel: "Eternal" },
];

export const vipLevel = (level) => VIP_LEVELS[Math.max(0, Math.min(VIP_LEVELS.length - 1, Number(level) || 0))];

// The app theme: an accent colour set on <html data-accent>, styled in vip-themes.css (level
// themes) and src/shop/shop-themes.css (themes bought in the shop).
const KEY = "vipTheme";
export const VIP_THEMES = VIP_LEVELS.map((l) => l.theme);

export function applyVipTheme(theme) {
  const t = VIP_THEMES.includes(theme) || SHOP_THEME_IDS.includes(theme) ? theme : "classic";
  if (t === "classic") {
    document.documentElement.removeAttribute("data-accent");
    localStorage.removeItem(KEY);
  } else {
    document.documentElement.setAttribute("data-accent", t);
    localStorage.setItem(KEY, t);
  }
  return t;
}

export const savedVipTheme = () => localStorage.getItem(KEY) || "classic";

/** Shows a theme without saving it (the shop's Preview button). applyVipTheme puts the saved one back. */
export function previewTheme(theme) {
  if (theme === "classic") document.documentElement.removeAttribute("data-accent");
  else document.documentElement.setAttribute("data-accent", theme);
}
