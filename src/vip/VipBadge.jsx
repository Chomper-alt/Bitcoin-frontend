// src/vip/VipBadge.jsx
// A member's VIP badge: the level's icon and name in the level's colour.
import React from "react";
import { vipLevel } from "./levels";
import "./vip.css";

export default function VipBadge({ level, size = "md", showLevel = false }) {
  const l = vipLevel(level);
  return (
    <span className={`vip-badge vip-badge-${size}`} style={{ "--badge": l.color }} title={`VIP level ${l.level}: ${l.name}`}>
      {React.createElement(l.icon, { size: size === "lg" ? 22 : size === "sm" ? 12 : 14, "aria-hidden": true })}
      <span>{l.name}</span>
      {showLevel && <span className="vip-badge-level">Lv {l.level}</span>}
    </span>
  );
}
