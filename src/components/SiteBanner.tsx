import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import * as db from "../lib/db";
import type { MockOlympiad } from "../lib/types";
import { olympiadPhase } from "../lib/mockOlympiadStatus";
import { useServerNow } from "../hooks/useServerNow";
import FormattedText from "./FormattedText";

const OPEN_OLYMPIAD_MESSAGE = "The olympiad has started, click to participate";

export default function SiteBanner() {
  const [message, setMessage] = useState("");
  const [linkUrl, setLinkUrl] = useState<string | null>(null);
  const [enabled, setEnabled] = useState(false);
  const [olympiads, setOlympiads] = useState<MockOlympiad[]>([]);
  // Re-derived every 15s, against the server's clock rather than the
  // visitor's device clock, so the banner flips itself from the
  // scheduled announcement to "the olympiad has started" the moment a
  // category opens, without needing a page reload.
  const now = useServerNow(15000);

  useEffect(() => {
    db.getSiteBanner()
      .then((b) => {
        setMessage(b.message);
        setLinkUrl(b.linkUrl);
        setEnabled(b.enabled && b.message.trim() !== "");
      })
      .catch(() => {});
    // Published-only (anon RLS), so this is safe to fetch unconditionally
    // just to decide whether to flip the banner text once any category
    // opens — not shown at all unless the banner above is also enabled.
    db.getMockOlympiads()
      .then(setOlympiads)
      .catch(() => {});
  }, []);

  // Lets global.css push the navbar (and every sticky/viewport-height
  // calc that reads --navbar-h) down by exactly the banner's height
  // only while it's actually showing — see the "Site banner" section
  // of global.css.
  useEffect(() => {
    document.documentElement.classList.toggle("has-site-banner", enabled);
    return () => document.documentElement.classList.remove("has-site-banner");
  }, [enabled]);

  if (!enabled) return null;

  // Unlisted categories are organiser test runs: they never announce
  // anything to the public.
  const anyOpen = olympiads.some((o) => !o.unlisted && olympiadPhase(o, now) === "open");
  const displayMessage = anyOpen ? OPEN_OLYMPIAD_MESSAGE : message;
  const displayLink = anyOpen ? "/mock-olympiad" : linkUrl;

  const content = (
    <div className="site-banner-track">
      <span><FormattedText text={displayMessage} inline allowLinks={false} /></span>
      <span aria-hidden="true"><FormattedText text={displayMessage} inline allowLinks={false} /></span>
    </div>
  );

  return (
    <div className="site-banner" role="region" aria-label="Site announcement">
      {displayLink ? (
        displayLink.startsWith("/") ? (
          <Link className="site-banner-link" to={displayLink}>
            {content}
          </Link>
        ) : (
          <a className="site-banner-link" href={displayLink}>
            {content}
          </a>
        )
      ) : (
        content
      )}
    </div>
  );
}
