// src/learn/price.js
// Dollar amounts for plan prices. Whole dollars show no cents; a discounted price that
// isn't whole (e.g. $727.50) shows its cents.
export const usd = (n) => {
  const v = Number(n);
  const whole = Number.isInteger(v);
  return v.toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: whole ? 0 : 2 });
};

export const REFERRAL_RULE = "1% off your plans for each one who reads the whole of Track 1 (free) or starts a plan, up to 20%";
