// pages/admin/phone/EnginePhone.jsx — run the signal scan (uses AI), reset
// the server's signal cache, and the last run's result.
import { useSignalEngine } from "../../../features/admin/useSignalEngine";
import { plainMsg } from "../../../features/admin/adminApi";
import { Button, Pill } from "../../../ui";
import { Banner, Facts, H2, Note } from "./parts";

const time = (iso) => (iso ? new Date(iso).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) : "—");
const STATE = { running: ["Running", "amber"], complete: ["Done", "up"], failed: ["Failed", "down"], idle: ["Idle", "neutral"] };

export default function EnginePhone() {
  const e = useSignalEngine();
  const r = e.result;
  const [label, tone] = STATE[e.job?.status] ?? ["—", "neutral"];
  const counts = [["Total", r.total], ["Buy", r.buy], ["Sell", r.sell], ["Hold", r.hold], ["High", r.high], ["Medium", r.medium],
                  ["Low", r.low], ["Written", r.written], ["Skipped", r.skipped], ["In feed", r.feed_eligible]];

  return (
    <>
      <Note>Runs the scheduled scan now for every signal ticker (this uses AI). Reset cache makes the next signal request re-read or regenerate; it doesn’t delete anything.</Note>
      {e.err && <Banner msg={{ type: "error", text: e.err }} onClose={() => e.setErr(null)} />}
      {e.resetMsg && <Banner msg={{ type: e.resetMsg.startsWith("✓") ? "success" : "error", text: plainMsg(e.resetMsg) }} />}

      <div className="sb-adm__card">
        <div className="sb-adm__cardtop">
          <p className="sb-adm__cardtitle">Last run</p>
          <Pill tone={tone}>{label}</Pill>
        </div>
        <Facts rows={[
          ["Started", time(e.job?.started_at)],
          ["Ended", e.isRunning ? "—" : time(e.job?.completed_at)],
          ["Took", r.duration_ms > 0 ? `${(r.duration_ms / 1000).toFixed(1)} s` : "—"],
        ]} />
        {e.isFailed && e.job?.error && <p className="sb-adm__iline sb-down">{e.job.error}</p>}
        {r.failed_count > 0 && <p className="sb-adm__iline sb-amber">{r.failed_count} failed: {(r.failed_symbols || []).join(", ")}</p>}
      </div>

      <div className="sb-adm__stack">
        <Button block loading={e.triggering} disabled={e.isRunning} onClick={e.run}>
          {e.isRunning ? "Running…" : "Run signal job"}
        </Button>
        <Button block variant="secondary" loading={e.resetting} onClick={e.reset}>Reset cache</Button>
      </div>

      {(e.isComplete || r.total > 0) && (
        <>
          <H2>Result</H2>
          <div className="sb-adm__grid">
            {counts.map(([l, v]) => <div key={l} className="sb-adm__stat"><span>{l}</span><b>{v ?? "—"}</b></div>)}
          </div>
        </>
      )}
    </>
  );
}
