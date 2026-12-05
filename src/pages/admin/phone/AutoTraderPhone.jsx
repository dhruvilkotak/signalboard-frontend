// pages/admin/phone/AutoTraderPhone.jsx — the global auto-trading switch:
// one button that does the opposite of the current state.
import { useAutoTraderSwitch } from "../../../features/admin/useAutoTraderSwitch";
import { Button, Pill } from "../../../ui";
import { Banner, Facts, Loading, Note } from "./parts";

export default function AutoTraderPhone() {
  const { status, loading, acting, msg, setMsg, load, toggle, isEnabled } = useAutoTraderSwitch();
  return (
    <>
      <Note>Kill switch for all auto-trading. Off means no new buys and no stop-loss sells for anyone; positions are kept. Takes effect within 60 seconds.</Note>
      <Banner msg={msg} onClose={() => setMsg(null)} />
      {loading && !status ? <Loading /> : (
        <div className="sb-adm__card">
          <div className="sb-adm__cardtop">
            <p className="sb-adm__cardtitle">Autonomous trading</p>
            <Pill tone={isEnabled ? "up" : "down"}>{isEnabled ? "On" : "Off"}</Pill>
          </div>
          <p className="sb-adm__iline">{isEnabled ? "Signals are being auto-traded for all active users." : "Paused for everyone. No auto trades until you turn it on."}</p>
          <Facts rows={[
            ["Active users", status?.active_users ?? "—"],
            ["Last checked", status?.timestamp ? new Date(status.timestamp).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : "—"],
            ["Stop-loss monitor", "Every 60 s"],
          ]} />
        </div>
      )}
      <div className="sb-adm__stack">
        <Button block variant={isEnabled ? "danger" : "primary"} loading={acting} onClick={() => toggle(!isEnabled)}>
          {isEnabled ? "Turn off auto-trading" : "Turn on auto-trading"}
        </Button>
        <Button block variant="secondary" onClick={load}>Refresh</Button>
      </div>
      <Note>This sets <code>config/autotrader.enabled</code> in Firestore; no redeploy needed. For an immediate full stop, stop the VM in the GCP Console (Quick links).</Note>
    </>
  );
}
