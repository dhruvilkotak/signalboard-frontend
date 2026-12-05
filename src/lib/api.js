// src/lib/api.js
// Single source of truth for all backend API calls.
// Automatically attaches Firebase ID token to every request.

const API = import.meta.env.VITE_API_URL || "https://signalboard.duckdns.org";

// Token getter — set by App.jsx after auth state resolves
let _getToken = () => Promise.resolve(null);
export function setTokenGetter(fn) { _getToken = fn; }

// Firebase auth instance — set once so we can always get fresh tokens
let _firebaseAuth = null;
export function setFirebaseAuth(auth) { _firebaseAuth = auth; }

async function authHeaders() {
  // Always get a fresh token directly from Firebase if available
  // Firebase caches internally and only makes a network call when token expires
  // This eliminates ALL race conditions between token setter and API calls
  let token = null;
  if (_firebaseAuth?.currentUser) {
    try {
      token = await _firebaseAuth.currentUser.getIdToken();
    } catch (e) {
      console.warn("[API] getIdToken failed:", e.message);
    }
  } else {
    // Fallback to registered getter (for compatibility)
    token = await _getToken();
  }
  return token
    ? { "Content-Type": "application/json", Authorization: `Bearer ${token}` }
    : { "Content-Type": "application/json" };
}

// ── Dev logging (only in development) ────────────────────────────────────────
const IS_DEV = import.meta.env.DEV;
function apiLog(method, path, status, ok) {
  if (!IS_DEV) return;
  const style = ok ? "color:#3fb950" : "color:#f85149";
  console.log(`%c[API] ${method} ${path} → ${status}`, style);
}

// ── Errors ───────────────────────────────────────────────────────────────────
// Thrown for any non-2xx response. Message keeps the old "GET /path → 402"
// format so existing catch blocks keep working; new code can read
// err.status, err.code ("PAYWALL", "TERMS_REQUIRED", ...) and err.detail.
export class ApiError extends Error {
  constructor(method, path, status, body) {
    super(`${method} ${path} → ${status}`);
    this.name   = "ApiError";
    this.status = status;
    this.body   = body;
    this.detail = body?.detail;
    this.code   = typeof body?.detail === "object" ? body.detail?.code : undefined;
  }
}

// App-wide events other components listen for (TermsGate, paywall UI).
export const TERMS_REQUIRED_EVENT = "signalboard:terms-required";
export const PAYWALL_EVENT        = "signalboard:paywall";
export const ACCESS_CHANGED_EVENT = "signalboard:access-changed";

async function toApiError(method, path, res) {
  const body = await res.json().catch(() => null);
  const err  = new ApiError(method, path, res.status, body);
  if (res.status === 403 && err.code === "TERMS_REQUIRED") {
    window.dispatchEvent(new Event(TERMS_REQUIRED_EVENT));
  } else if ((res.status === 402 && err.code === "PAYWALL") || (res.status === 429 && err.code === "WEEKLY_LIMIT")) {
    window.dispatchEvent(new CustomEvent(PAYWALL_EVENT, { detail: err.detail }));
  }
  return err;
}

async function get(path) {
  const headers = await authHeaders();
  const hasToken = !!headers.Authorization;
  if (IS_DEV && !hasToken) console.warn(`[API] GET ${path} — no auth token`);
  const res = await fetch(`${API}${path}`, { headers });
  apiLog("GET", path, res.status, res.ok);
  if (!res.ok) throw await toApiError("GET", path, res);
  return res.json();
}

