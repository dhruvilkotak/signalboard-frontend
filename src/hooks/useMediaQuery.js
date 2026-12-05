// hooks/useMediaQuery.js — live boolean for a CSS media query.
import { useEffect, useState } from "react";

export const PHONE_QUERY = "(max-width: 767px)";

const match = (q) => typeof window !== "undefined" && !!window.matchMedia?.(q).matches;

export function useMediaQuery(query) {
  const [matches, setMatches] = useState(() => match(query));
  useEffect(() => {
    const mql = window.matchMedia?.(query);
    if (!mql) return;
    const onChange = () => setMatches(mql.matches);
    onChange();
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, [query]);
  return matches;
}

/** true on phone-width screens */
export const useIsPhone = () => useMediaQuery(PHONE_QUERY);
