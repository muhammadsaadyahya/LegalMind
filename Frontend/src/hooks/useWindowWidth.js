import { useEffect, useState } from "react";

// Phones only. Kept low so laptops with Windows display scaling (125-150%)
// or a docked DevTools panel still get the normal desktop layout.
export const MOBILE_MAX = 640;
// Small tablets / very narrow windows: same sizes, narrower side list.
export const TABLET_MAX = 900;

// Track viewport width so inline styles can adapt (no media queries inline)
export function useWindowWidth() {
  const [width, setWidth] = useState(window.innerWidth);
  useEffect(() => {
    const onResize = () => setWidth(window.innerWidth);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return width;
}

export function useBreakpoint() {
  const width = useWindowWidth();
  return {
    isMobile: width < MOBILE_MAX,
    isTablet: width >= MOBILE_MAX && width < TABLET_MAX,
  };
}
