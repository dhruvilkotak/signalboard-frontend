// shell/feedStatus.js — what the header dot means. The live feed is closed on
// purpose when the market is closed, so that's not "offline".
export function feedStatus({ connected, marketClosed }) {
  if (connected) return { state: "live", label: "Live", aria: "Live prices connected", emoji: "🟢" };
  if (marketClosed) return { state: "closed", label: "Market closed", aria: "Market closed, prices update when it opens", emoji: "⚪" };
  return { state: "offline", label: "Offline", aria: "Live prices offline", emoji: "🔴" };
}
