// pages/admin/phone/TermsPhone.jsx — what's published vs this build's Terms,
// and publish the new version with a short summary.
import { useState } from "react";
import { TERMS_EFFECTIVE, TERMS_VERSION } from "../../../components/TermsModal";
import { useTermsPublish } from "../../../features/admin/useTermsPublish";
import { Button, Pill } from "../../../ui";
import { Banner, Facts, H2, Note } from "./parts";

export default function TermsPhone() {
  const t = useTermsPublish();
  const [summary, setSummary] = useState("");
  const publish = async () => { if (await t.publish(summary)) setSummary(""); };
  return (
    <>
      <Note>To change the Terms: edit the text in <code>TermsModal.jsx</code>, bump <code>TERMS_VERSION</code>, deploy, then publish here. While <code>terms_gate</code> is on, everyone must accept the new version.</Note>
      <Banner msg={t.msg} onClose={() => t.setMsg(null)} />
      <div className="sb-adm__card">
        <Facts rows={[
          ["Published (users accept)", t.published || "…"],
          ["This build", `${TERMS_VERSION} · ${TERMS_EFFECTIVE}`],
          ["terms_gate (you)", <Pill key="g" tone={t.gateOn ? "up" : "neutral"}>{t.gateOn ? "On" : "Off"}</Pill>],
        ]} />
        {t.current?.summary_of_changes && <p className="sb-adm__iline sb-adm__pre">{t.current.summary_of_changes}</p>}
      </div>
      {t.bundleIsNewer ? (
        <>
          <H2>Publish {TERMS_VERSION}</H2>
          <textarea className="sb-adm__textarea" rows={4} value={summary} onChange={(e) => setSummary(e.target.value)}
                    aria-label="Summary of changes" placeholder="What changed? Users see this." />
          <Button block loading={t.saving} onClick={publish}>Publish {TERMS_VERSION}</Button>
        </>
      ) : (
        <Note>This build’s Terms ({TERMS_VERSION}) are already published.</Note>
      )}
    </>
  );
}
