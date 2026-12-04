// src/pages/SubmitTicket.jsx
// Support > Contact support: sends a ticket to the API (Admin > Tickets). Signed-in members get
// their name and email filled in. The topic is added to the start of the message for the owners.
import React, { useState } from "react";
import api from "../utils/axiosInstance";
import { useUser } from "../contexts/UserContext";
import { SUPPORT_EMAIL } from "../legal/legalDocs";

const TOPICS = [
  "Academy or books",
  "Bitcoin payment or invoice",
  "Practice trading",
  "Mentorship",
  "Report a mentor or a scam",
  "Account or sign-in",
  "Something else",
];

export default function SubmitTicket() {
  const { user } = useUser();
  const fullName = [user?.firstName, user?.lastName].filter(Boolean).join(" ") || user?.username || "";
  const [form, setForm] = useState({ name: fullName, email: user?.email || "", topic: TOPICS[0], issue: "" });
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null); // { ok, text }

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setResult(null);
    try {
      await api.post("/api/tickets", { name: form.name, email: form.email, issue: `[${form.topic}] ${form.issue.trim()}` });
      setResult({ ok: true, text: "Thanks, your ticket was sent. We'll reply by email to the address you gave." });
      setForm((f) => ({ ...f, issue: "" }));
    } catch (err) {
      setResult({ ok: false, text: err?.response?.data?.message || "Your ticket couldn't be sent. Please check your connection and try again." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="ticket-form-container">
      <p className="support-muted">
        Tell us what happened and we'll reply by email. For a payment, include the invoice and your Bitcoin transaction ID. You can also email{" "}
        <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
      </p>
      <form className="ticket-form" onSubmit={submit}>
        <label>
          Your name
          <input type="text" value={form.name} onChange={set("name")} maxLength={100} autoComplete="name" required />
        </label>
        <label>
          Email for our reply
          <input type="email" value={form.email} onChange={set("email")} maxLength={200} autoComplete="email" required />
        </label>
        <label>
          Topic
          <select value={form.topic} onChange={set("topic")}>
            {TOPICS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        <label>
          Your message
          <textarea value={form.issue} onChange={set("issue")} rows={6} maxLength={3900} placeholder="What were you doing, and what went wrong?" required />
        </label>
        <p className="support-muted">Never send your password, private key or seed words. We will never ask for them.</p>
        {result && (
          <p className={result.ok ? "ticket-ok" : "ticket-error"} role={result.ok ? "status" : "alert"}>{result.text}</p>
        )}
        <button type="submit" className="support-btn" disabled={busy || form.issue.trim().length < 10}>
          {busy ? "Sending..." : "Send ticket"}
        </button>
      </form>
    </div>
  );
}
