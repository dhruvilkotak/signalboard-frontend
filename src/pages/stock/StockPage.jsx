// pages/stock/StockPage.jsx — one stock on phones, as a single scroll:
// price · chart · stats · AI Signal · your position · news · technical ·
// financials, with a Trade button pinned at the bottom. Rows open the full
// panels (StockSubScreen). Nothing here runs an AI analysis by itself.
import { useState } from "react";
import { BarChart3, Gauge, MessageCircle, Newspaper, Sparkles } from "lucide-react";
import { askAi } from "../../features/chat/askAi";
import { useNews } from "../../features/news/useNews";
import { usePosition } from "../../features/portfolio/usePosition";
import { Button, RowButton } from "../../ui";
import ChartSection, { useChartState } from "./ChartSection";
import NewsList from "./NewsList";
import PositionRow from "./PositionRow";
import PriceHeader from "./PriceHeader";
import StatsGrid from "./StatsGrid";
import StockSubScreen from "./StockSubScreen";
import "./StockPage.css";

const NEWS_PREVIEW = 3;

export default function StockPage({ symbol, quote, isAdmin }) {
  const [sub, setSub] = useState(null);
  const chart = useChartState();
  const news = useNews(symbol);
  const holding = usePosition(symbol);

  const closeSub = () => {
    if (sub === "position") holding.reload();   // a trade may have happened
    setSub(null);
  };

  return (
    <>
      <div className="sb-sp">
        <PriceHeader symbol={symbol} quote={quote} />
        <ChartSection symbol={symbol} ex={quote?.tv_exchange} up={(quote?.change ?? 0) >= 0} onExpand={() => setSub("chart")} />
        <StatsGrid quote={quote} />

        <div className="sb-sp__card">
          <RowButton icon={Sparkles} tone="ai" label="AI Signal"
                     hint="Buy / sell view, targets and risk" onClick={() => setSub("signal")} />
          <RowButton icon={MessageCircle} tone="ai" label={`Ask AI about ${symbol}`}
                     hint="Opens Chat with this stock picked" onClick={() => askAi(symbol)} />
          <PositionRow symbol={symbol} holding={holding} livePrice={quote?.price} onOpen={() => setSub("position")} />
        </div>

        <section className="sb-sp__section" aria-labelledby="sb-news-h">
          <h2 id="sb-news-h" className="sb-sp__h">News</h2>
          <NewsList symbol={symbol} news={news} limit={NEWS_PREVIEW} />
          {news.articles.length > NEWS_PREVIEW && (
            <Button variant="ghost" size="sm" onClick={() => setSub("news")}>
              <Newspaper size={16} aria-hidden /> All {news.articles.length} articles
            </Button>
          )}
        </section>

        <div className="sb-sp__card">
          <RowButton icon={Gauge} label="Technical analysis" hint="Indicator summary from TradingView" onClick={() => setSub("technical")} />
          <RowButton icon={BarChart3} label="Financials" hint="Company profile, revenue, earnings" onClick={() => setSub("financials")} />
        </div>

        <p className="sb-sp__foot">Prices from Yahoo Finance. Charts and analysis by TradingView.</p>
      </div>

      <div className="sb-sp__tradebar">
        <Button block size="lg" onClick={() => setSub("position")}>Trade {symbol}</Button>
      </div>

      {sub && (
        <StockSubScreen kind={sub} symbol={symbol} quote={quote} isAdmin={isAdmin}
                        news={news} chart={chart} onClose={closeSub} />
      )}
    </>
  );
}
