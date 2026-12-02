"use client";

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
    gtag?: (command: "event", eventName: string, params?: Record<string, unknown>) => void;
    dataLayer?: Record<string, unknown>[];
  }
}

/**
 * Sends to GA4 (gtag) and to Google Tag Manager's dataLayer. Both only exist
 * after the visitor accepts the consent banner, so nothing is sent before
 * consent. `generate_lead` is the event to use as the Google Ads conversion
 * trigger in GTM (see ANALYTICS.md).
 */
export function trackEvent(event: AnalyticsEvent): void {
  if (typeof window === "undefined") return;
  const params = ("params" in event ? event.params : undefined) as
    | Record<string, unknown>
    | undefined;
  if (typeof window.gtag === "function") {
    window.gtag("event", event.name, params);
  } else if (Array.isArray(window.dataLayer)) {
    window.dataLayer.push({ event: event.name, ...params });
  }
}
