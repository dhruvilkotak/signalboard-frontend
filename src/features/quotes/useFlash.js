// features/quotes/useFlash.js — "up" | "dn" for 800 ms after a value changes.
import { useEffect, useRef, useState } from "react";

export function useFlash(val, ms = 800) {
  const [flash, setFlash] = useState(null);
  const prev = useRef(val);
  useEffect(() => {
    const before = prev.current;
    prev.current = val;   // always remember the latest value
    if (before === undefined || val === undefined || val === before) return;
    setFlash(val > before ? "up" : "dn");
    const t = setTimeout(() => setFlash(null), ms);
    return () => clearTimeout(t);
  }, [val, ms]);
  return flash;
}
