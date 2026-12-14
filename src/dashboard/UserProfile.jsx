import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Settings } from "lucide-react";
import "./UserProfile.css";
import { useUser } from "../contexts/UserContext";
import { getUserAvatarUrl } from "../utils/normalizeImageUrl";
import AppLoader from "../components/AppLoader";
import VipBadge from "../vip/VipBadge";
import { CollectionShowcase } from "../shop/Collection";

const UserProfile = () => {
  const { user, loading } = useUser();
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    setAvatarFailed(false);
  }, [user?.profileImage, user?.imageUrl, user?.profilePicture, user?.avatar]);

  const profileImage = useMemo(() => {
    if (avatarFailed) return "/images/default-avatar.png";

    // UserContext is source of truth, but keep a localStorage fallback so a
    // freshly uploaded avatar survives route changes before the next /me refresh.
    let storedUser = null;
    try {
      storedUser = JSON.parse(localStorage.getItem("userInfo") || "null");
    } catch {
      storedUser = null;
    }

    return getUserAvatarUrl(user) || getUserAvatarUrl(storedUser) || "/images/default-avatar.png";
  }, [user, avatarFailed]);

  if (loading) return <AppLoader label="Loading profile..." compact />;
  if (!user) return <div className="user-profile">No user data found.</div>;

  const fullName = [user.firstName, user.lastName].filter(Boolean).join(" ") || user.username;
  const memberSince = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString([], { year: "numeric", month: "long" })
    : null;

  const details = [
    { label: "First name", value: user.firstName },
    { label: "Last name", value: user.lastName },
    { label: "Username", value: user.username },
    { label: "Email", value: user.email },
    { label: "Phone number", value: user.phone },
    {
      label: "Country",
      value: user.country ? `${user.country.name || ""}${user.country.code ? ` (${user.country.code})` : ""}` : "",
    },
  ];

  return (
    <div className="user-profile">
      <section className="profile-header-card">
        <img
          src={profileImage}
          alt="Profile"
          className="profile-avatar"
          onError={(e) => {
            if (e.currentTarget.src.includes("default-avatar")) return;
            setAvatarFailed(true);
            e.currentTarget.src = "/images/default-avatar.png";
          }}
        />
        <div className="profile-identity">
          <h2>{fullName}</h2>
          <p>{user.email}</p>
          <div className="profile-badges">
            <Link to="/dashboard/vip" className="profile-vip-link" aria-label="VIP level"><VipBadge level={user.vipLevelNumber ?? 0} showLevel /></Link>
            {user.isAdmin && <span className="profile-badge admin">Admin</span>}
            {memberSince && <span className="profile-since">Member since {memberSince}</span>}
          </div>
        </div>
        <Link to="/dashboard/settings" className="mx-btn mx-btn-secondary profile-edit">
          <Settings size={16} aria-hidden="true" />
          Account settings
        </Link>
      </section>

      <section className="profile-details-card" aria-labelledby="profile-details-title">
        <h3 id="profile-details-title">Personal details</h3>
        <dl className="profile-details">
          {details.map((item) => (
            <div key={item.label} className="profile-detail">
              <dt>{item.label}</dt>
              <dd>{item.value || "—"}</dd>
            </div>
          ))}
        </dl>
      </section>

      <CollectionShowcase />
    </div>
  );
};

export default UserProfile;
