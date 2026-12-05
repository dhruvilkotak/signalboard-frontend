// pages/admin/phone/FlagsPhone.jsx — each feature flag: live mode, a
// segmented Off / Allowlist / On picker, allowlist UIDs, Save.
import { FLAG_DESCRIPTIONS, useFeatureFlagsAdmin } from "../../../features/admin/useFeatureFlagsAdmin";
import { Button, Pill, cx } from "../../../ui";
import { Banner, Loading, Note } from "./parts";

const MODE_TONE = { off: "neutral", allowlist: "amber", on: "up" };
const MODE_LABEL = { off: "Off", allowlist: "Allowlist", on: "On" };

export default function FlagsPhone() {
  const f = useFeatureFlagsAdmin();
  return (
    <>
      <Note><b>Off</b> = nobody · <b>Allowlist</b> = only the listed user IDs · <b>On</b> = everyone. Changes apply within 60 seconds.</Note>
      <Banner msg={f.msg} onClose={() => f.setMsg(null)} />
      {!f.flags ? <Loading /> : (
        <ul className="sb-adm__list">
          {Object.keys(f.flags).map((name) => {
            const saved = f.flags[name];
            const d = f.draft(name);
            const count = (saved.uids || []).length;
            return (
              <li key={name} className="sb-adm__item">
                <div className="sb-adm__itop">
                  <code className="sb-adm__code">{name}</code>
                  <Pill tone={MODE_TONE[saved.mode]}>{MODE_LABEL[saved.mode] || saved.mode}{saved.mode === "allowlist" ? ` · ${count}` : ""}</Pill>
                </div>
                {FLAG_DESCRIPTIONS[name] && <p className="sb-adm__iline">{FLAG_DESCRIPTIONS[name]}</p>}
                <div className="sb-trade__seg sb-adm__seg" role="radiogroup" aria-label={`${name} mode`}>
                  {f.modes.map((m) => (
                    <button key={m} type="button" role="radio" aria-checked={d.mode === m}
                            className={cx(d.mode === m && "is-on")} onClick={() => f.setDraft(name, { mode: m })}>{MODE_LABEL[m] || m}</button>
                  ))}
                </div>
                {d.mode === "allowlist" && (
                  <>
                    <textarea className="sb-adm__textarea" rows={3} value={d.uidsText} aria-label={`${name} allowlist`}
                              placeholder="User IDs, one per line" onChange={(e) => f.setDraft(name, { uidsText: e.target.value })} />
                    <button type="button" className="sb-adm__link" onClick={() => f.addMe(name)}>+ Add me</button>
                  </>
                )}
                {f.isDirty(name) && (
                  <div className="sb-adm__iacts">
                    <Button size="sm" loading={f.saving === name} onClick={() => f.save(name)}>Save {MODE_LABEL[d.mode] || d.mode}</Button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
