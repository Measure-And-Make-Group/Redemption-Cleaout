"use client";

/**
 * First-touch lead attribution. Captures where a visitor came from (UTM tags,
 * Google Ads click ID, referrer, landing page) once per browser session so the
 * estimate form can tell Dante which channel produced the lead — Google
 * profile, Google Ads, Instagram, a city page, etc.
 *
 * Stored in sessionStorage only, never sent anywhere except with a request the
 * visitor chooses to submit. Every storage call is guarded: some browsers
 * throw on sessionStorage access.
 */

const KEY = "redemption-attribution";
const PARAMS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "gclid",
  "gbraid",
  "wbraid",
] as const;

export type Attribution = Partial<Record<(typeof PARAMS)[number], string>> & {
  landing_page?: string;
  referrer?: string;
};

export function captureAttribution(): void {
  if (typeof window === "undefined") return;
  try {
    if (window.sessionStorage.getItem(KEY)) return;
    const url = new URL(window.location.href);
    const data: Attribution = { landing_page: url.pathname };
    for (const param of PARAMS) {
      const value = url.searchParams.get(param);
      if (value) data[param] = value.slice(0, 200);
    }
    if (document.referrer && !document.referrer.startsWith(window.location.origin)) {
      data.referrer = document.referrer.slice(0, 300);
    }
    window.sessionStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Storage unavailable — attribution is a nice-to-have, never a blocker.
  }
}

export function readAttribution(): Attribution {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Attribution) : {};
  } catch {
    return {};
  }
}

/** A short human-readable source line for the lead email. */
export function describeSource(a: Attribution): string {
  if (a.gclid || a.gbraid || a.wbraid) return "Google Ads";
  if (a.utm_source) {
    return [a.utm_source, a.utm_medium, a.utm_campaign].filter(Boolean).join(" / ");
  }
  if (a.referrer) {
    try {
      const host = new URL(a.referrer).hostname.replace(/^www\./, "");
      if (host.includes("google.")) return "Google search or Maps";
      if (host.includes("instagram.")) return "Instagram";
      if (host.includes("facebook.")) return "Facebook";
      return host;
    } catch {
      return "Referral";
    }
  }
  return "Direct / unknown";
}
