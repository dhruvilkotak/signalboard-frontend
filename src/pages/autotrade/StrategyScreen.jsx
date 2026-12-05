// pages/autotrade/StrategyScreen.jsx — one strategy full screen on phones:
// value and P&L, the action buttons, then Positions · Closed · Activity, and
// its rules. Not started: what it does and Start.
import { useState } from "react";
import { MOVE_LABEL, activityFeed, positionView, strategyRules, strategyStatus } from "../../features/autotrade/strategy";
import { useStrategyActivity } from "../../features/autotrade/useStrategyActivity";
import { money, signedMoney, signedPct } from "../../lib/format";
import FullScreen from "../../shell/FullScreen";
import { Button, Skeleton, cx } from "../../ui";
import { TradeItem, TradeSheet } from "../portfolio/TradeList";
import { Line } from "../stock/trade/TradeSheets";
import ActionBar from "./ActionBar";
import PositionRow from "./PositionRow";
import PositionSheet from "./PositionSheet";
import { StatusPill } from "./StrategyCard";

const TABS = [["positions", "Positions"], ["closed", "Closed"], ["activity", "Activity"]];
const day = (iso) => (iso ? new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "");

function MoveItem({ m }) {
  const signed = m.type === "reduce" || m.type === "stop_withdraw" ? -1 : 1;
  return (
    <li className="sb-at__move">
      <span className="sb-pt__tid">
        <span>{MOVE_LABEL[m.type] || m.type}</span>
        <span className="sb-pt__small sb-pt__muted">{day(m.timestamp)}</span>
      </span>
      {m.amount > 0 && <span className="sb-at__moveamt">{signed < 0 ? "−" : "+"}{money(m.amount)}</span>}
    </li>
  );
}

function Activity({ act, tab, onTrade }) {
  if (act.loading && !act.trades.length) return <Skeleton height={120} radius={12} />;
  if (act.error) return <p className="sb-pt__empty">Couldn’t load activity. <button type="button" className="sb-at__link" onClick={act.reload}>Try again</button></p>;
  if (tab === "closed") {
    const sells = act.trades.filter((t) => t.action === "SELL");
    if (!sells.length) return <p className="sb-pt__empty">Nothing sold yet.</p>;
    return <ul className="sb-pt__trades">{sells.map((t, i) => <TradeItem key={`${t.timestamp}-${i}`} t={t} onOpen={onTrade} />)}</ul>;
  }
  const feed = activityFeed(act.trades, act.moves);
  if (!feed.length) return <p className="sb-pt__empty">No activity yet.</p>;
  return (
    <ul className="sb-pt__trades">
      {feed.map((x, i) => x.kind === "trade"
        ? <TradeItem key={`t-${x.at}-${i}`} t={x.t} onOpen={onTrade} />
        : <MoveItem key={`m-${x.at}-${i}`} m={x.m} />)}
    </ul>
  );
}

export default function StrategyScreen({ sk, data, prices, onAction, onViewStock, onClose }) {
  const [tab, setTab] = useState("positions");
  const [pos, setPos] = useState(null);
  const [trade, setTrade] = useState(null);
  const act = useStrategyActivity(data?.allocation ? sk : null);
  if (!data) return null;

  const cfg = data.config ?? {};
  const a = data.allocation;
  const status = strategyStatus(data);
  const positions = data.positions ?? [];

  return (
    <FullScreen title={cfg.label} back flush onClose={onClose} closeLabel="Back to Auto-trade">
      <div className="sb-at__screen">
        <div className="sb-pt__row"><StatusPill data={data} /></div>
        {a ? (
          <>
            <p className="sb-at__big">{money(a.total_value)}</p>
            <p className={(a.pnl ?? 0) >= 0 ? "sb-up" : "sb-down"}>{signedMoney(a.pnl ?? 0)} ({signedPct(a.pnl_pct ?? 0)})</p>
            <p className="sb-pt__small sb-pt__muted">
              Put in {money(a.allocated)} · invested {money(a.invested ?? 0)} · idle {money(a.cash_in_strategy ?? 0)}
            </p>
            <ActionBar paused={status === "paused"} onAction={(kind) => onAction(kind, sk)} />

            <div className="sb-pt__filters" role="group" aria-label="Show">
              {TABS.map(([id, label]) => (
                <button key={id} type="button" aria-pressed={tab === id}
                        className={cx("sb-chip", tab === id && "is-on")} onClick={() => setTab(id)}>
                  {label}{id === "positions" && positions.length ? ` ${positions.length}` : ""}
                </button>
              ))}
            </div>

            {tab === "positions" ? (
              positions.length ? (
                <ul className="sb-pt__trades">
                  {positions.map((p) => <PositionRow key={p.symbol} pos={p} v={positionView(p, prices)} onOpen={setPos} />)}
                </ul>
              ) : (
                <p className="sb-pt__empty">
                  {status === "paused" ? "Paused with no stocks held." : "No stocks yet. The bot buys when a strong enough signal comes in for a stock it trades."}
                </p>
              )
            ) : (
              <Activity act={act} tab={tab} onTrade={setTrade} />
            )}
          </>
        ) : (
          <>
            <p className="sb-at__lead">{cfg.description}</p>
            <Button block onClick={() => onAction("add", sk)}>Start with funds</Button>
          </>
        )}

        <h2 className="sb-at__h2">How it trades</h2>
        <dl className="sb-trade__facts">
          {strategyRules(cfg).map(([l, v]) => <Line key={l} label={l}>{v}</Line>)}
        </dl>
        {cfg.universe?.length > 0 && <p className="sb-pt__small sb-pt__muted">Trades: {cfg.universe.join(" · ")}</p>}
      </div>

      <PositionSheet pos={pos} v={pos ? positionView(pos, prices) : null} strategy={cfg.label}
                     onClose={() => setPos(null)} onView={(s) => { setPos(null); onViewStock(s); }} />
      <TradeSheet t={trade} onClose={() => setTrade(null)} />
    </FullScreen>
  );
}
