// features/admin/useAnnounce.js — email all (or some) approved users:
// preview, send a test to yourself, then send (second tap confirms).
import { useEffect, useState } from "react";
import { getAnnounceRecipients, previewAnnouncement, sendAnnouncement } from "../../lib/api";

// Starting text for a new announcement.
export const DEFAULT_SUBJECT = "SignalBoard update: your free 7-day trial has started";
export const DEFAULT_BODY = `I've rolled out a few updates to SignalBoard. Here's what's new:

🎁 Free 7-day trial — started today
You have full access to AI Signals, AI Chat and the Auto-Trader until Monday, Nov 23 (around 12:20 PM PT). You'll see a "Trial: X days left" badge at the top of the app.

⚡ On-demand AI signals
In Live Prices → AI Signal tab, each new signal now asks you to confirm before it uses one of your signals. You get 5 in total. Opening the same stock again on the same day is free, and all signals refresh at 11:59 PM ET.

💼 Manual Trades is always free
Manual Trades now has its own tab next to Live Prices. Your manual positions are never affected by the trial.

🤖 Auto-Trader — please read
When Auto-Trader access ends, any Auto-Trader strategies are paused and converted to (paper) cash at the next trading session. This is simulated money only, and your Manual Trades positions are not touched.

🎟 Want to keep full access after the trial?
Just reply to this email and I'll send you a coupon code. Redeem it with the "🎟 Redeem code" button at the top of the app.

Paid plans will come later; for now everything above is free. If anything looks wrong or confusing, just reply and let me know.

Thanks,
Dhruvil`;

const errText = (e) => e.detail?.message || e.message;

export function useAnnounce(defaults) {
  const [subject, setSubject] = useState(defaults.subject);
  const [body, setBody] = useState(defaults.body);
  const [people, setPeople] = useState(null);
  const [emailOk, setEmailOk] = useState(true);
  const [selected, setSelected] = useState(new Set());
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(null);      // "preview" | "test" | "send"
  const [armed, setArmed] = useState(false);   // second tap confirms the real send
  const [msg, setMsg] = useState(null);
  const [result, setResult] = useState(null);

  useEffect(() => {
    getAnnounceRecipients()
      .then((r) => { setPeople(r.recipients); setEmailOk(r.email_configured); setSelected(new Set(r.recipients.map((u) => u.uid))); })
      .catch((e) => setMsg({ type: "error", text: `❌ Couldn't load users: ${errText(e)}` }));
  }, []);
  useEffect(() => { setArmed(false); }, [subject, body, selected]);

  const err = (e) => setMsg({ type: "error", text: `❌ ${errText(e)}` });
  const toggle = (uid) => setSelected((s) => { const n = new Set(s); n.has(uid) ? n.delete(uid) : n.add(uid); return n; });
  const all = !!people && selected.size === people.length;
  const toggleAll = () => setSelected(all ? new Set() : new Set((people || []).map((u) => u.uid)));

  const doPreview = async () => {
    setBusy("preview"); setMsg(null);
    try { setPreview((await previewAnnouncement({ subject, body })).html); } catch (e) { err(e); }
    setBusy(null);
  };
  const doTest = async () => {
    setBusy("test"); setMsg(null);
    try {
      const r = await sendAnnouncement({ subject, body, test: true });
      setMsg(r.sent.length
        ? { type: "success", text: `✅ Test sent to ${r.sent[0]} (subject starts with [TEST]). Check your inbox and spam folder.` }
        : { type: "error", text: "❌ Test email failed. Check the server logs (Gmail SMTP)." });
    } catch (e) { err(e); }
    setBusy(null);
  };
  const doSend = async () => {
    if (!armed) { setArmed(true); return; }
    setBusy("send"); setMsg(null); setArmed(false);
    try {
      const r = await sendAnnouncement({ subject, body, uids: [...selected], test: false });
      setResult(r);
      setMsg(r.failed.length
        ? { type: "error", text: `⚠️ Sent to ${r.sent.length}, failed for ${r.failed.length}.` }
        : { type: "success", text: `✅ Sent to ${r.sent.length} user${r.sent.length === 1 ? "" : "s"}.` });
    } catch (e) { err(e); }
    setBusy(null);
  };

  return { subject, setSubject, body, setBody, people, emailOk, selected, toggle, all, toggleAll,
           preview, busy, armed, setArmed, msg, setMsg, result, doPreview, doTest, doSend };
}
