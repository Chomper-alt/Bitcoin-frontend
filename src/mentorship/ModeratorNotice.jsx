// src/mentorship/ModeratorNotice.jsx
// The owners' notice about what "one-to-one" means: one mentor teaches one student, and every
// live class also has a MetaTrader X moderator present.
import React from "react";
import { ShieldCheck } from "lucide-react";

export default function ModeratorNotice({ compact = false }) {
  return (
    <aside className={`mt-modnote ${compact ? "compact" : ""}`} aria-label="About one-to-one teaching">
      <span className="mt-modnote-icon" aria-hidden="true"><ShieldCheck size={compact ? 18 : 22} /></span>
      <div>
        <strong>About "one-to-one" teaching</strong>
        <p>
          "One-to-one" describes the teaching relationship: one mentor teaches one student. Live classes always have three
          people: your mentor, you, and a MetaTrader X moderator. The moderator is there to protect you and to make sure
          every class keeps to the site's teach-only policy.
        </p>
        {!compact && (
          <p>
            MetaTrader X will take disciplinary action against any mentor or student who breaks a rule in the agreement they
            signed.
          </p>
        )}
      </div>
    </aside>
  );
}
