// components/signal/PredictionChart.jsx — "now" → 1W/2W/1M/3M targets.
// Moved out of SignalTab.jsx; used on desktop and phones.
import { Area, AreaChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { predictionPoints } from "../../features/signals/signalInfo";

const MONO = "'IBM Plex Mono', monospace";
const SIG_COLOR = { BUY: "#3fb950", HOLD: "#e3b341", SELL: "#f85149" };

export default function PredictionChart({ current, targets, signal }) {
  if (!current || !targets || Object.keys(targets).length === 0) return null;
  const sigColor = SIG_COLOR[signal] || "#58a6ff";

  const data = predictionPoints(current, targets);

  if (data.length < 2) return null;

  const min = Math.min(...data.map(d => d.price)) * 0.97;
  const max = Math.max(...data.map(d => d.price)) * 1.03;

  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ fontFamily: MONO, fontSize: 8, color: "#6e7681", letterSpacing: 1, marginBottom: 8 }}>
        PRICE PREDICTION
      </div>
      <ResponsiveContainer width="100%" height={120}>
        <AreaChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="predGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%"  stopColor={sigColor} stopOpacity={0.3} />
              <stop offset="95%" stopColor={sigColor} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <XAxis dataKey="label" tick={{ fontFamily: MONO, fontSize: 8, fill: "#6e7681" }} axisLine={false} tickLine={false} />
          <YAxis domain={[min, max]} tick={{ fontFamily: MONO, fontSize: 8, fill: "#6e7681" }} axisLine={false} tickLine={false} tickFormatter={v => `$${v.toFixed(0)}`} width={45} />
          <Tooltip
            contentStyle={{ background: "#161b22", border: "1px solid #30363d", borderRadius: 6, fontFamily: MONO, fontSize: 10 }}
            formatter={v => [`$${Number(v).toFixed(2)}`, "Target"]}
            labelStyle={{ color: "#8b949e" }}
          />
          <ReferenceLine y={current} stroke="#30363d" strokeDasharray="3 3" />
          <Area type="monotone" dataKey="price" stroke={sigColor} strokeWidth={2} fill="url(#predGrad)"
            dot={{ fill: sigColor, r: 3, strokeWidth: 0 }}
            activeDot={{ r: 5, fill: sigColor }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

