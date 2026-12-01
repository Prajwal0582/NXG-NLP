import { useEffect, useState } from "react";

function query(q: string) {
  return typeof window !== "undefined" && window.matchMedia ? window.matchMedia(q).matches : false;
}

/** True while the media query matches (re-renders on change). */
export function useMedia(q: string) {
  const [matches, setMatches] = useState(() => query(q));
  useEffect(() => {
    const m = window.matchMedia(q);
    const on = () => setMatches(m.matches);
    on();
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, [q]);
  return matches;
}

/** Figma breakpoints: Mobile 375 (< 640), Tablet 744 (640–1023), Desktop 1496 (≥ 1024). */
export const useIsMobile = () => useMedia("(max-width: 639px)");
