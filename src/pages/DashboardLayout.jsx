import React, { useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import {
  BarChart3,
  BookOpen,
  Crown,
  FileText,
  GraduationCap,
  Home,
  LayoutDashboard,
  Menu,
  MessageCircle,
  Presentation,
  ReceiptText,
  Settings,
  ShieldCheck,
  Star,
  UserRound,
  UsersRound,
  Store,
  CalendarDays,
  Gem,
} from "lucide-react";
import VipBadge from "../vip/VipBadge";
import "../styles/DashboardLayout.css";
import { useUser } from "../contexts/UserContext";
import AppLoader from "../components/AppLoader";
import { useTheme } from "../contexts/ThemeContext.jsx";
import { getUserAvatarUrl } from "../utils/normalizeImageUrl";
import { hasPanel, useMentorshipSummary } from "../mentorship/summary";

const NAV_GROUPS = [
  {
    label: "Trading",
    items: [
      { name: "Overview", path: "/dashboard/overview", icon: LayoutDashboard },
      { name: "Practice trading", path: "/dashboard/trade", icon: BarChart3 },
      { name: "Academy", path: "/dashboard/learn", icon: BookOpen },
      { name: "Mentorship", path: "/dashboard/mentorship", icon: GraduationCap },
      { name: "Lecture Theater", path: "/dashboard/theater", icon: Presentation },
      { name: "Events", path: "/dashboard/events", icon: CalendarDays },
      { name: "Catalogue", path: "/dashboard/catalogue", icon: Store },
      { name: "Purchases", path: "/dashboard/purchases", icon: ReceiptText },
    ],
  },
  {
    label: "Account",
    items: [
      { name: "Profile", path: "/dashboard/profile", icon: UserRound },
      { name: "My collection", path: "/dashboard/collection", icon: Gem },
      { name: "VIP", path: "/dashboard/vip", icon: Crown },
      { name: "Referrals", path: "/dashboard/referrals", icon: UsersRound },
      { name: "Settings", path: "/dashboard/settings", icon: Settings },
    ],
  },
  {
    label: "Help",
    items: [
      { name: "Support", path: "/support", icon: MessageCircle },
      { name: "Reviews", path: "/review", icon: Star },
      { name: "Terms", path: "/terms", icon: FileText },
    ],
  },
];

const BOTTOM_ITEMS = [
  { name: "Overview", path: "/dashboard/overview", icon: LayoutDashboard },
  { name: "Practice", path: "/dashboard/trade", icon: BarChart3 },
  { name: "Academy", path: "/dashboard/learn", icon: BookOpen },
  { name: "Catalogue", path: "/dashboard/catalogue", icon: Store },
];

const PAGE_TITLES = [
  ["/dashboard/overview", "Overview"],
  ["/dashboard/learn", "Trading Academy"],
  ["/dashboard/mentorship", "Mentorship"],
  ["/dashboard/trade", "Practice trading"],
  ["/dashboard/catalogue", "Catalogue"],
  ["/dashboard/collection", "My collection"],
  ["/dashboard/events", "Events"],
  ["/dashboard/theater", "Lecture Theater"],
  ["/dashboard/purchases", "Purchases"],
  ["/dashboard/profile", "Profile"],
  ["/dashboard/vip", "VIP"],
  ["/dashboard/referrals", "Referrals"],
  ["/dashboard/settings", "Settings"],
];

const isActivePath = (current, path) => current === path || current.startsWith(`${path}/`);

const NavItem = ({ item, current, onClick, className }) => {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.path}
      className={`${className} ${isActivePath(current, item.path) ? "active" : ""}`}
      onClick={onClick}
    >
      <Icon size={18} strokeWidth={1.9} aria-hidden="true" />
      <span>{item.name}</span>
    </NavLink>
  );
};

