import React from "react";
import { Outlet } from "react-router-dom";
import AdminSidebar from "../admin/components/AdminSidebar";
import "../styles/Admin.css";
import "../admin/Admin.css";

export default function Admin() {
  return (
    <div className="admin-layout">
      <AdminSidebar />
      <main className="admin-content">
        <Outlet />
      </main>
    </div>
  );
}
