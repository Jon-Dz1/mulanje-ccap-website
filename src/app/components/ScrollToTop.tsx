import { useLayoutEffect } from "react";
import { useLocation } from "react-router";

export default function ScrollToTop() {
  const location = useLocation();

  useLayoutEffect(() => {
    if (location.hash) {
      let targetId = location.hash.slice(1);
      try {
        targetId = decodeURIComponent(targetId);
      } catch {
        // Fall back to the raw fragment when the URL contains malformed encoding.
      }
      const target = document.getElementById(targetId);
      if (target) {
        target.scrollIntoView();
        return;
      }
      window.scrollTo(0, 0);
      return;
    }
    window.scrollTo(0, 0);
  }, [location.key, location.hash]);

  return null;
}
