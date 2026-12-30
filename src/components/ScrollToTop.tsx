import { useEffect } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

/**
 * Starts every newly opened page at the top. Without this, a link
 * clicked halfway down one page (e.g. "past papers" in the home page's
 * Competitions section) opens the next page at the same scroll depth.
 * Back/forward (POP) is left alone, and in-page #anchors still work.
 */
export default function ScrollToTop() {
  const { pathname, hash } = useLocation();
  const navigationType = useNavigationType();

  useEffect(() => {
    if (navigationType === "POP" || hash) return;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname, hash, navigationType]);

  return null;
}
