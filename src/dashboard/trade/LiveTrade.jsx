// src/dashboard/trade/LiveTrade.jsx
// The trading terminal. mode="live" trades the wallet balance; mode="practice" trades a free
// practice balance at the same real prices (server-side, never connected to the wallet).
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { History, LogOut, RotateCcw, TrendingDown, TrendingUp, X } from "lucide-react";
import api from "../../utils/axiosInstance";
import { useTheme } from "../../contexts/ThemeContext";
import { useAuth } from "../../contexts/AuthContext";
import "./TradingTerminal.css";

const safeNumber = (value, fallback = 0) => {
  const next = Number(value);
  return Number.isFinite(next) ? next : fallback;
};

const formatMoney = (value) =>
  safeNumber(value).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const DURATIONS = [
  { value: 60, label: "1m" },
  { value: 300, label: "5m" },
  { value: 900, label: "15m" },
];

const PAIRS = [
  { value: "BINANCE:BTCUSDT", label: "BTC/USDT" },
  { value: "BINANCE:ETHUSDT", label: "ETH/USDT" },
  { value: "BINANCE:BNBUSDT", label: "BNB/USDT" },
  { value: "BINANCE:SOLUSDT", label: "SOL/USDT" },
];

const ENDPOINTS = {
  live: {
    balance: "/api/wallet/balance",
    trades: "/api/livetrading/mytrades",
    start: "/api/livetrading/start",
    close: (id) => `/api/livetrading/close/${id}`,
  },
  practice: {
    balance: "/api/practice/account",
    trades: "/api/practice/trades",
    start: "/api/practice/trades",
    close: (id) => `/api/practice/trades/${id}/close`,
  },
};

const sizeLabel = (n) => (n >= 1000 ? `$${n / 1000}k` : `$${n}`);

const pairLabel = (pair = "BINANCE:BTCUSDT") => pair.replace("BINANCE:", "").replace("USDT", "/USDT");

const pairMeta = {
  "BINANCE:BTCUSDT": { symbol: "BTCUSDT", cgId: "bitcoin", coinbase: "BTC-USD", fallback: 64000 },
  "BINANCE:ETHUSDT": { symbol: "ETHUSDT", cgId: "ethereum", coinbase: "ETH-USD", fallback: 3500 },
  "BINANCE:BNBUSDT": { symbol: "BNBUSDT", cgId: "binancecoin", coinbase: null, fallback: 650 },
  "BINANCE:SOLUSDT": { symbol: "SOLUSDT", cgId: "solana", coinbase: "SOL-USD", fallback: 150 },
};

const getPairMeta = (pair = "BINANCE:BTCUSDT") => pairMeta[pair] || pairMeta["BINANCE:BTCUSDT"];

const fetchJsonWithTimeout = async (url, timeoutMs = 2400) => {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { cache: "no-store", signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    window.clearTimeout(timeout);
  }
};

