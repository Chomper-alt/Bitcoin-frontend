// src/learn/PlanPrice.jsx
// A plan's price with the member's referral discount, and the note above plan pickers.
// Used by Academy plans and student mentorship.
import React from "react";
import { Link } from "react-router-dom";
import { Gift } from "lucide-react";
import { REFERRAL_RULE, usd } from "./price";

export function PlanPrice({ plan, className = "" }) {
  const off = plan.discountPct > 0 && plan.finalUsd < plan.priceUsd;
  return (
    <span className={`plan-price ${className}`}>
      {off && (
        <s className="plan-price-was">
          <span className="sr-only">Normal price </span>
          {usd(plan.priceUsd)}
        </s>
      )}
      <span>{usd(off ? plan.finalUsd : plan.priceUsd)}</span>
    </span>
  );
}

export function ReferralNote({ pct }) {
  return (
    <p className={`plan-referral ${pct > 0 ? "on" : ""}`}>
      <Gift size={16} aria-hidden="true" />
      <span>
        {pct > 0 ? (
          <>Your referral discount of <strong>{pct}%</strong> is included in the prices below.{" "}</>
        ) : (
          <>Invite friends and get {REFERRAL_RULE}.{" "}</>
        )}
        <Link to="/dashboard/referrals">{pct > 0 ? "Invite more friends" : "Get your link"}</Link>
      </span>
    </p>
  );
}
