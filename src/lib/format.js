// lib/format.js — number formatting shared by the new UI.
// Every function returns "—" for missing values so the UI never shows
// "undefined", "NaN" or "$null".

const DASH = "—";
const isNum = (n) => typeof n === "number" && Number.isFinite(n);

/** 1234.5 -> "$1,234.50" */
export function money(n, digits = 2) {
  if (!isNum(n)) return DASH;
  return n.toLocaleString("en-US", {
    style: "currency", currency: "USD",
    minimumFractionDigits: digits, maximumFractionDigits: digits,
  });
}

/** 1.234 -> "+1.23%", -0.5 -> "-0.50%" */
export function signedPct(n, digits = 2) {
  if (!isNum(n)) return DASH;
  return `${n > 0 ? "+" : n < 0 ? "-" : ""}${Math.abs(n).toFixed(digits)}%`;
}

/** 3.1 -> "+$3.10", -3.1 -> "-$3.10" */
export function signedMoney(n, digits = 2) {
  if (!isNum(n)) return DASH;
  return `${n > 0 ? "+" : n < 0 ? "-" : ""}${money(Math.abs(n), digits)}`;
}

/** 17_800_000 -> "17.8M", 2.1e12 -> "2.10T" */
export function compact(n) {
  if (!isNum(n)) return DASH;
  const a = Math.abs(n);
  if (a >= 1e12) return `${(n / 1e12).toFixed(2)}T`;
  if (a >= 1e9)  return `${(n / 1e9).toFixed(1)}B`;
  if (a >= 1e6)  return `${(n / 1e6).toFixed(1)}M`;
  if (a >= 1e3)  return `${(n / 1e3).toFixed(1)}K`;
  return String(Math.round(n));
}

/** "up" | "down" | "flat" for colouring a change */
export function direction(n) {
  if (!isNum(n) || n === 0) return "flat";
  return n > 0 ? "up" : "down";
}
