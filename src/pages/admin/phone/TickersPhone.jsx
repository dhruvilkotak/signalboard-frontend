// pages/admin/phone/TickersPhone.jsx — stocks the scheduled scan covers.
import { useState } from "react";
import { X } from "lucide-react";
import { TICKER_LIMIT, useSignalTickers } from "../../../features/admin/useSignalTickers";
import { Button } from "../../../ui";
import { Banner, H2, Note } from "./parts";

export default function TickersPhone() {
  const { tickers, adding, msg, setMsg, add, remove } = useSignalTickers();
  const [sym, setSym] = useState("");
  const submit = async (e) => { e.preventDefault(); if (await add(sym)) setSym(""); };
  return (
    <>
      <Note>These stocks get AI signals on every scheduled run. The server picks up changes within an hour; no restart needed.</Note>
      <form className="sb-adm__row" onSubmit={submit}>
        <input className="sb-adm__input" value={sym} onChange={(e) => setSym(e.target.value.toUpperCase())}
               placeholder="Add a ticker, e.g. TSLA" aria-label="Ticker to add" autoCapitalize="characters" />
        <Button type="submit" loading={adding} disabled={!sym.trim()}>Add</Button>
      </form>
      <Banner msg={msg} onClose={() => setMsg(null)} />
      <H2>Tickers ({tickers.length}/{TICKER_LIMIT})</H2>
      <ul className="sb-adm__chips">
        {tickers.map((t) => (
          <li key={t}>
            <span>{t}</span>
            <button type="button" onClick={() => remove(t)} aria-label={`Remove ${t}`}><X size={14} aria-hidden /></button>
          </li>
        ))}
      </ul>
    </>
  );
}
