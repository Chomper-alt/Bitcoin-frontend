// src/admin/sections.js
// The admin sections, shared by the navigation and the overview shortcuts.
import {
  ArrowLeftRight,
  Crown,
  GraduationCap,
  LayoutDashboard,
  LifeBuoy,
  Radio,
  Send,
  ShieldAlert,
  UserPlus,
  Users,
} from "lucide-react";
import { COPY_TRADING_ENABLED } from "../config/features";

export const ADMIN_SECTIONS = [
  { to: "/admin/dashboard", label: "Overview", icon: LayoutDashboard },
  { to: "/admin/users", label: "Users", icon: Users },
  { to: "/admin/transactions", label: "Transactions", icon: ArrowLeftRight },
  { to: "/admin/tickets", label: "Tickets", icon: LifeBuoy },
  { to: "/admin/mentors", label: "Mentor hiring", icon: UserPlus },
  { to: "/admin/mentorship-students", label: "Mentorship students", icon: GraduationCap },
  { to: "/admin/hpdm", label: "HPDM requests", icon: Crown },
  { to: "/admin/chat", label: "Chat moderation", icon: ShieldAlert },
  ...(COPY_TRADING_ENABLED
    ? [
        { to: "/admin/signals", label: "Signals", icon: Radio },
        { to: "/admin/signal-requests", label: "Signal requests", icon: Send },
      ]
    : []),
];

/** The section the current page belongs to (mentor pages count as "Mentor hiring"). */
export function currentSection(pathname) {
  if (pathname === "/admin" || pathname === "/admin/") return ADMIN_SECTIONS[0];
  return ADMIN_SECTIONS.find((s) => pathname === s.to || pathname.startsWith(`${s.to}/`)) || null;
}
