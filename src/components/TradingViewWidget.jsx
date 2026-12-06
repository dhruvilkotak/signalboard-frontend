// components/TradingViewWidget.jsx — embeds a TradingView widget the way
// TradingView documents it: a container div plus their embed script, with the
// settings as JSON inside the script tag. Re-embeds when the settings change.
import { useEffect, useRef } from "react";

const SCRIPT = (name) => `https://s3.tradingview.com/external-embedding/embed-widget-${name}.js`;

export default function TradingViewWidget({ name, config, height = "100%", label }) {
  const ref = useRef(null);
  const json = JSON.stringify(config);

  useEffect(() => {
    const host = ref.current;
    if (!host) return undefined;
    host.innerHTML = '<div class="tradingview-widget-container__widget" style="height:100%;width:100%"></div>';
    const s = document.createElement("script");
    s.type = "text/javascript";
    s.src = SCRIPT(name);
    s.async = true;
    s.innerHTML = json;
    host.appendChild(s);
    return () => { host.innerHTML = ""; };
  }, [name, json]);

  return <div ref={ref} className="tradingview-widget-container" style={{ height, width: "100%" }} aria-label={label} role="img" />;
}
