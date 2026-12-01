// src/dashboard/trade/DemoTrade.jsx
// Demo (practice) trading on a simulated market, with a practice balance kept in this browser.
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Activity, BarChart3, History, LogOut, RefreshCw, RotateCcw, TrendingDown, TrendingUp, Waves, X } from "lucide-react";
import { useTheme } from "../../contexts/ThemeContext";
import DemoChart from "./DemoChart";
import { CHART_INTERVALS, DEMO_PAIRS, fetchCandles, mergeCandles } from "./marketData";
import "./TradingTerminal.css";

const STARTING_BALANCE = 10000;
const POLL_MS = 1000; // simulated prices move every second
const QUICK_AMOUNTS = [100, 500, 1000, 5000];
const DEMO_DURATIONS = [
  { value: 30, label: "30s" },
  { value: 60, label: "1m" },
  { value: 300, label: "5m" },
  { value: 900, label: "15m" },
];

const formatMoney = (value) =>
  Number(value || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const signedMoney = (value) => `${Number(value) >= 0 ? "+" : "-"}$${formatMoney(Math.abs(Number(value) || 0))}`;
const formatClock = (seconds) => {
  const s = Math.max(0, Math.floor(Number(seconds) || 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

const loadBalance = () => {
  const stored = parseFloat(localStorage.getItem("demoBalance"));
  return Number.isFinite(stored) ? stored : STARTING_BALANCE;
};

export default function DemoTrade() {
  const navigate = useNavigate();
  const { theme } = useTheme();

  // Market
  const [pairId, setPairId] = useState(DEMO_PAIRS[0].id);
  const [intervalId, setIntervalId] = useState("1m");
  const [candles, setCandles] = useState([]);
  const [feed, setFeed] = useState({ status: "loading", source: "", updatedAt: 0, error: "" });
  const [reloadKey, setReloadKey] = useState(0);
  const candlesRef = useRef([]);

  // Account and trades
  const [balance, setBalance] = useState(loadBalance);
  const [activeTrade, setActiveTrade] = useState(null);
  const [history, setHistory] = useState([]);
  const [countdown, setCountdown] = useState(null);
  const [tradeAmount, setTradeAmount] = useState("");
  const [tradeDuration, setTradeDuration] = useState(60);
  const [ticketError, setTicketError] = useState("");
  const [showHistory, setShowHistory] = useState(false);
  const activeTradeRef = useRef(null);

  // Indicators
  const [showEMA, setShowEMA] = useState(true);
  const [showRSI, setShowRSI] = useState(true);
  const [showVolume, setShowVolume] = useState(true);

  const pair = DEMO_PAIRS.find((p) => p.id === pairId) || DEMO_PAIRS[0];
  const latestPrice = candles[candles.length - 1]?.close ?? 0;
  const tradeLocked = Boolean(activeTrade);

  useEffect(() => {
    localStorage.setItem("demoBalance", String(balance));
  }, [balance]);

  // Full history on market/interval change, then poll for the latest candles.
  useEffect(() => {
    let active = true;
    setCandles([]);
    candlesRef.current = [];
    setFeed({ status: "loading", source: "", updatedAt: 0, error: "" });

    const load = async () => {
      try {
        const { candles: rows, source } = await fetchCandles(pairId, intervalId, 300);
        if (!active) return;
        candlesRef.current = rows;
        setCandles(rows);
        setFeed({ status: "live", source, updatedAt: Date.now(), error: "" });
      } catch (err) {
        if (active) setFeed({ status: "error", source: "", updatedAt: 0, error: err.message });
      }
    };

    const poll = async () => {
      if (!candlesRef.current.length) return;
      try {
        const { candles: rows, source } = await fetchCandles(pairId, intervalId, 3);
        if (!active) return;
        const merged = mergeCandles(candlesRef.current, rows);
        candlesRef.current = merged;
        setCandles(merged);
        setFeed({ status: "live", source, updatedAt: Date.now(), error: "" });
      } catch {
        /* keep the last prices; the stale badge shows after 30s */
      }
    };

    load();
    const timer = window.setInterval(poll, POLL_MS);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [pairId, intervalId, reloadKey]);

  // Settle at the latest real price, in proportion to the move (same as live trades).
  const resolveTrade = useCallback((trade) => {
    const rows = candlesRef.current;
    const exitPrice = rows[rows.length - 1]?.close ?? trade.entryPrice;
    const move = trade.type === "BUY" ? exitPrice - trade.entryPrice : trade.entryPrice - exitPrice;
    const raw = (move / trade.entryPrice) * trade.amount;
    const result = Math.round(Math.max(raw, -trade.amount) * 100) / 100;

    setBalance((prev) => Math.max(0, Math.round((Number(prev || 0) + result) * 100) / 100));
    setHistory((prev) => [...prev, { ...trade, exitPrice, result, closedAt: Date.now() }]);
    activeTradeRef.current = null;
    setActiveTrade(null);
    setCountdown(null);
  }, []);

  // Countdown for the open trade.
  useEffect(() => {
    const timer = window.setInterval(() => {
      const trade = activeTradeRef.current;
      if (!trade) return;
      const remaining = Math.max(0, Math.ceil((trade.expiresAt - Date.now()) / 1000));
      setCountdown(remaining);
      if (remaining <= 0) resolveTrade(trade);
    }, 250);
    return () => window.clearInterval(timer);
  }, [resolveTrade]);

  const placeTrade = (type) => {
    const amount = Number(tradeAmount);
    setTicketError("");
    if (activeTradeRef.current) return;
    if (!amount || amount <= 0) return setTicketError("Enter an amount to trade.");
    if (amount > balance) return setTicketError("Amount is more than your demo balance.");
    if (feed.status !== "live" || !latestPrice) return setTicketError("Waiting for prices.");

    const trade = {
      id: `${Date.now()}-${type}`,
      type,
      pair: pair.label,
      amount,
      duration: tradeDuration,
      entryPrice: latestPrice,
      entryTime: candlesRef.current[candlesRef.current.length - 1]?.time,
      expiresAt: Date.now() + tradeDuration * 1000,
    };
    activeTradeRef.current = trade;
    setActiveTrade(trade);
    setCountdown(tradeDuration);
  };

  const resetBalance = () => {
    setBalance(STARTING_BALANCE);
    setHistory([]);
  };

  // Derived figures
  const profitLoss = balance - STARTING_BALANCE;
  const profitPercent = (profitLoss / STARTING_BALANCE) * 100;
  const activePnL = activeTrade
    ? Math.max(
        ((activeTrade.type === "BUY" ? latestPrice - activeTrade.entryPrice : activeTrade.entryPrice - latestPrice) /
          activeTrade.entryPrice) *
          activeTrade.amount,
        -activeTrade.amount
      )
    : 0;
  const timePercent = activeTrade ? Math.max(0, Math.min(100, ((countdown ?? 0) / activeTrade.duration) * 100)) : 0;
  const firstVisible = candles[0]?.close ?? 0;
  const rangeChange = firstVisible > 0 ? ((latestPrice - firstVisible) / firstVisible) * 100 : 0;
  const intervalLabel = CHART_INTERVALS.find((i) => i.id === intervalId)?.label || intervalId;

  const markers = useMemo(() => {
    const list = [];
    const visibleFrom = candles[0]?.time ?? 0;
    // Markers must sit on an existing candle: snap the entry to the candle that contains it.
    const snap = (time) => {
      let match = null;
      for (const c of candles) {
        if (c.time <= time) match = c.time;
        else break;
      }
      return match;
    };
    const tradeMarker = (t, text) =>
      t.entryTime >= visibleFrom && t.pair === pair.label && snap(t.entryTime) !== null
        ? {
            time: snap(t.entryTime),
            position: t.type === "BUY" ? "belowBar" : "aboveBar",
            shape: t.type === "BUY" ? "arrowUp" : "arrowDown",
            color: t.type === "BUY" ? "#16c784" : "#f0525f",
            text,
          }
        : null;
    history.slice(-20).forEach((t) => list.push(tradeMarker(t, t.type)));
    if (activeTrade) list.push(tradeMarker(activeTrade, `${activeTrade.type} (open)`));
    return list.filter(Boolean).sort((a, b) => a.time - b.time);
  }, [history, activeTrade, candles, pair.label]);

  return (
    <div className="tt demo-trade">
      <header className="tt-bar">
        <div className="tt-market">
          <select
            className="tt-market-select"
            aria-label="Market"
            value={pairId}
            onChange={(e) => setPairId(e.target.value)}
            disabled={tradeLocked}
          >
            {DEMO_PAIRS.map((p) => (
              <option key={p.id} value={p.id}>{p.label}</option>
            ))}
          </select>
          <div className="tt-price">
            <strong>{latestPrice ? `$${formatMoney(latestPrice)}` : "—"}</strong>
            {latestPrice > 0 && (
              <span className={rangeChange >= 0 ? "tt-up" : "tt-down"}>
                {rangeChange >= 0 ? <TrendingUp size={13} aria-hidden="true" /> : <TrendingDown size={13} aria-hidden="true" />}
                {rangeChange >= 0 ? "+" : ""}
                {rangeChange.toFixed(2)}% · simulated
              </span>
            )}
          </div>
        </div>

        <div className="tt-stats">
          <div className="tt-stat">
            <small>Demo balance</small>
            <b>${formatMoney(balance)}</b>
          </div>
          <div className="tt-stat">
            <small>Demo P/L</small>
            <b className={profitLoss >= 0 ? "tt-up" : "tt-down"}>
              {signedMoney(profitLoss)} ({profitPercent >= 0 ? "+" : ""}{profitPercent.toFixed(2)}%)
            </b>
          </div>
        </div>

        <div className="tt-actions">
          <button className="tt-icon-btn" type="button" onClick={() => setShowHistory(true)} aria-label="Open demo trade history">
            <History size={16} aria-hidden="true" />
            <span>History</span>
          </button>
          <button className="tt-icon-btn" type="button" onClick={resetBalance} aria-label="Reset demo balance" disabled={tradeLocked}>
            <RotateCcw size={16} aria-hidden="true" />
            <span>Reset</span>
          </button>
          <button className="tt-icon-btn" type="button" onClick={() => navigate("/dashboard/trade")} aria-label="Exit demo trading">
            <LogOut size={16} aria-hidden="true" />
            <span>Exit</span>
          </button>
        </div>
      </header>

      <div className="tt-body">
        <section className="tt-chart" aria-label={`${pair.label} chart`}>
          <div className="tt-chart-head tt-chart-toolbar">
            <div className="tt-segment tt-intervals" role="radiogroup" aria-label="Chart interval">
              {CHART_INTERVALS.map((i) => (
                <button
                  key={i.id}
                  type="button"
                  role="radio"
                  aria-checked={intervalId === i.id}
                  className={intervalId === i.id ? "active" : ""}
                  onClick={() => setIntervalId(i.id)}
                >
                  {i.label}
                </button>
              ))}
            </div>
            <div className="tt-toggles" aria-label="Indicators">
              <button type="button" className={`tt-toggle ${showEMA ? "active" : ""}`} onClick={() => setShowEMA(!showEMA)} aria-pressed={showEMA}>
                <Activity size={13} aria-hidden="true" /> EMA 9
              </button>
              <button type="button" className={`tt-toggle ${showRSI ? "active" : ""}`} onClick={() => setShowRSI(!showRSI)} aria-pressed={showRSI}>
                <Waves size={13} aria-hidden="true" /> RSI
              </button>
              <button type="button" className={`tt-toggle ${showVolume ? "active" : ""}`} onClick={() => setShowVolume(!showVolume)} aria-pressed={showVolume}>
                <BarChart3 size={13} aria-hidden="true" /> Vol
              </button>
            </div>
          </div>

          <div className="tt-chart-area">
            <DemoChart
              candles={candles}
              dataKey={`${pairId}|${intervalId}`}
              theme={theme}
              showEMA={showEMA}
              showRSI={showRSI}
              showVolume={showVolume}
              markers={markers}
              entryPrice={activeTrade?.pair === pair.label ? activeTrade.entryPrice : null}
              entrySide={activeTrade?.type}
            />
            {feed.status !== "live" && (
              <div className="tt-chart-overlay" role="status">
                {feed.status === "loading" ? (
                  <span>Loading {pair.label} prices…</span>
                ) : (
                  <>
                    <span>{feed.error}</span>
                    <button type="button" className="tt-icon-btn" onClick={() => setReloadKey((k) => k + 1)}>
                      <RefreshCw size={15} aria-hidden="true" /> Retry
                    </button>
                  </>
                )}
              </div>
            )}
          </div>

          <div className="tt-chart-foot">
            <span>
              {pair.label} · {intervalLabel} candles
              {" · Simulated prices for practice, not real market data"}
            </span>
            {feed.status === "live" && (
              <span className="tt-feed simulated">
                <span className="tt-feed-dot" aria-hidden="true" />
                Simulated
              </span>
            )}
          </div>
        </section>

        <aside className="tt-side">
          <section className="tt-panel" aria-label="Demo order ticket">
            <div className="tt-panel-head">
              <h3>New demo trade</h3>
              <small>{tradeLocked ? "One trade at a time" : pair.label}</small>
            </div>

            <label className="tt-field">
              <span>Amount (USDT)</span>
              <input
                className="tt-input"
                type="number"
                min="0"
                inputMode="decimal"
                placeholder="0.00"
                value={tradeAmount}
                onChange={(e) => {
                  setTradeAmount(e.target.value);
                  setTicketError("");
                }}
                disabled={tradeLocked}
              />
            </label>

            <div className="tt-chips tt-field" aria-label="Quick amounts">
              {QUICK_AMOUNTS.map((amount) => (
                <button
                  key={amount}
                  type="button"
                  className={`tt-chip ${Number(tradeAmount) === amount ? "active" : ""}`}
                  onClick={() => setTradeAmount(String(amount))}
                  disabled={tradeLocked}
                >
                  {amount >= 1000 ? `${amount / 1000}k` : amount}
                </button>
              ))}
              <button
                type="button"
                className="tt-chip"
                onClick={() => setTradeAmount(String(Math.floor(balance)))}
                disabled={tradeLocked}
              >
                Max
              </button>
            </div>

            <div className="tt-field">
              <span>Duration</span>
              <div className="tt-segment" role="radiogroup" aria-label="Duration">
                {DEMO_DURATIONS.map((d) => (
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
              <button type="button" className="tt-buy" onClick={() => placeTrade("BUY")} disabled={tradeLocked || feed.status !== "live"}>
                Buy
                <small>Price goes up</small>
              </button>
              <button type="button" className="tt-sell" onClick={() => placeTrade("SELL")} disabled={tradeLocked || feed.status !== "live"}>
                Sell
                <small>Price goes down</small>
              </button>
            </div>

            {ticketError && <p className="tt-error" role="alert">{ticketError}</p>}

            <p className="tt-note">
              Demo trades use simulated prices and a practice balance kept on this device. Profit or loss moves with
              the price, the same way live trades settle.
            </p>
          </section>

          <section className="tt-panel" aria-label="Open demo position">
            <div className="tt-panel-head">
              <h3>Open position</h3>
              {activeTrade && (
                <span className={`tt-side-badge ${activeTrade.type === "SELL" ? "sell" : "buy"}`}>
                  {activeTrade.type} {activeTrade.pair}
                </span>
              )}
            </div>
            {activeTrade ? (
              <>
                <dl className="tt-kv">
                  <div><dt>Amount</dt><dd>${formatMoney(activeTrade.amount)}</dd></div>
                  <div><dt>Entry</dt><dd>${formatMoney(activeTrade.entryPrice)}</dd></div>
                  <div><dt>Current</dt><dd>${formatMoney(latestPrice || activeTrade.entryPrice)}</dd></div>
                  <div>
                    <dt>P/L</dt>
                    <dd className={activePnL >= 0 ? "tt-up" : "tt-down"}>{signedMoney(activePnL)}</dd>
                  </div>
                </dl>
                <div className="tt-timer">
                  <div className="tt-timer-labels">
                    <span>Closes in</span>
                    <b>{formatClock(countdown)}</b>
                  </div>
                  <div className="tt-timer-bar"><span style={{ width: `${timePercent}%` }} /></div>
                </div>
                <button type="button" className="tt-close-btn" onClick={() => resolveTrade(activeTrade)}>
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
        <div className="tt-modal" role="dialog" aria-modal="true" aria-labelledby="demo-history-title">
          <button className="tt-modal-backdrop" type="button" aria-label="Close history" onClick={() => setShowHistory(false)} />
          <div className="tt-modal-sheet">
            <div className="tt-modal-head">
              <div>
                <h3 id="demo-history-title">Demo trade history</h3>
                <small>{history.length} closed trade{history.length === 1 ? "" : "s"} this session</small>
              </div>
              <button type="button" className="tt-modal-close" onClick={() => setShowHistory(false)} aria-label="Close demo trade history">
                <X size={18} />
              </button>
            </div>
            <div className="tt-modal-body">
              {history.length === 0 ? (
                <p className="tt-history-empty">No closed demo trades yet.</p>
              ) : (
                history.slice().reverse().map((h) => (
                  <div key={h.id} className="tt-history-row">
                    <div className="tt-history-main">
                      <span className={`tt-side-badge ${h.type === "SELL" ? "sell" : "buy"}`}>{h.type}</span>
                      {h.pair}
                    </div>
                    <div className={`tt-history-result ${h.result >= 0 ? "tt-up" : "tt-down"}`}>{signedMoney(h.result)}</div>
                    <div className="tt-history-meta">
                      ${formatMoney(h.amount)} · ${formatMoney(h.entryPrice)} → ${formatMoney(h.exitPrice)}
                    </div>
                    <div className="tt-history-meta right">
                      {new Date(h.closedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
