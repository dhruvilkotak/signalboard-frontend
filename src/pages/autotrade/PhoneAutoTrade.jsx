// pages/autotrade/PhoneAutoTrade.jsx — the Auto-trade tab on phones.
// One total for everything in strategies, then a card per strategy (running
// first). A card opens the strategy; Add/Reduce open an amount sheet,
// Pause/Stop a confirm sheet; after Stop you can move the money to another
// strategy. Stocks open their stock page. Desktop keeps the Auto-Trader page.
import { useEffect, useMemo, useState } from "react";
import { RefreshCw } from "lucide-react";
import AgreementModal from "../../components/AgreementModal";
import { sortedStrategies, strategiesTotal } from "../../features/autotrade/strategy";
import { useStrategyActions } from "../../features/autotrade/useStrategyActions";
import { useOverview } from "../../features/portfolio/useOverview";
import { usePrices } from "../../features/quotes/usePrices";
import { money, signedMoney, signedPct } from "../../lib/format";
import { Button, Skeleton, Toast, cx } from "../../ui";
import StockScreen from "../home/StockScreen";
import AmountSheet from "./AmountSheet";
import ConfirmSheet from "./ConfirmSheet";
import StoppedSheet from "./StoppedSheet";
import StrategyCard from "./StrategyCard";
import StrategyScreen from "./StrategyScreen";
import "../home/PhoneHome.css";
import "../portfolio/portfolio.css";
import "../stock/trade/trade.css";
import "./autotrade.css";

export default function PhoneAutoTrade({ watchlist = [], onAdd, onPortfolioUpdate }) {
  const pf = useOverview();
  useEffect(() => { if (pf.overview) onPortfolioUpdate?.(pf.overview.summary); }, [pf.overview]); // eslint-disable-line react-hooks/exhaustive-deps
  const actions = useStrategyActions(pf.reload);
  const strategies = pf.overview?.strategies ?? {};
  const summary = pf.overview?.summary ?? {};
  const cash = summary.available_cash ?? 0;

  const held = Object.values(strategies).flatMap((s) => (s.positions ?? []).map((p) => p.symbol));
  const symbols = useMemo(() => [...new Set(held)], [held.join(",")]); // eslint-disable-line react-hooks/exhaustive-deps
  const { prices } = usePrices(symbols);

  const [openSk, setOpenSk] = useState(null);     // strategy shown full screen
  const [sheet, setSheet] = useState(null);       // { kind: add|reduce|pause|stop, sk }
  const [stopped, setStopped] = useState(null);   // result after Stop
  const [stock, setStock] = useState(null);       // symbol opened from a position

  const total = strategiesTotal(strategies);
  const sheetData = sheet ? strategies[sheet.sk] : null;
  const label = sheetData?.config?.label ?? "";

  const confirmAmount = async (amount) => {
    const fn = sheet.kind === "add" ? actions.add : actions.reduce;
    if (await fn(sheet.sk, label, amount)) setSheet(null);
  };
  const confirmSheet = async () => {
    if (sheet.kind === "pause") {
      if (await actions.pause(sheet.sk, label, !sheetData?.allocation?.is_paused)) setSheet(null);
      return;
    }
    const res = await actions.stop(sheet.sk);
    if (res) {
      setStopped({ sk: sheet.sk, label, returned: res.returned, cash: res.available_cash });
      setSheet(null);
      setOpenSk(null);
    }
  };

  if (pf.error && !pf.overview) {
    return (
      <div className="sb-pt__center">
        <p className="sb-pt__title">Couldn’t load Auto-trade</p>
        <Button variant="secondary" onClick={pf.reload}>Try again</Button>
      </div>
    );
  }

  return (
    <section className="sb-pt sb-at" aria-label="Auto-trade">
      <div className="sb-pt__head">
        <h1 className="sb-pt__h1">Auto-trade</h1>
        <button type="button" className="sb-home__refresh" onClick={pf.reload} aria-label="Refresh" disabled={pf.loading}>
          <RefreshCw size={18} className={cx(pf.loading && pf.overview && "sb-spin")} aria-hidden />
        </button>
      </div>
      <p className="sb-pt__small sb-pt__muted">Paper money. Pick a strategy, add funds, and the bot buys and sells for you.</p>

      {!pf.overview ? (
        <><div className="sb-pt__gap" /><Skeleton height={96} radius={12} /><div className="sb-pt__gap" /><Skeleton height={240} radius={12} /></>
      ) : (
        <>
          <div className="sb-at__total">
            <p className="sb-pt__small sb-pt__muted">In strategies</p>
            <p className="sb-at__big">{money(total.value)}</p>
            {total.active > 0 && (
              <p className={total.pnl >= 0 ? "sb-up" : "sb-down"}>
                {signedMoney(total.pnl)} ({signedPct(total.pnlPct)}) <span className="sb-pt__muted">since you put money in</span>
              </p>
            )}
            <p className="sb-pt__small sb-pt__muted">Cash to invest {money(cash)}</p>
          </div>

          <ul className="sb-at__list">
            {sortedStrategies(strategies).map(([sk, data]) => (
              <StrategyCard key={sk} data={data} onOpen={() => setOpenSk(sk)} onStart={() => setSheet({ kind: "add", sk })} />
            ))}
          </ul>
        </>
      )}

      {openSk && (
        <StrategyScreen sk={openSk} data={strategies[openSk]} prices={prices}
                        onAction={(kind, sk) => setSheet({ kind, sk })}
                        onViewStock={setStock} onClose={() => setOpenSk(null)} />
      )}
      {stock && (
        <StockScreen symbol={stock} inWatchlist={watchlist.includes(stock)} canAdd={!!onAdd} onAdd={onAdd}
                     onClose={() => setStock(null)} />
      )}

      {(sheet?.kind === "add" || sheet?.kind === "reduce") && (
        <AmountSheet key={`${sheet.kind}-${sheet.sk}`} kind={sheet.kind} data={sheetData} cash={cash} busy={actions.busy}
                     onConfirm={confirmAmount} onClose={() => setSheet(null)} />
      )}
      {(sheet?.kind === "pause" || sheet?.kind === "stop") && (
        <ConfirmSheet kind={sheet.kind} data={sheetData} cash={cash} busy={actions.busy}
                      onConfirm={confirmSheet} onClose={() => setSheet(null)} />
      )}
      <StoppedSheet result={stopped} strategies={strategies} onClose={() => setStopped(null)}
                    onPick={(sk) => { setStopped(null); setSheet({ kind: "add", sk }); }} />

      {pf.overview && !summary.agreement_accepted && <AgreementModal onAccept={actions.accept} loading={actions.busy} />}
      {actions.toast && <Toast tone={actions.toast.tone}>{actions.toast.msg}</Toast>}
    </section>
  );
}
