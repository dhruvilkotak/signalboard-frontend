// src/App.jsx — v3 (portfolio bar uses getPortfolioOverview for accurate total_value)

import { useState, useEffect, useCallback, createContext, useContext } from "react";
import { useAuth } from "./hooks/useAuth";
import { auth as firebaseAuth } from "./lib/firebase";
import { PAYWALL_EVENT, setTokenGetter, setFirebaseAuth, getWatchlist, addToWatchlist, removeFromWatchlist, getPortfolioOverview } from "./lib/api";
import { usePrices } from "./hooks/usePrices";

import Login         from "./pages/Login";
import LiveDashboard from "./pages/LiveDashboard";
import PendingScreen from "./pages/PendingScreen";
import Signals       from "./pages/Signals";
import Trader        from "./pages/Trader";
import Chat          from "./pages/Chat";
import UserGuide     from "./pages/UserGuide";
import TermsGate     from "./components/TermsGate";
import PaywallModal  from "./components/PaywallModal";
import RedeemCouponModal from "./components/RedeemCouponModal";
import LiquidationNotice from "./components/LiquidationNotice";
import BillingReturnNotice from "./components/BillingReturnNotice";
import { useFeatureFlagsLoader, useFeatureFlagStore } from "./hooks/useFeatureFlags";
import { useAccessLoader, useAccessStore, useAccess, checkFeature } from "./hooks/useAccess";
import { useIsPhone } from "./hooks/useMediaQuery";
import DesktopShell  from "./shell/DesktopShell";
import PhoneShell    from "./shell/PhoneShell";
import MorePage      from "./shell/MorePage";
import PhoneHome     from "./pages/home/PhoneHome";
import TradesPage    from "./pages/portfolio/TradesPage";
import PhoneSignals from "./pages/signals/PhoneSignals";
import PhoneAutoTrade from "./pages/autotrade/PhoneAutoTrade";
import PhoneChat from "./pages/chat/PhoneChat";
import { useAskAi } from "./features/chat/askAi";
import { useLiveTotal } from "./features/portfolio/useLiveTotal";
import { DESKTOP_PAGE_FOR, PHONE_PAGE_FOR, TAB_FEATURE, desktopTabs } from "./shell/nav";
import { feedStatus } from "./shell/feedStatus";

// Wire Firebase auth into api.js immediately — eliminates token race condition
setFirebaseAuth(firebaseAuth);

export const AuthContext = createContext(null);
export const useAuthContext = () => useContext(AuthContext);

// Loads feature flags + access for the signed-in user. Rendered only after
// login + approval, so the first fetch always has a user; clears on sign-out.
function SignedInHooks() {
  useFeatureFlagsLoader();
  useAccessLoader();
  useEffect(() => () => {
    useFeatureFlagStore.getState().reset();
    useAccessStore.getState().reset();
  }, []);
  return null;
}

const DEFAULT_TICKERS = ["SPY","VOO","JEPI","JEPQ","SCHD","SGOV","MSFT","AAPL","NVDA","GOOGL","AMZN","META","HOOD"];

