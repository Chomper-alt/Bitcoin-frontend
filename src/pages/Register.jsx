// src/pages/Register.jsx
import React, { useState, useEffect } from "react";
import api from "../utils/axiosInstance.js";
import { useUser } from "../contexts/UserContext";
import { useNavigate, useLocation } from "react-router-dom";
import { Briefcase, Eye, EyeOff, Home, User } from "lucide-react";
import CountrySelect from "../components/CountrySelect";
import { afterAuthPath, pendingInvite } from "../utils/afterLogin";
import "../styles/Register.css";

// The three kinds of account. Members joining someone's family register a personal account.
const ACCOUNT_TYPES = [
  {
    id: "personal",
    icon: User,
    title: "Personal",
    text: "Learn on your own: the Academy, practice trading and, when you're ready, a mentor.",
  },
  {
    id: "family",
    icon: Home,
    title: "Family",
    text: "Host a family of 3 to 5 people who learn together with one mentor. You invite them and pay a monthly family plan.",
  },
  {
    id: "business",
    icon: Briefcase,
    title: "Business (mentors)",
    text: "Apply to teach as a mentor. You'll need a read-only API key from your exchange so we can check your trading record. No fee.",
  },
];

const Register = () => {
  const { setUser } = useUser();
  const navigate = useNavigate();
  const location = useLocation();

  const [username, setUsername] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [country, setCountry] = useState(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [referredBy, setReferredBy] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const invite = pendingInvite();
  const [accountType, setAccountType] = useState(() => {
    const t = new URLSearchParams(location.search).get("type");
    if (invite) return "personal";
    return ACCOUNT_TYPES.some((a) => a.id === t) ? t : "";
  });

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const refCode = params.get("ref");
    if (refCode) {
      setReferredBy(refCode);
    }
  }, [location]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    setError("");
    setLoading(true);

    try {
      if (password !== confirmPassword) {
        setError("Passwords do not match");
        return;
      }

      if (!acceptedTerms) {
        setError("You must accept the Terms & Conditions");
        return;
      }

      const formData = {
        username: username.trim(),
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone.trim(),
        country,
        email: email.trim().toLowerCase(),
        password,
        referredBy: referredBy?.trim() ? referredBy.trim() : null,
        accountType: accountType || "personal",
      };

      const res = await api.post("/api/auth/register", formData);
      const token = res?.data?.token;
      const registeredUser = res?.data?.user;

      if (!token || !registeredUser) {
        setError("Registration succeeded, but the server did not return a login session.");
        return;
      }

      localStorage.setItem("token", token);

      let fullUser = registeredUser;
      try {
        const meRes = await api.get("/api/auth/me", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (meRes?.data) fullUser = meRes.data;
      } catch (meErr) {
        console.warn("Could not fetch /api/auth/me after registration:", meErr);
      }

      setUser({ ...fullUser, token });
      navigate(afterAuthPath(fullUser));
    } catch (err) {
      console.error("❌ Register Error:", err);
      setError(err?.response?.data?.message || err?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  if (!accountType) {
    return (
      <div className="register-container">
        <div className="register-form register-types">
          <h2>Create Account</h2>
          <p className="register-lead">What kind of account do you need?</p>
          {ACCOUNT_TYPES.map((t) => {
            const Icon = t.icon;
            return (
              <button key={t.id} type="button" className="register-type" onClick={() => setAccountType(t.id)}>
                <Icon size={22} aria-hidden="true" />
                <span>
                  <strong>{t.title}</strong>
                  <small>{t.text}</small>
                </span>
              </button>
            );
          })}
          <p className="register-note">Joining someone's family? Choose Personal, or open the invite link they sent you.</p>
          <p className="cta-text">
            Already have an account?{" "}
            <a href="/login" className="cta-link">
              Login
            </a>
          </p>
        </div>
      </div>
    );
  }

  const chosen = ACCOUNT_TYPES.find((a) => a.id === accountType);
  return (
    <div className="register-container">
      <form className="register-form" onSubmit={handleSubmit} autoComplete="on">
        <h2>Create Account</h2>
        <p className="register-chosen">
          {chosen.title} account
          {!invite && (
            <button type="button" className="register-change" onClick={() => setAccountType("")} disabled={loading}>
              Change
            </button>
          )}
        </p>
        {invite && <p className="register-note">After you register you'll see the family invite and can accept or decline it.</p>}
        {accountType === "business" && <p className="register-note">After registering you'll fill in the mentor application and connect a read-only exchange key.</p>}
        {accountType === "family" && <p className="register-note">After registering you'll choose a family plan and invite the people you learn with.</p>}

        {error && <p className="error">{error}</p>}

        <input
          type="text"
          placeholder="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoComplete="username"
          required
          disabled={loading}
        />

        <input
          type="text"
          placeholder="First Name"
          value={firstName}
          onChange={(e) => setFirstName(e.target.value)}
          autoComplete="given-name"
          required
          disabled={loading}
        />

        <input
          type="text"
          placeholder="Last Name"
          value={lastName}
          onChange={(e) => setLastName(e.target.value)}
          autoComplete="family-name"
          required
          disabled={loading}
        />

        <input
          type="tel"
          placeholder="Phone"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          autoComplete="tel"
          required
          disabled={loading}
        />

        <CountrySelect value={country} onChange={setCountry} disabled={loading} />

        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          required
          disabled={loading}
        />

        <div className="password-wrapper">
          <input
            type={showPassword ? "text" : "password"}
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            required
            disabled={loading}
          />
          <button
            type="button"
            className="toggle-btn password-eye"
            onClick={() => setShowPassword((prev) => !prev)}
            disabled={loading}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
            title={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
          </button>
        </div>

        <div className="password-wrapper">
          <input
            type={showConfirmPassword ? "text" : "password"}
            placeholder="Confirm Password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            autoComplete="new-password"
            required
            disabled={loading}
          />
          <button
            type="button"
            className="toggle-btn password-eye"
            onClick={() => setShowConfirmPassword((prev) => !prev)}
            disabled={loading}
            aria-label={showConfirmPassword ? "Hide password" : "Show password"}
            aria-pressed={showConfirmPassword}
            title={showConfirmPassword ? "Hide password" : "Show password"}
          >
            {showConfirmPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
          </button>
        </div>

        <input
          type="text"
          placeholder="Referral Code (optional)"
          value={referredBy}
          onChange={(e) => setReferredBy(e.target.value)}
          autoComplete="off"
          readOnly={!!new URLSearchParams(location.search).get("ref")}
          disabled={loading}
        />

        <label className="terms-checkbox">
          <input
            type="checkbox"
            checked={acceptedTerms}
            onChange={(e) => setAcceptedTerms(e.target.checked)}
            disabled={loading}
          />{" "}
          I agree to the{" "}
          <a href="/terms" target="_blank" rel="noopener noreferrer">
            Terms & Conditions
          </a>{" "}
          and{" "}
          <a href="/privacy" target="_blank" rel="noopener noreferrer">
            Privacy Policy
          </a>
        </label>

        <button type="submit" disabled={loading}>
          {loading ? "Creating account..." : "Register"}
        </button>

        <p className="cta-text">
          Already have an account?{" "}
          <a href="/login" className="cta-link">
            Login
          </a>
        </p>
      </form>
    </div>
  );
};

export default Register;