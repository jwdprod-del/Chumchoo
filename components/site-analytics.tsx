"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";
import { useEffect, useState } from "react";
import { navigation, legalLinks } from "../lib/site";
import { analyticsAllowed, cookieChoiceEvent } from "./cookies";

const publicPages = new Set<string>(["/", ...navigation.map(([, path]) => path), ...legalLinks.map(([, path]) => path)]);

function beforeSend(event: BeforeSendEvent) {
  if (!analyticsAllowed()) return null;
  const url = new URL(event.url, window.location.origin);
  if (!publicPages.has(url.pathname) && !url.pathname.startsWith("/guides/")) return null;
  return { ...event, url: url.origin + url.pathname };
}

export function SiteAnalytics() {
  const [allowed, setAllowed] = useState(false);
  useEffect(() => {
    const update = () => setAllowed(analyticsAllowed());
    window.addEventListener(cookieChoiceEvent, update);
    update();
    return () => window.removeEventListener(cookieChoiceEvent, update);
  }, []);
  return allowed ? <Analytics beforeSend={beforeSend}/> : null;
}
