"use client";

import { googleAdsConversionLabels, googleAdsId } from "@/content/business";

/**
 * Typed analytics event helper. Every call here must be free of PII —
 * never pass form field values, names, phone numbers, emails, addresses,
 * or uploaded-image data. See ANALYTICS.md for the full event catalog.
 */

export type AnalyticsEvent =
  | { name: "click_call"; params?: { location: string } }
  | { name: "click_text"; params?: { location: string } }
  | { name: "click_request_walkthrough"; params?: { location: string } }
  | { name: "estimate_form_start" }
  | { name: "generate_lead"; params: { service: string; source: string } }
  | { name: "estimate_form_error" }
  | { name: "view_service"; params: { service: string } }
  | { name: "click_google_reviews" }
  | { name: "click_leave_review" }
  | { name: "download_guide"; params: { guide: string } };

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}

export const CONSENT_KEY = "redemption-consent";

export function hasAnalyticsConsent(): boolean {
  try {
    return window.localStorage.getItem(CONSENT_KEY) === "granted";
  } catch {
    return false;
  }
}

/**
 * Sends an event to every configured destination:
 *
 * - gtag (`window.gtag`): the Google Ads tag is always loaded, in Consent Mode
 *   (see Analytics.tsx), so this exists for every visitor. GA4 only receives
 *   it once the visitor has accepted, because GA4 is only configured then.
 * - Google Ads conversions: lead form, call and text clicks also fire the
 *   matching conversion. Before consent this is a cookieless ping.
 * - Google Tag Manager's dataLayer: only after consent, matching GTM itself,
 *   which only loads after consent.
 */
export function trackEvent(event: AnalyticsEvent): void {
  if (typeof window === "undefined") return;
  const params = ("params" in event ? event.params : undefined) as
    | Record<string, unknown>
    | undefined;

  if (typeof window.gtag === "function") {
    window.gtag("event", event.name, params);

    const label =
      googleAdsConversionLabels[event.name as keyof typeof googleAdsConversionLabels];
    if (googleAdsId && label) {
      window.gtag("event", "conversion", { send_to: `${googleAdsId}/${label}` });
    }
  }

  if (Array.isArray(window.dataLayer) && hasAnalyticsConsent()) {
    window.dataLayer.push({ event: event.name, ...params });
  }
}
