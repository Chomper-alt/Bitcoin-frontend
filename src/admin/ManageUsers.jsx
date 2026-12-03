// src/admin/ManageUsers.jsx
// Search members, change roles, suspend or close accounts (and undo either).
import { useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import api from "../utils/axiosInstance";
import AppLoader from "../components/AppLoader";
import { useAuth } from "../contexts/AuthContext";
import "./Admin.css";

const FILTERS = [
  ["all", "All"],
  ["admin", "Admins"],
  ["mentor", "Mentors"],
  ["suspended", "Suspended"],
  ["closed", "Closed"],
];

const errText = (err, fallback) => err?.response?.data?.message || fallback;
const fullName = (u) => `${u.firstName || ""} ${u.lastName || ""}`.trim();

export default function ManageUsers() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [busy, setBusy] = useState("");

  const load = async () => {
    try {
      const res = await api.get("/api/admin/users");
      const list = res?.data?.users || res?.data || [];
      setUsers(Array.isArray(list) ? list : []);
      setError("");
    } catch (err) {
      setError(errText(err, "Couldn't load users. Please try again."));
    }
  };

  useEffect(() => {
    load();
  }, []);

  const act = async (u, key, path, body, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return;
    setBusy(`${u._id}:${key}`);
    setError("");
    try {
      await api.patch(`/api/admin/users/${u._id}/${path}`, body);
      await load();
    } catch (err) {
      setError(errText(err, "That didn't work. Please try again."));
    } finally {
      setBusy("");
    }
  };

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (users || []).filter((u) => {
      if (filter === "admin" && u.role !== "admin") return false;
      if (filter === "mentor" && u.mentorship?.role !== "mentor") return false;
      if (filter === "suspended" && !u.isSuspended) return false;
      if (filter === "closed" && u.isActive !== false) return false;
      if (!q) return true;
      return [u.username, u.email, fullName(u)].some((v) => String(v || "").toLowerCase().includes(q));
    });
  }, [users, query, filter]);

  return (
    <div className="ad-page">
      <header className="ad-head">
        <div>
          <h1>Users</h1>
          <p>{users ? `${users.length.toLocaleString()} accounts` : "Loading accounts..."}</p>
        </div>
      </header>

      <div className="ad-toolbar">
        <label className="ad-search">
          <Search size={16} aria-hidden="true" />
          <input type="search" placeholder="Search name, username or email" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search users" />
        </label>
        <div className="ad-filters" role="tablist" aria-label="Filter users">
          {FILTERS.map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={filter === id} className={filter === id ? "on" : ""} onClick={() => setFilter(id)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {error && <p className="ad-error" role="alert">{error}</p>}
      {!users && !error && <AppLoader label="Loading users..." compact />}
      {users && (shown.length ? (
        <ul className="ad-list">
          {shown.map((u) => {
            const self = String(u._id) === String(me?._id);
            const closed = u.isActive === false;
            const is = (key) => busy === `${u._id}:${key}`;
            return (
              <li key={u._id} className="ad-row">
                <div className="ad-row-top">
                  <div className="ad-row-who">
                    <strong>{fullName(u) || u.username}</strong>
                    <span>@{u.username} · {u.email}</span>
                    {u.createdAt && <span>Joined {new Date(u.createdAt).toLocaleDateString()}</span>}
                  </div>
                  <div className="ad-badges">
                    {u.role === "admin" && <span className="ad-pill info">Admin</span>}
                    {u.mentorship?.role === "mentor" && <span className="ad-pill good">Mentor</span>}
                    {u.isSuspended && <span className="ad-pill warn">Suspended</span>}
                    {closed && <span className="ad-pill bad">Closed</span>}
                    {self && <span className="ad-pill">You</span>}
                  </div>
                </div>
                {!self && (
                  <div className="ad-actions">
                    <select
                      className="ad-select"
                      value={u.role || "user"}
                      aria-label={`Role for ${u.username}`}
                      disabled={Boolean(busy)}
                      onChange={(e) =>
                        act(u, "role", "role", { role: e.target.value }, e.target.value === "admin" ? `Make ${u.username} an admin? Admins can see every account.` : `Remove ${u.username}'s admin access?`)
                      }
                    >
                      <option value="user">Member</option>
                      <option value="admin">Admin</option>
                    </select>
                    <button
                      type="button"
                      className="ad-btn"
                      disabled={Boolean(busy)}
                      onClick={() =>
                        act(u, "suspend", "suspend", { suspended: !u.isSuspended }, u.isSuspended ? null : `Suspend ${u.username}? They're signed out and can't use the site until you lift it.`)
                      }
                    >
                      {is("suspend") ? "Saving..." : u.isSuspended ? "Lift suspension" : "Suspend"}
                    </button>
                    <button
                      type="button"
                      className={`ad-btn ${closed ? "" : "danger"}`}
                      disabled={Boolean(busy)}
                      onClick={() =>
                        act(u, "close", "deactivate", { active: closed }, closed ? `Reopen ${u.username}'s account?` : `Close ${u.username}'s account? They can't sign in until it's reopened.`)
                      }
                    >
                      {is("close") ? "Saving..." : closed ? "Reopen account" : "Close account"}
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="ad-empty">No users match.</p>
      ))}
    </div>
  );
}
