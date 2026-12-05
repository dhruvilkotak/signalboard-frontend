// pages/admin/phone/AnnouncePhone.jsx — email approved users: subject, body,
// who gets it, preview, test to yourself, send (tap twice to confirm).
import { DEFAULT_BODY, DEFAULT_SUBJECT, useAnnounce } from "../../../features/admin/useAnnounce";
import { Button } from "../../../ui";
import { Banner, Empty, Field, H2, Loading, Note } from "./parts";

export default function AnnouncePhone() {
  const a = useAnnounce({ subject: DEFAULT_SUBJECT, body: DEFAULT_BODY });
  const n = a.selected.size;
  return (
    <>
      <Note>Sends an email to the users you pick. Try Preview and a test to yourself first.</Note>
      {!a.emailOk && <Banner msg={{ type: "warning", text: "Email isn’t set up on the server, so nothing will be delivered." }} />}
      <Banner msg={a.msg} onClose={() => a.setMsg(null)} />

      <Field label="Subject" value={a.subject} maxLength={150} onChange={(e) => a.setSubject(e.target.value)} />
      <label className="sb-adm__field"><span>Body</span>
        <textarea className="sb-adm__textarea" rows={8} maxLength={10000} value={a.body} onChange={(e) => a.setBody(e.target.value)} />
      </label>

      <H2>Recipients {a.people && <span className="sb-pt__muted">({n} of {a.people.length})</span>}</H2>
      {!a.people ? <Loading /> : a.people.length === 0 ? <Empty>No approved users.</Empty> : (
        <ul className="sb-adm__checks">
          <li><label><input type="checkbox" checked={a.all} onChange={a.toggleAll} /><b>All approved users</b></label></li>
          {a.people.map((u) => (
            <li key={u.uid}><label>
              <input type="checkbox" checked={a.selected.has(u.uid)} onChange={() => a.toggle(u.uid)} />
              <span>{u.name || u.email}{u.name && <small>{u.email}</small>}</span>
            </label></li>
          ))}
        </ul>
      )}

      <div className="sb-adm__stack">
        <div className="sb-adm__row">
          <Button variant="secondary" loading={a.busy === "preview"} disabled={!!a.busy} onClick={a.doPreview}>Preview</Button>
          <Button variant="secondary" loading={a.busy === "test"} disabled={!!a.busy} onClick={a.doTest}>Test to me</Button>
        </div>
        <Button block variant={a.armed ? "danger" : "primary"} loading={a.busy === "send"} disabled={!!a.busy || !n} onClick={a.doSend}>
          {a.armed ? `Tap again to send to ${n}` : `Send to ${n} ${n === 1 ? "user" : "users"}`}
        </Button>
        {a.armed && <Button block variant="ghost" onClick={() => a.setArmed(false)}>Cancel</Button>}
      </div>

      {a.result && (
        <div className="sb-adm__card">
          {a.result.sent.length > 0 && <p className="sb-adm__iline">Sent: {a.result.sent.join(", ")}</p>}
          {a.result.failed.length > 0 && <p className="sb-adm__iline sb-down">Failed: {a.result.failed.join(", ")}</p>}
        </div>
      )}
      {a.preview && (
        <>
          <H2>Preview <span className="sb-pt__muted">(with your first name)</span></H2>
          <iframe title="Email preview" srcDoc={a.preview} sandbox="" className="sb-adm__preview" />
        </>
      )}
    </>
  );
}
