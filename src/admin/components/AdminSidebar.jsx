// src/admin/components/AdminSidebar.jsx
// Admin navigation. Desktop: a sidebar. Phones and the app: a top bar with the current section
// and a row of section tabs that scrolls sideways.
import React, { useEffect, useRef } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { ADMIN_SECTIONS, currentSection } from "../sections";

export default function AdminSidebar() {
  const { pathname } = useLocation();
  const section = currentSection(pathname);
  const tabsRef = useRef(null);

  // Keep the active tab in view on phones.
  useEffect(() => {
    const active = tabsRef.current?.querySelector(".active");
    active?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [pathname]);

  const links = ADMIN_SECTIONS.map(({ to, label, icon }) => (
    <NavLink key={to} to={to} className={() => (section?.to === to ? "active" : "")} aria-current={section?.to === to ? "page" : undefined}>
      {React.createElement(icon, { size: 17, "aria-hidden": true })}
      <span>{label}</span>
    </NavLink>
  ));

  return (
    <>
      {/* Desktop */}
      <aside className="admin-sidebar" aria-label="Admin">
        <Link to="/dashboard" className="admin-back">
          <ArrowLeft size={16} aria-hidden="true" /> Back to dashboard
        </Link>
        <p className="admin-brand">Admin</p>
        <nav className="admin-nav">{links}</nav>
      </aside>

      {/* Phones and the app */}
      <header className="admin-topbar">
        <div className="admin-topbar-row">
          <Link to="/dashboard" className="admin-topbar-back" aria-label="Back to dashboard">
            <ArrowLeft size={20} aria-hidden="true" />
          </Link>
          <div className="admin-topbar-title">
            <span>Admin</span>
            <strong>{section?.label || "Admin"}</strong>
          </div>
        </div>
        <nav className="admin-tabs" aria-label="Admin sections" ref={tabsRef}>
          {links}
        </nav>
      </header>
    </>
  );
}
