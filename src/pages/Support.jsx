// src/pages/Support.jsx
// Support centre: FAQ, step-by-step guides and the contact form. The tab is kept in the URL
// hash (#faq, #guides, #contact) so links can open a tab directly.
import React, { useEffect, useState } from "react";
import { ShieldAlert } from "lucide-react";
import "../styles/Support.css";
import FAQ from "./FAQ";
import Tutorials from "./Tutorials";
import SubmitTicket from "./SubmitTicket";

const TABS = [
  { id: "faq", label: "FAQ" },
  { id: "guides", label: "Guides" },
  { id: "contact", label: "Contact support" },
];
const fromHash = () => {
  const h = typeof window !== "undefined" ? window.location.hash.replace("#", "") : "";
  return TABS.some((t) => t.id === h) ? h : "faq";
};

export default function Support() {
  const [tab, setTab] = useState(fromHash);

  useEffect(() => {
    const onHash = () => setTab(fromHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const open = (id) => {
    setTab(id);
    window.history.replaceState(null, "", `#${id}`);
  };

  return (
    <div className="support-page">
      <h1>Support Center</h1>
      <p className="support-lead">
        Answers about the Academy, Bitcoin payments, practice trading and mentorship, step-by-step guides, and a direct line
        to the team.
      </p>

      <div className="support-safety" role="note">
        <ShieldAlert size={18} aria-hidden="true" />
        <span>
          MetaTrader X is an education platform. We never take deposits, manage money, sell signals or ask you to pay
          outside an invoice on this site.
        </span>
      </div>

      <div className="tabs" role="tablist" aria-label="Support sections">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} className={tab === t.id ? "active" : ""} onClick={() => open(t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      <div className="tab-content" role="tabpanel">
        {tab === "faq" && <FAQ />}
        {tab === "guides" && <Tutorials onContact={() => open("contact")} />}
        {tab === "contact" && <SubmitTicket />}
      </div>
    </div>
  );
}
