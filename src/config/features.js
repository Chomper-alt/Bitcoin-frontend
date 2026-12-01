// src/config/features.js
// Feature switches. Flip a value to true and rebuild to turn the feature back on.

// Copy trading: the trade menu card, /dashboard/trade/copy, /dashboard/request-signal,
// and the admin Signals / Signal Requests pages. The page code is kept, only hidden.
export const COPY_TRADING_ENABLED = false;

// Deposits: the wallet's Deposit button and /wallet/deposit (which shows the crypto
// deposit addresses). While false, that page is left out of the built app entirely.
export const DEPOSITS_ENABLED = false;

// Withdrawals: the wallet's Withdraw button and /wallet/withdraw.
export const WITHDRAWALS_ENABLED = false;
