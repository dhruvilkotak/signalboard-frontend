// pages/stock/StockSubScreen.jsx — what opens from a stock page row:
// AI Signal, Your position (buy/sell), all News, Technical, Financials, chart.
// The AI Signal and Portfolio panels are the same components as desktop, so
// every state (quota confirm, paywall, market closed, agreement…) is kept.
import PortfolioTab from "../../components/PortfolioTab";
import SignalTab from "../../components/SignalTab";
import { tvTechnical } from "../../features/quotes/tradingview";
import FullScreen from "../../shell/FullScreen";
import "../../styles/legacy.css";
import FinancialsPanel from "../live/FinancialsPanel";
import { ChartControls, ChartFrame } from "./ChartSection";
import NewsList from "./NewsList";

const TITLES = {
  signal: "AI Signal", position: "Your position", news: "News",
  technical: "Technical analysis", financials: "Financials", chart: "Chart",
};

export default function StockSubScreen({ kind, symbol, quote, isAdmin, news, chart, onClose }) {
  const ex = quote?.tv_exchange;
  let body;
  if (kind === "signal") {
    body = <SignalTab symbol={symbol} currentPrice={quote?.price} isAdmin={isAdmin} active onCancel={onClose} />;
  } else if (kind === "position") {
    body = <PortfolioTab symbol={symbol} currentPrice={quote?.price} />;
  } else if (kind === "news") {
    body = <div className="sb-sp__pad"><NewsList symbol={symbol} news={news} /></div>;
  } else if (kind === "technical") {
    body = <iframe title={`${symbol} technical analysis`} src={tvTechnical(symbol, ex)} width="100%" height="100%" />;
  } else if (kind === "financials") {
    body = <FinancialsPanel symbol={symbol} price={quote} columns={2} />;
  } else if (kind === "chart") {
    body = (
      <>
        <div className="sb-sp__fill"><ChartFrame symbol={symbol} ex={ex} interval={chart.interval} chartStyle={chart.chartStyle} height="100%" /></div>
        <ChartControls {...chart} />
      </>
    );
  }
  return (
    <FullScreen title={`${TITLES[kind]} · ${symbol}`} back flush onClose={onClose} closeLabel="Back">
      <div className={`sb-legacy sb-sp__sub sb-sp__sub--${kind}`}>{body}</div>
    </FullScreen>
  );
}