const DashboardLayout = () => {
  const { user, loading } = useUser();
  const location = useLocation();
  const current = location.pathname;
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { theme } = useTheme();
  const mentorship = useMentorshipSummary();
  const logoSrc = theme === "light" ? "/logos/MetaX-light.png" : "/logos/MetaX-dark.png";

  if (loading) {
    return <AppLoader label="Loading account..." />;
  }

  // Panels that unlock with a role: mentorship (mentors and students) and admin.
  const panels = [
    hasPanel(mentorship) && { name: "Mentorship panel", path: "/mentorship", icon: Presentation },
    user?.isAdmin && { name: "Admin panel", path: "/admin", icon: ShieldCheck },
  ].filter(Boolean);
  const groups = panels.length ? [...NAV_GROUPS, { label: "Panels", items: panels }] : NAV_GROUPS;

  const pageTitle = PAGE_TITLES.find(([path]) => isActivePath(current, path))?.[1] || "Dashboard";
  const displayName = [user?.firstName, user?.lastName].filter(Boolean).join(" ") || user?.username || "Account";
  const avatar = getUserAvatarUrl(user) || "/images/default-avatar.png";

  // The practice terminal fills the screen.
  const isDedicatedSimulator = isActivePath(current, "/dashboard/trade");

  const closeSidebar = () => setSidebarOpen(false);

  return (
    <div
      className={`dashboard-container ${isDedicatedSimulator ? "dashboard-simulator-mode" : ""}`}
    >
      {/* Mobile top bar */}
      <header className="dashboard-mobile-topbar">
        <Link to="/home" className="mobile-logo dashboard-logo-link" aria-label="MetaTrader X home">
          <img src={logoSrc} alt="MetaTrader X" className="dashboard-logo-img" />
        </Link>
        <span className="dashboard-mobile-title">{pageTitle}</span>
      </header>

      {sidebarOpen && <button className="sidebar-backdrop" onClick={closeSidebar} aria-label="Close menu" />}

      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`} aria-label="Dashboard menu">
        <Link to="/home" className="sidebar-brand" onClick={closeSidebar} aria-label="MetaTrader X home">
          <img src={logoSrc} alt="MetaTrader X" />
        </Link>

        <nav className="sidebar-nav" aria-label="Dashboard navigation">
          {groups.map((group) => (
            <div key={group.label} className="sidebar-group">
              <span className="sidebar-group-label">{group.label}</span>
              {group.items.map((item) => (
                <NavItem key={item.path} item={item} current={current} onClick={closeSidebar} className="nav-link" />
              ))}
            </div>
          ))}
        </nav>

        <Link to="/dashboard/profile" className="sidebar-account" onClick={closeSidebar}>
          <img
            src={avatar}
            alt=""
            onError={(e) => {
              e.currentTarget.src = "/images/default-avatar.png";
            }}
          />
          <span className="sidebar-account-text">
            <span className="sidebar-account-name">{displayName}</span>
            <span className="sidebar-account-meta"><VipBadge level={user?.vipLevelNumber ?? 0} size="sm" /></span>
          </span>
        </Link>
      </aside>

      <div className="dashboard-main">
        <header className="dashboard-topbar">
          <h1 className="dashboard-page-title">{pageTitle}</h1>
          <Link to="/home" className="dashboard-home-link">
            <Home size={16} aria-hidden="true" />
            <span>Home</span>
          </Link>
        </header>

        <main className="dashboard-content">
          <Outlet />
        </main>
      </div>

      {!isDedicatedSimulator && (
        <nav className="dashboard-bottom-nav" aria-label="Mobile dashboard navigation">
          {BOTTOM_ITEMS.map((item) => (
            <NavItem key={item.path} item={item} current={current} className="bottom-nav-link" />
          ))}
          <button
            type="button"
            className={`bottom-nav-link bottom-nav-button ${sidebarOpen ? "active" : ""}`}
            onClick={() => setSidebarOpen(true)}
            aria-label="Open dashboard menu"
          >
            <Menu size={18} aria-hidden="true" />
            <span>Menu</span>
          </button>
        </nav>
      )}
    </div>
  );
};

export default DashboardLayout;