async function post(path, body) {
  const headers = await authHeaders();
  const hasToken = !!headers.Authorization;
  if (IS_DEV && !hasToken) console.warn(`[API] POST ${path} — no auth token`);
  const res = await fetch(`${API}${path}`, {
    method: "POST",
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  apiLog("POST", path, res.status, res.ok);
  if (!res.ok) throw await toApiError("POST", path, res);
  return res.json();
}

async function del(path) {
  const headers = await authHeaders();
  const res = await fetch(`${API}${path}`, { method: "DELETE", headers });
  apiLog("DELETE", path, res.status, res.ok);
  if (!res.ok) throw await toApiError("DELETE", path, res);
  return res.json();
}

// ── Prices ────────────────────────────────────────────────────────────────────
export const getPrices   = ()         => get("/api/prices/");
export const getQuote    = (symbol)   => get(`/api/quote/${symbol}`);
export const getBatch    = (symbols)  => get(`/api/quote/batch/${symbols.join(",")}`);

// ── Signals ───────────────────────────────────────────────────────────────────
export const getSignals  = ()         => get("/api/signals");
export const analyzeAll  = ()         => post("/api/signals/run-all");
export const analyzeOne  = (symbol)   => get(`/api/signals/${symbol}`);
export const deleteSignalSnapshot = (snapshotId) => del(`/api/signals/snapshot/${snapshotId}`);
// AI chat: one question, optional stock for context
export const postChat = (question, symbol) => post("/api/chat/", { question, symbol: symbol || null });
// Feed: one latest high-conviction signal per symbol (7 days, or 45 with showAll)
export const getSignalFeed    = (showAll = false) => get(`/api/signals/stream${showAll ? "?show_all=true" : ""}`);
export const getSignalHistory = (symbol) => get(`/api/signals/${encodeURIComponent(symbol)}/history`);

// Expose token getter for direct use in components that need raw auth headers
export const getToken = () => _getToken();

// On-demand signal — Live Prices Signal tab only (24h cache, insider + sentiment)
export const getOnDemandSignal = (symbol) =>
  post("/api/ondemand/signal", { symbol }).then(res => {
    if (res?.quota) window.dispatchEvent(new Event(ACCESS_CHANGED_EVENT));   // refresh "signals left"
    return res;
  });

// Read-only: what would opening this symbol cost? Never counts anything.
// -> { symbol, status: "unlimited" | "free" | "uses_one" | "blocked", quota, code }
export const peekOnDemandSignal = (symbol) =>
  get(`/api/ondemand/peek/${encodeURIComponent(symbol)}`);

// ── Billing (Stripe) ──────────────────────────────────────────────────────────
export const getBillingStatus     = () => get("/api/billing/status");
export const startCheckoutSession = (plan = "monthly") => post("/api/billing/checkout-session", { plan });
export const openPortalSession    = () => post("/api/billing/portal-session");

// ── Coupons ───────────────────────────────────────────────────────────────────
export const redeemCoupon     = (code) => post("/api/coupons/redeem", { code });
export const getCoupons       = ()     => get("/api/admin/coupons");
export const createCoupon     = (body) => post("/api/admin/coupons", body);
// ── Announcements (admin) ─────────────────────────────────────────────────────
export const getAnnounceRecipients = ()     => get("/api/admin/announce/recipients");
export const previewAnnouncement   = (body) => post("/api/admin/announce/preview", body);
export const sendAnnouncement      = (body) => post("/api/admin/announce", body);
export const deactivateCoupon = (code) => del(`/api/admin/coupons/${encodeURIComponent(code)}`);

// ── Watchlist (protected — requires auth) ────────────────────────────────────
export const getWatchlist    = ()       => get("/api/watchlist/");
export const addToWatchlist  = (symbol) => post(`/api/watchlist/${symbol}`);
export const removeFromWatchlist = (symbol) => del(`/api/watchlist/${symbol}`);

// ── Trader ────────────────────────────────────────────────────────────────────
export const getTrader   = ()         => get("/api/trader");
export const getTrades   = ()         => get("/api/trader/trades");

// ── News ──────────────────────────────────────────────────────────────────────
export const getNews     = (symbol)   => get(`/api/news/${symbol}`);

// ── Alerts ────────────────────────────────────────────────────────────────────
export const getAlerts   = ()         => get("/api/alerts");

// ── Chat ──────────────────────────────────────────────────────────────────────
export const sendChat = (message, watchlist = []) =>
  post("/api/chat", { message, watchlist });

// ── WebSocket price stream ────────────────────────────────────────────────────
export function connectPriceStream(onMessage, onClose) {
  const WS = import.meta.env.VITE_WS_URL || "wss://signalboard.duckdns.org";
  const ws = new WebSocket(`${WS}/ws/prices`);

  ws.onmessage = (event) => {
    try {
      const data = JSON.parse(event.data);
      onMessage(data);
    } catch (e) {
      console.error("WS parse error", e);
    }
  };

  ws.onclose = () => { if (onClose) onClose(); };
  ws.onerror = (e) => console.error("WS error", e);

  return ws;
}

// ── Portfolio / Auto-Trader ───────────────────────────────────────────────────
// src/lib/api.js — v4 portfolio exports
// Replace ALL previous portfolio exports with these

// ── Portfolio v4 ──────────────────────────────────────────────────────────────
export const getPortfolioOverview     = ()             => get("/api/portfolio/overview");
export const getPortfolioSummary      = ()             => get("/api/portfolio/summary");
export const getStrategies            = ()             => get("/api/portfolio/strategies");
export const getPortfolioTransactions = (limit = 50)   => get(`/api/portfolio/transactions?limit=${limit}`);

// Manual trades — no strategy needed
export const getManualPositions       = ()             => get("/api/portfolio/manual/positions");
export const getManualTrades          = (limit = 50)   => get(`/api/portfolio/manual/trades?limit=${limit}`);
export const getPortfolioHistory      = (range = "1M") => get(`/api/portfolio/history?range=${encodeURIComponent(range)}`);
export const manualBuy                = (symbol, { amountUsd, shares } = {}) =>
  post("/api/portfolio/manual/buy", {
    symbol,
    ...(amountUsd != null ? { amount_usd: amountUsd } : {}),
    ...(shares    != null ? { shares }                : {}),
  });
export const manualSell               = (symbol, shares = null) =>
  post("/api/portfolio/manual/sell", { symbol, ...(shares != null ? { shares } : {}) });

// Strategy funds
export const getStrategyPositions     = (sk)           => get(`/api/portfolio/strategy/${sk}/positions`);
export const getStrategyTrades        = (sk, limit=50) => get(`/api/portfolio/strategy/${sk}/trades?limit=${limit}`);
export const portfolioAcceptAgreement = ()             => post("/api/portfolio/agreement");
export const portfolioAllocate        = (strategy_key, amount, stop_loss_pct) =>
  post("/api/portfolio/allocate", { strategy_key, amount, ...(stop_loss_pct != null ? { stop_loss_pct } : {}) });
export const portfolioReduce          = (strategy_key, amount) =>
  post("/api/portfolio/reduce", { strategy_key, amount });
export const portfolioPause           = (strategy_key, paused) =>
  post("/api/portfolio/pause", { strategy_key, paused });
export const portfolioStop            = (strategy_key) =>
  post("/api/portfolio/stop", { strategy_key });

// Admin
export const getAutoTraderStatus      = ()             => get("/api/portfolio/admin/status");
export const setKillSwitch            = (enabled)      => post("/api/portfolio/admin/kill-switch", { enabled });

// Market status
export const getMarketStatus          = ()             => get("/api/market/status");

// Signal job (admin)
export const triggerSignalJob         = ()             => post("/api/signals/run-all");
export const getSignalJobStatus       = ()             => get("/api/signals/job-status");
export const forceRegenerateSignal    = (symbol)       => post("/api/ondemand/signal/force", { symbol });
export const resetSignalCache         = ()             => post("/api/ondemand/cache/reset");