export default function App() {
  const auth = useAuth();
  const { access, hasFeature, isLocked, error: accessError } = useAccess();
  const [accessNotice, setAccessNotice] = useState(null);
  const [tab,            setTab]            = useState("prices");
  const [watchlist,      setWatchlist]      = useState([]);
  const [watchlistReady, setWatchlistReady] = useState(false);
  const [AdminPage,      setAdminPage]      = useState(null);
  const [portfolioValue, setPortfolioValue] = useState(null);   // summary: cash, server total
  const [portfolioOverview, setPortfolioOverview] = useState(null); // positions, for the live header total
  const [tokenReady,     setTokenReady]     = useState(false);
  const { prices, connected, marketClosed } = usePrices();
  const isPhone = useIsPhone();

  // Wire token into api.js — use auth.token (already fetched by useAuth)
  // so it's available synchronously. No race condition with API calls.
  useEffect(() => {
    if (auth.token) {
      console.log("[Auth] Token ready — wiring into api.js");
      setTokenGetter(() => Promise.resolve(auth.token));
      setTokenReady(true);
    } else {
      console.log("[Auth] No token — using getIdToken() fallback");
      setTokenGetter(() => auth.user?.getIdToken() ?? Promise.resolve(null));
      setTokenReady(false);
    }
  }, [auth.token, auth.user]);

  // Step 2: fetch data — 100ms delay ensures token getter is propagated
  // before the first authenticated API call fires
  // Pages report back after loading or trading: a full overview or just the summary.
  const onPortfolioUpdate = useCallback((x) => {
    if (x?.summary) { setPortfolioOverview(x); setPortfolioValue(x.summary); }
    else if (x) setPortfolioValue(x);
  }, []);

  const fetchPortfolioSummary = useCallback(
    () => getPortfolioOverview().then(ov => { setPortfolioOverview(ov); setPortfolioValue(ov.summary); }).catch(() => {}),
    []
  );

  useEffect(() => {
    // Depend on auth.token (not auth.user) so this effect fires AFTER
    // the token-setter effect above — guaranteeing the Bearer token
    // is wired into api.js before any authenticated API call fires.
    if (!auth.token || auth.isPending) return;
    console.log("[Auth] Token confirmed — loading watchlist + portfolio");

    getWatchlist()
      .then(data => {
        setWatchlist(data.symbols?.length ? data.symbols : DEFAULT_TICKERS);
        setWatchlistReady(true);
      })
      .catch(() => {
        // Don't overwrite with defaults on error — only seed if nothing loaded yet
        setWatchlist(prev => prev.length ? prev : DEFAULT_TICKERS);
        setWatchlistReady(true);
      });
    fetchPortfolioSummary();

    const iv = setInterval(fetchPortfolioSummary, 60000);
    return () => clearInterval(iv);
  }, [auth.token, auth.isPending, fetchPortfolioSummary]);

  // "Ask AI about NVDA" (stock page) -> Chat tab with that stock picked
  const [chatAsk, setChatAsk] = useState({ id: 0, symbol: "" });
  const handleTabChange = async (newTab) => {
    const feature = TAB_FEATURE[newTab];
    if (feature) {
      const ok = await checkFeature(feature);       // loads access first if needed
      if (ok === null) {                            // couldn't reach the server: stay put
        setAccessNotice("Couldn't check your plan just now. Retrying — try again in a few seconds.");
        return;
      }
      if (!ok) {
        window.dispatchEvent(new CustomEvent(PAYWALL_EVENT, { detail: { feature } }));
        return;
      }
    }
    setAccessNotice(null);
    setTab(newTab);
    if (newTab === "trader" || newTab === "manual") fetchPortfolioSummary(); // instant header refresh
  };
  useAskAi((symbol) => {
    setChatAsk((a) => ({ id: a.id + 1, symbol }));
    handleTabChange("chat");
  });


  // Access can change while the app is open (trial ends, coupon expires, etc.):
  // if the open tab is no longer allowed, go back to Live Prices and show why.
  useEffect(() => {
    const feature = TAB_FEATURE[tab];
    if (feature && access && access.features?.[feature] !== true) {
      setTab("prices");
      window.dispatchEvent(new CustomEvent(PAYWALL_EVENT, { detail: { feature } }));
    }
  }, [access, tab]);

  useEffect(() => { if (access) setAccessNotice(null); }, [access]);

  // Phone and desktop have different pages for the same things; keep the
  // open page sensible if the window changes size (see shell/nav.js).
  useEffect(() => {
    const other = (isPhone ? PHONE_PAGE_FOR : DESKTOP_PAGE_FOR)[tab];
    if (other) setTab(other);
  }, [isPhone, tab]);

  useEffect(() => {
    if (auth.isAdmin && !AdminPage) {
      import("./pages/Admin").then(m => setAdminPage(() => m.default));
    }
  }, [auth.isAdmin]);

  const handleAdd    = async (sym) => {
    try { const d = await addToWatchlist(sym); setWatchlist(d.symbols); } catch {}
  };
  const handleRemove = async (sym) => {
    // Optimistic update — remove immediately so the UI feels instant
    setWatchlist(prev => prev.filter(s => s !== sym));
    try {
      const d = await removeFromWatchlist(sym);
      setWatchlist(d.symbols); // sync with server's canonical list
    } catch {
      // Rollback — re-add the symbol if the API call failed
      setWatchlist(prev => prev.includes(sym) ? prev : [...prev, sym]);
    }
  };

  // Header total at live prices (phones hide it on Home, which has its own)
  const headerValue = useLiveTotal(portfolioOverview, portfolioValue, { enabled: !(isPhone && tab === "prices") });

  if (auth.user === undefined) return (
    <div style={splash}><span style={splashText}>SignalBoard</span><span style={splashSub}>Loading…</span></div>
  );
  if (!auth.user) return <Login onGoogle={auth.loginGoogle} error={auth.error} loading={auth.loading} />;
  if (auth.isPending) return <PendingScreen user={auth.user} />;

  // Header value: desktop opens Auto-Trader / Manual Trades; phones go Home (portfolio is there)
  const openPortfolio = () => handleTabChange(isPhone ? "prices" : hasFeature("autotrader") ? "trader" : "manual");

  const page = (
    <>
      {accessNotice && (
        <div style={{ marginBottom: 12, padding: "8px 12px", borderRadius: 6, fontSize: 12,
                      background: "#f0a00015", border: "1px solid #f0a00055", color: "#f0a000" }}>
          {accessNotice}
        </div>
      )}
      <BillingReturnNotice />
      <LiquidationNotice />
      {tab === "prices"  && (isPhone
        ? <PhoneHome watchlist={watchlist} onAdd={handleAdd} onRemove={handleRemove} />
        : <LiveDashboard watchlist={watchlist} onAdd={handleAdd} onRemove={handleRemove} prices={prices} tokenReady={tokenReady} />)}
      {tab === "signals" && (isPhone
        ? <PhoneSignals watchlist={watchlist} onAdd={handleAdd} />
        : <Signals watchlist={watchlist} />)}
      {tab === "manual"  && !isPhone && <Trader view="manual" onPortfolioUpdate={onPortfolioUpdate} tokenReady={tokenReady} prices={prices} />}
      {tab === "trades"  && isPhone && <TradesPage />}
      {tab === "trader"  && (isPhone
        ? <PhoneAutoTrade watchlist={watchlist} onAdd={handleAdd} onPortfolioUpdate={onPortfolioUpdate} />
        : <Trader view="strategies" onPortfolioUpdate={onPortfolioUpdate} tokenReady={tokenReady} prices={prices} />)}
      {tab === "chat"    && (isPhone
        ? <PhoneChat key={chatAsk.id} watchlist={watchlist} initialSymbol={chatAsk.symbol} />
        : <Chat key={chatAsk.id} watchlist={watchlist} initialSymbol={chatAsk.symbol} />)}
      {tab === "guide"   && <UserGuide />}
      {tab === "more"    && <MorePage auth={auth} onOpen={handleTabChange} />}
      {tab === "admin"   && auth.isAdmin && AdminPage && <AdminPage />}
      {tab === "admin"   && !auth.isAdmin && <div style={denied}>Access denied.</div>}
    </>
  );

  const shell = { auth, portfolioValue: headerValue, feed: feedStatus({ connected, marketClosed }), tab, onTab: handleTabChange, onOpenPortfolio: openPortfolio };

  return (
    <AuthContext.Provider value={auth}>
      <SignedInHooks />
      <TermsGate>
      {isPhone
        ? <PhoneShell {...shell} isLocked={isLocked}>{page}</PhoneShell>
        : <DesktopShell {...shell} tabs={desktopTabs({ isLocked, isAdmin: auth.isAdmin })}>{page}</DesktopShell>}
      <PaywallModal />
      <RedeemCouponModal />
      </TermsGate>
    </AuthContext.Provider>
  );
}

const splash       = { minHeight:"100vh", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", background:"#0d1117" };
const splashText   = { fontSize:28, fontWeight:700, color:"#e6edf3", letterSpacing:"-0.5px" };
const splashSub    = { fontSize:14, color:"#8b949e", marginTop:8 };
const denied       = { color:"#f85149", padding:"2rem", fontSize:14 };