export default function LiveTrade({ mode = "live" }) {
  const practice = mode === "practice";
  const urls = ENDPOINTS[practice ? "practice" : "live"];
  const { theme } = useTheme();
  const navigate = useNavigate();
  const { fetchCurrentUser } = useAuth();

  const [selectedPair, setSelectedPair] = useState("BINANCE:BTCUSDT");
  const [timeframe] = useState("60");

  const [walletBalance, setWalletBalance] = useState(0);
  const walletBalanceRef = useRef(0);

  const [activeTrade, setActiveTrade] = useState(null);
  const activeTradeRef = useRef(null);

  const [history, setHistory] = useState([]);
  const [tradeAmount, setTradeAmount] = useState(0);
  const [tradeDuration, setTradeDuration] = useState(60);
  const [timeLeft, setTimeLeft] = useState(null);
  const initialMarket = getPairMeta("BINANCE:BTCUSDT").fallback;
  const [marketPrice, setMarketPrice] = useState(initialMarket);
  const marketPriceRef = useRef(initialMarket);
  const [marketStats, setMarketStats] = useState({
    price: initialMarket,
    change: 0,
    changePercent: 0,
    high: 0,
    low: 0,
  });
  const [showHistory, setShowHistory] = useState(false);
  const isClosingRef = useRef(false);
  const [account, setAccount] = useState(null); // practice only: { size, sizes, resets }
  const [resetting, setResetting] = useState(false);

  const applyWalletBalance = useCallback((value) => {
    const next = safeNumber(value, walletBalanceRef.current);
    walletBalanceRef.current = next;
    setWalletBalance(next);
  }, []);

  const applyActiveTrade = useCallback((trade) => {
    activeTradeRef.current = trade || null;
    setActiveTrade(trade || null);
  }, []);

  const fetchBalance = useCallback(async () => {
    try {
      const res = await api.get(urls.balance);
      applyWalletBalance(res.data?.balance);
      if (practice) setAccount(res.data);
      return safeNumber(res.data?.balance, walletBalanceRef.current);
    } catch (err) {
      console.error("❌ Failed to fetch balance:", err.response?.data || err.message);
      return walletBalanceRef.current;
    }
  }, [applyWalletBalance, practice, urls.balance]);

  const fetchTrades = useCallback(async () => {
    try {
      const res = await api.get(urls.trades);
      const trades = Array.isArray(res.data) ? res.data : [];
      setHistory(trades);

      const open = trades.find((t) => t.status === "open");
      if (open) {
        applyActiveTrade(open);
        const createdAt = new Date(open.createdAt).getTime();
        const expiry = createdAt + safeNumber(open.duration) * 1000;
        const remaining = Math.max(0, Math.floor((expiry - Date.now()) / 1000));
        setTimeLeft(remaining);
      } else {
        applyActiveTrade(null);
        setTimeLeft(null);
      }
    } catch (err) {
      console.error("❌ Failed to fetch trades:", err.response?.data || err.message);
    }
  }, [applyActiveTrade, urls.trades]);

  useEffect(() => {
    fetchBalance();
    fetchTrades();
  }, [fetchBalance, fetchTrades]);

  const applyMarketPrice = useCallback((value) => {
    const fallback = marketPriceRef.current || getPairMeta(selectedPair).fallback;
    const next = safeNumber(value, fallback);
    if (next > 0) {
      marketPriceRef.current = next;
      setMarketPrice(next);
      return next;
    }
    return fallback;
  }, [selectedPair]);

  const getSafeTradePrice = useCallback((pair = selectedPair) => {
    const last = safeNumber(marketPriceRef.current, 0);
    if (last > 0) return last;

    const fallback = getPairMeta(pair).fallback;
    marketPriceRef.current = fallback;
    setMarketPrice(fallback);
    return fallback;
  }, [selectedPair]);

  const fetchRealMarketPrice = useCallback(async (pair = selectedPair) => {
    const meta = getPairMeta(pair);
    const currentFallback = marketPriceRef.current || meta.fallback;

    // Primary: CoinGecko is generally browser/WebView friendly.
    try {
      const data = await fetchJsonWithTimeout(
        `https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(meta.cgId)}&vs_currencies=usd&include_24hr_change=true`,
        2200
      );
      const row = data?.[meta.cgId];
      const price = safeNumber(row?.usd, currentFallback);
      if (price > 0) {
        const prev = marketPriceRef.current || price;
        applyMarketPrice(price);
        const change = price - prev;
        setMarketStats({
          price,
          change,
          changePercent: prev > 0 ? (change / prev) * 100 : safeNumber(row?.usd_24h_change),
          high: 0,
          low: 0,
        });
        return price;
      }
    } catch (err) {
      console.warn("⚠ CoinGecko price fetch failed:", err.message);
    }

    // Secondary: Coinbase spot price for supported pairs.
    if (meta.coinbase) {
      try {
        const data = await fetchJsonWithTimeout(`https://api.coinbase.com/v2/prices/${meta.coinbase}/spot`, 1800);
        const price = safeNumber(data?.data?.amount, currentFallback);
        if (price > 0) {
          const prev = marketPriceRef.current || price;
          applyMarketPrice(price);
          const change = price - prev;
          setMarketStats({
            price,
            change,
            changePercent: prev > 0 ? (change / prev) * 100 : 0,
            high: 0,
            low: 0,
          });
          return price;
        }
      } catch (err) {
        console.warn("⚠ Coinbase price fetch failed:", err.message);
      }
    }

    // Final fallback: keep the last valid price. Never return 0/NaN to trading logic.
    const fallback = currentFallback || meta.fallback;
    applyMarketPrice(fallback);
    return fallback;
  }, [applyMarketPrice, selectedPair]);

  useEffect(() => {
    let isMounted = true;

    const refresh = async () => {
      const price = await fetchRealMarketPrice(selectedPair);
      if (!isMounted || !price) return;
    };

    refresh();
    const ticker = window.setInterval(refresh, 10000);

    return () => {
      isMounted = false;
      window.clearInterval(ticker);
    };
  }, [fetchRealMarketPrice, selectedPair]);

  const settleTrade = useCallback(
    async (tradeToClose, options = {}) => {
      const trade = tradeToClose || activeTradeRef.current;
      if (!trade || isClosingRef.current) return;

      isClosingRef.current = true;
      try {
        const closePrice = safeNumber(options.closePrice, getSafeTradePrice(trade.pair ? `BINANCE:${trade.pair}` : selectedPair));
        const res = await api.put(urls.close(trade._id), { closePrice });
        const closedTrade = res.data?.trade || res.data;

        const nextBalance = res.data?.balance ?? res.data?.walletBalance;
        if (nextBalance !== undefined && nextBalance !== null) {
          applyWalletBalance(nextBalance);
        } else {
          await fetchBalance();
        }

        applyActiveTrade(null);
        setTimeLeft(null);
        if (!practice) await fetchCurrentUser?.();

        if (closedTrade?._id) {
          setHistory((prev) => {
            const exists = prev.some((item) => item._id === closedTrade._id);
            if (exists) {
              return prev.map((item) => (item._id === closedTrade._id ? closedTrade : item));
            }
            return [closedTrade, ...prev];
          });
        } else {
          await fetchTrades();
        }
      } catch (err) {
        console.error(options.auto ? "❌ Auto close error:" : "❌ Error closing trade:", err.response?.data || err.message);
        if (!options.auto) alert(err.response?.data?.message || "Failed to close trade");
      } finally {
        isClosingRef.current = false;
      }
    },
    [applyActiveTrade, applyWalletBalance, fetchBalance, fetchCurrentUser, fetchTrades, getSafeTradePrice, practice, selectedPair, urls]
  );

  useEffect(() => {
    if (!activeTrade || timeLeft === null) return undefined;

    if (timeLeft <= 0) {
      settleTrade(activeTrade, { auto: true });
      return undefined;
    }

    const timer = window.setTimeout(() => {
      setTimeLeft((prev) => Math.max(0, safeNumber(prev) - 1));
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [activeTrade, timeLeft, settleTrade]);

  const placeTrade = async (direction) => {
    try {
      const amount = safeNumber(tradeAmount);
      if (!amount || amount <= 0) return alert("Enter valid amount");
      if (activeTradeRef.current) return alert("Close your active trade first");

      const openPrice = getSafeTradePrice(selectedPair);
      fetchRealMarketPrice(selectedPair).catch(() => null);
      const payload = {
        capital: amount,
        pair: selectedPair.replace("BINANCE:", ""),
        direction,
        duration: safeNumber(tradeDuration, 60),
        openPrice,
      };

      const res = await api.post(urls.start, payload);
      const trade = res.data?.trade || res.data;

      if (!trade?._id) throw new Error("Trade start response did not include a valid trade");

      applyActiveTrade(trade);
      const nextBalance = res.data?.balance ?? res.data?.walletBalance;
      if (nextBalance !== undefined && nextBalance !== null) {
        applyWalletBalance(nextBalance);
      } else {
        await fetchBalance();
      }
      setHistory((prev) => [trade, ...prev.filter((item) => item._id !== trade._id)]);
      setTimeLeft(safeNumber(trade.duration, safeNumber(tradeDuration, 60)));
    } catch (err) {
      console.error("❌ Error placing trade:", err.response?.data || err.message);
      alert(err.response?.data?.message || "Failed to start trade");
    }
  };

  const resetPractice = async (size) => {
    if (activeTradeRef.current) return alert("Close your open practice trade first");
    if (!window.confirm(`Start again with a ${sizeLabel(size)} practice balance? Your trade history stays.`)) return;
    setResetting(true);
    try {
      const res = await api.post("/api/practice/account/reset", { size });
      applyWalletBalance(res.data?.balance);
      setAccount(res.data);
    } catch (err) {
      alert(err.response?.data?.message || "Couldn't reset the practice balance");
    } finally {
      setResetting(false);
    }
  };

  const closeTrade = async () => settleTrade(activeTradeRef.current, { closePrice: getSafeTradePrice(activeTradeRef.current?.pair ? `BINANCE:${activeTradeRef.current.pair}` : selectedPair) });

  const buildTVSrc = () =>
    `https://s.tradingview.com/widgetembed/?symbol=${selectedPair}&interval=${timeframe}&theme=${theme}&style=1&toolbarbg=${theme === "light" ? "ffffff" : "111823"}`;

  const closedTrades = useMemo(() => history.filter((item) => item.status === "closed"), [history]);
  const totalPnl = useMemo(
    () => closedTrades.reduce((sum, item) => sum + safeNumber(item.profitLoss), 0),
    [closedTrades]
  );
  const activeExposure = safeNumber(activeTrade?.capital);
  const selectedLabel = pairLabel(selectedPair);
  const changeDirection = safeNumber(marketStats.change) >= 0 ? "up" : "down";

  // Estimate only: the server settles the trade at its own market price when it closes.
  const activeEntry = safeNumber(activeTrade?.openPrice);
  const activeIsSell = String(activeTrade?.direction || "").toLowerCase() === "sell";
  const estimatedPnl =
    activeTrade && activeEntry > 0
      ? ((activeIsSell ? activeEntry - marketPrice : marketPrice - activeEntry) / activeEntry) * safeNumber(activeTrade.capital)
      : 0;
  const totalDuration = safeNumber(activeTrade?.duration, 60) || 60;
  const timePercent = activeTrade ? Math.max(0, Math.min(100, (safeNumber(timeLeft) / totalDuration) * 100)) : 0;
  const formatClock = (seconds) => {
    const secs = Math.max(0, Math.floor(safeNumber(seconds)));
    return `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
  };
  const signedMoney = (value) => `${safeNumber(value) >= 0 ? "+" : "-"}$${formatMoney(Math.abs(safeNumber(value)))}`;
  const tradeLocked = !!activeTrade;

  return (
    <div className={`tt live-trade${practice ? " practice-trade" : ""}`}>
      <header className="tt-bar">
        <div className="tt-market">
          {practice && <span className="tt-mode-badge">Practice</span>}
          <select
            id="live-pair"
            className="tt-market-select"
            aria-label="Market"
            value={selectedPair}
            onChange={(e) => setSelectedPair(e.target.value)}
            disabled={tradeLocked}
          >
            {PAIRS.map((p) => (
              <option key={p.value} value={p.value}>{p.label}</option>
            ))}
          </select>
          <div className="tt-price">
            <strong>${formatMoney(marketPrice)}</strong>
            <span className={changeDirection === "up" ? "tt-up" : "tt-down"}>
              {changeDirection === "up" ? <TrendingUp size={13} aria-hidden="true" /> : <TrendingDown size={13} aria-hidden="true" />}
              {safeNumber(marketStats.changePercent) >= 0 ? "+" : ""}
              {safeNumber(marketStats.changePercent).toFixed(2)}%
            </span>
          </div>
        </div>

        <div className="tt-stats">
          <div className="tt-stat">
            <small>{practice ? "Practice balance" : "Available balance"}</small>
            <b>${formatMoney(walletBalance)}</b>
          </div>
          <div className="tt-stat">
            <small>In open trade</small>
            <b>${formatMoney(activeExposure)}</b>
          </div>
          <div className="tt-stat">
            <small>Closed P/L</small>
            <b className={totalPnl >= 0 ? "tt-up" : "tt-down"}>{signedMoney(totalPnl)}</b>
          </div>
        </div>

        <div className="tt-actions">
          {practice && account?.sizes && (
            <label className="tt-size">
              <RotateCcw size={14} aria-hidden="true" />
              <select
                aria-label="Start again with a practice balance of"
                value=""
                onChange={(e) => e.target.value && resetPractice(Number(e.target.value))}
                disabled={tradeLocked || resetting}
              >
                <option value="">Reset balance</option>
                {account.sizes.map((n) => (
                  <option key={n} value={n}>{sizeLabel(n)}</option>
                ))}
              </select>
            </label>
          )}
          <button className="tt-icon-btn" type="button" onClick={() => setShowHistory(true)} aria-label={practice ? "Open practice trade history" : "Open live trade history"}>
            <History size={16} aria-hidden="true" />
            <span>History</span>
          </button>
          <button className="tt-icon-btn" type="button" onClick={() => navigate("/dashboard/trade")} aria-label={practice ? "Exit practice trading" : "Exit live trading"}>
            <LogOut size={16} aria-hidden="true" />
            <span>Exit</span>
          </button>
        </div>
      </header>

      <div className="tt-body">
        <section className="tt-chart" aria-label="Live TradingView chart">
          <div className="tt-chart-head">
            <span><b>{selectedLabel}</b> · TradingView</span>
            <span>Live market</span>
          </div>
          <iframe title="TradingView chart" src={buildTVSrc()} className="tt-chart-frame" frameBorder="0" scrolling="no" />
        </section>

        <aside className="tt-side">
          <section className="tt-panel" aria-label="Order ticket">
            <div className="tt-panel-head">
              <h3>New trade</h3>
              <small>{tradeLocked ? "One trade at a time" : selectedLabel}</small>
            </div>

            <label className="tt-field">
              <span>Amount (USD)</span>
              <input
                className="tt-input"
                type="number"
                min="0"
                inputMode="decimal"
                value={tradeAmount || ""}
                onChange={(e) => setTradeAmount(e.target.value)}
                placeholder="0.00"
                disabled={tradeLocked}
              />
            </label>

            <div className="tt-chips tt-field" aria-label="Quick amounts">
              {[100, 500, 1000, 5000].map((amount) => (
                <button
                  type="button"
                  key={amount}
                  className={`tt-chip ${safeNumber(tradeAmount) === amount ? "active" : ""}`}
                  onClick={() => setTradeAmount(amount)}
                  disabled={tradeLocked}
                >
                  {amount >= 1000 ? `${amount / 1000}k` : amount}
                </button>
              ))}
              <button
                type="button"
                className="tt-chip"
                onClick={() => setTradeAmount(Math.max(0, Math.floor(walletBalance)))}
                disabled={tradeLocked}
              >
                Max
              </button>
            </div>

            <div className="tt-field">
              <span>Duration</span>
              <div className="tt-segment" role="radiogroup" aria-label="Duration">
                {DURATIONS.map((d) => (
                  <button
                    type="button"
                    key={d.value}
                    role="radio"
                    aria-checked={tradeDuration === d.value}
                    className={tradeDuration === d.value ? "active" : ""}
                    onClick={() => setTradeDuration(d.value)}
                    disabled={tradeLocked}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="tt-trade-buttons">
              <button type="button" className="tt-buy" onClick={() => placeTrade("buy")} disabled={tradeLocked}>
                Buy
                <small>Price goes up</small>
              </button>
              <button type="button" className="tt-sell" onClick={() => placeTrade("sell")} disabled={tradeLocked}>
                Sell
                <small>Price goes down</small>
              </button>
            </div>

            {practice ? (
              <p className="tt-note">
                Practice trades use real market prices with a free practice balance. It isn't money: it can't be
                deposited to, withdrawn or bought. Closed practice trades count towards mentorship requirements.
              </p>
            ) : (
              <p className="tt-note">
                Trades open and close at the live market price on our servers. Profit or loss moves with the price,
                and you can lose the amount you trade.
              </p>
            )}
          </section>

          <section className="tt-panel" aria-label="Open position">
            <div className="tt-panel-head">
              <h3>Open position</h3>
              {activeTrade && (
                <span className={`tt-side-badge ${activeIsSell ? "sell" : "buy"}`}>
                  {activeIsSell ? "SELL" : "BUY"} {pairLabel(`BINANCE:${activeTrade.pair}`)}
                </span>
              )}
            </div>
            {activeTrade ? (
              <>
                <dl className="tt-kv">
                  <div><dt>Amount</dt><dd>${formatMoney(activeTrade.capital)}</dd></div>
                  <div><dt>Entry</dt><dd>${formatMoney(activeTrade.openPrice)}</dd></div>
                  <div><dt>Current</dt><dd>${formatMoney(marketPrice)}</dd></div>
                  <div>
                    <dt>Est. P/L</dt>
                    <dd className={estimatedPnl >= 0 ? "tt-up" : "tt-down"}>{signedMoney(estimatedPnl)}</dd>
                  </div>
                </dl>
                <div className="tt-timer">
                  <div className="tt-timer-labels">
                    <span>Closes in</span>
                    <b>{formatClock(timeLeft)}</b>
                  </div>
                  <div className="tt-timer-bar"><span style={{ width: `${timePercent}%` }} /></div>
                </div>
                <button type="button" className="tt-close-btn" onClick={closeTrade} disabled={isClosingRef.current}>
                  Close now
                </button>
              </>
            ) : (
              <p className="tt-empty">No open position. Choose an amount and duration, then buy or sell.</p>
            )}
          </section>
        </aside>
      </div>

      {showHistory && (
        <div className="tt-modal" role="dialog" aria-modal="true" aria-labelledby="live-history-title">
          <button className="tt-modal-backdrop" type="button" aria-label="Close history" onClick={() => setShowHistory(false)} />
          <div className="tt-modal-sheet">
            <div className="tt-modal-head">
              <div>
                <h3 id="live-history-title">{practice ? "Practice trade history" : "Live trade history"}</h3>
                <small>{history.length} trade{history.length === 1 ? "" : "s"}</small>
              </div>
              <button type="button" className="tt-modal-close" onClick={() => setShowHistory(false)} aria-label="Close trade history">
                <X size={18} />
              </button>
            </div>
            <div className="tt-modal-body">
              {history.length === 0 ? (
                <p className="tt-history-empty">{practice ? "No practice trades yet." : "No live trades yet."}</p>
              ) : (
                history.map((h) => {
                  const isClosed = h.status === "closed";
                  const pnl = safeNumber(h.profitLoss);
                  const side = String(h.direction || "").toLowerCase() === "sell" ? "sell" : "buy";
                  return (
                    <div key={h._id} className="tt-history-row">
                      <div className="tt-history-main">
                        <span className={`tt-side-badge ${side}`}>{side.toUpperCase()}</span>
                        {pairLabel(`BINANCE:${h.pair}`)}
                      </div>
                      <div className={`tt-history-result ${isClosed ? (pnl >= 0 ? "tt-up" : "tt-down") : ""}`}>
                        {isClosed ? signedMoney(pnl) : "Open"}
                      </div>
                      <div className="tt-history-meta">
                        ${formatMoney(h.capital)} · ${formatMoney(h.openPrice)} → {isClosed ? `$${formatMoney(h.closePrice)}` : "—"}
                      </div>
                      <div className="tt-history-meta right">
                        {h.createdAt
                          ? new Date(h.createdAt).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })
                          : ""}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
