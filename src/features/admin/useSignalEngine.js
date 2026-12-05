// features/admin/useSignalEngine.js — run the scheduled signal scan, reset
// the server's signal cache, and follow the last run's status (polls every
// 20 s while a run is going).
import { useCallback, useEffect, useRef, useState } from "react";
import { getSignalJobStatus, resetSignalCache, triggerSignalJob } from "../../lib/api";

const noop = () => {};

export function useSignalEngine(onDone = noop) {
  const [job, setJob] = useState(null);
  const [triggering, setTriggering] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [resetMsg, setResetMsg] = useState(null);
  const [err, setErr] = useState(null);
  const pollRef = useRef(null);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  const startPolling = useCallback(() => {
    if (pollRef.current) return;
    pollRef.current = setInterval(async () => {
      try {
        const data = await getSignalJobStatus();
        setJob(data.job);
        if (data.job.status !== "running") {
          clearInterval(pollRef.current);
          pollRef.current = null;
          if (data.job.status === "complete") setTimeout(() => doneRef.current({}), 2000);
        }
      } catch {
        clearInterval(pollRef.current);
        pollRef.current = null;
      }
    }, 20_000);
  }, []);

  useEffect(() => {
    getSignalJobStatus().then((d) => setJob(d.job)).catch(() => {});
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, []);

  const run = async () => {
    setTriggering(true); setErr(null);
    try {
      const data = await triggerSignalJob();
      if (data.status === "already_running") setErr("Job already running — see status below");
      const st = await getSignalJobStatus();
      setJob(st.job);
      startPolling();
    } catch (e) {
      setErr(e.message ?? "Failed to start job");
    } finally {
      setTriggering(false);
    }
  };

  const reset = async () => {
    if (!window.confirm("Clear ALL in-memory signal caches on the server?\n\nThis forces next signal request to re-fetch from Firestore or regenerate. Does NOT delete Firestore documents.")) return;
    setResetting(true); setResetMsg(null); setErr(null);
    try {
      const data = await resetSignalCache();
      setResetMsg(`✓ Cleared — ${data.ondemand_cleared} ondemand + ${data.scheduled_cleared} scheduled`);
    } catch (e) {
      setResetMsg(`✗ ${e.message ?? "Reset failed"}`);
    } finally {
      setResetting(false);
      setTimeout(() => setResetMsg(null), 6000);
    }
  };

  const status = job?.status;
  return { job, result: job?.result ?? {}, triggering, resetting, resetMsg, err, setErr, run, reset,
           isRunning: status === "running", isComplete: status === "complete", isFailed: status === "failed" };
}
