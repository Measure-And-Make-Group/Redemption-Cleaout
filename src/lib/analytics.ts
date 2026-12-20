"use client";

import { googleAdsConversionLabels, googleAdsId } from "@/content/business";

/**
 * Typed analytics event helper. Every event here must be free of PII —
 * never pass form field values, names, phone numbers, emails, addresses,
 * or uploaded-image data as event parameters. The one, deliberate exception
 * is `setEnhancedConversionData()` below, which hands Google Ads the lead's
 * own email/phone for Enhanced Conversions (gtag hashes them before sending).
 * See ANALYTICS.md for the full event catalog.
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
 * Regions where consent must be opt-in: the EU/EEA, the UK and Switzerland.
 * Visitors there start with every signal "denied" until they click Accept.
 * Everywhere else (this site's audience is Metro Detroit) starts "granted"
 * until the visitor clicks Decline. ISO 3166-1 alpha-2 codes, as gtag expects.
 */
export const OPT_IN_CONSENT_REGIONS = [
  // EU member states
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE",
  "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE",
  // Rest of the EEA, plus the UK and Switzerland
  "IS", "LI", "NO", "GB", "CH",
] as const;

/**
 * The inline script that boots the Google Ads tag (rendered by Analytics.tsx
 * before gtag.js loads). Kept here as a pure string builder so it can be
 * unit-tested. Consent Mode v2 defaults:
 *
 * - A saved answer ("Accept" or "Decline") always wins, in every region.
 * - No answer yet: "denied" in OPT_IN_CONSENT_REGIONS, "granted" elsewhere.
 *   The region-specific default must be issued first; gtag applies the most
 *   specific matching default.
 *
 * url_passthrough keeps the gclid on internal links when ad cookies are
 * denied, so a lead can still be credited to the ad click.
 * allow_enhanced_conversions lets the lead conversion carry the hashed
 * email/phone set by setEnhancedConversionData().
 */
export function googleAdsInitScript(options: {
  googleAdsId: string;
  websiteCallLabel: string;
  phoneConversionNumber: string;
}): string {
  const { googleAdsId: id, websiteCallLabel, phoneConversionNumber } = options;
  return `window.dataLayer = window.dataLayer || [];
window.gtag = window.gtag || function(){window.dataLayer.push(arguments);};
(function(){
var saved = null;
try { saved = window.localStorage.getItem(${JSON.stringify(CONSENT_KEY)}); } catch (e) {}
function consent(v) { return { ad_storage: v, ad_user_data: v, ad_personalization: v, analytics_storage: v, wait_for_update: 500 }; }
if (saved === 'granted' || saved === 'denied') {
  window.gtag('consent', 'default', consent(saved));
} else {
  var optIn = consent('denied');
  optIn.region = ${JSON.stringify(OPT_IN_CONSENT_REGIONS)};
  window.gtag('consent', 'default', optIn);
  window.gtag('consent', 'default', consent('granted'));
}
window.gtag('set', 'url_passthrough', true);
window.gtag('js', new Date());
window.gtag('config', ${JSON.stringify(id)}, { allow_enhanced_conversions: true });
window.gtag('config', ${JSON.stringify(`${id}/${websiteCallLabel}`)}, { phone_conversion_number: ${JSON.stringify(phoneConversionNumber)} });
})();`;
}

/** True only when the visitor explicitly clicked "Decline". */
export function hasDeclinedConsent(): boolean {
  try {
    return window.localStorage.getItem(CONSENT_KEY) === "denied";
  } catch {
    return false;
  }
}

/**
 * Sends an event to every configured destination:
 *
 * - gtag (`window.gtag`): the Google Ads tag is always loaded, in Consent
 *   Mode v2 (see googleAdsInitScript), so this exists for every visitor. GA4
 *   only receives it once the visitor has accepted, because GA4 is only
 *   configured then.
 * - Google Ads conversions: lead form, call and text clicks also fire the
 *   matching conversion. Where consent is denied (EEA/UK/CH until Accept, or
 *   anyone who clicked Decline) this is a cookieless ping.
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

/** Normalizes a US phone number to E.164 (+1XXXXXXXXXX), or "" if it isn't one. */
export function toE164UsPhone(value: string): string {
  const digits = value.replace(/\D/g, "");
  if (digits.length === 10) return `+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `+${digits}`;
  return "";
}

/**
 * Google Ads Enhanced Conversions: attaches the lead's own email and phone to
 * the next conversion. gtag normalizes and SHA-256 hashes these in the browser
 * before anything is sent. Call this only after the lead was confirmed
 * delivered, immediately before `trackEvent({ name: "generate_lead" })`.
 *
 * Skipped when the visitor clicked "Decline" (ad_user_data is denied then, so
 * Google would discard it anyway — this way it never leaves the page).
 */
export function setEnhancedConversionData(data: { email?: string; phone?: string }): void {
  if (typeof window === "undefined" || typeof window.gtag !== "function") return;
  if (hasDeclinedConsent()) return;
  const userData: Record<string, string> = {};
  const email = data.email?.trim().toLowerCase();
  if (email) userData.email = email;
  const phone = data.phone ? toE164UsPhone(data.phone) : "";
  if (phone) userData.phone_number = phone;
  if (Object.keys(userData).length === 0) return;
  window.gtag("set", "user_data", userData);
}

const PHONE_LINK_SELECTOR = 'a[href^="tel:" i], a[href^="sms:" i]';

/**
 * Where on the page a call/text link sits, for the `location` param. Uses the
 * nearest `data-track-location` if a component sets one, else the landmark it
 * sits in (header, footer, nav, main), else the page path.
 */
function linkLocation(link: Element): string {
  const tagged = link.closest<HTMLElement>("[data-track-location]");
  if (tagged?.dataset.trackLocation) return tagged.dataset.trackLocation;
  const landmark = link.closest("header, footer, nav, main");
  if (landmark) return landmark.tagName.toLowerCase();
  return window.location.pathname || "page";
}

/**
 * One site-wide listener that fires Click to Call / Click to Text for every
 * `tel:` and `sms:` link — footer, contact page, hero, service pages, header
 * menu, error pages, form success, and any link added later. Components must
 * NOT also call `trackEvent` for these clicks, or conversions double-count.
 *
 * Returns a function that removes the listener.
 */
export function installPhoneLinkTracking(root: Document = document): () => void {
  function handleClick(event: Event) {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const link = target.closest(PHONE_LINK_SELECTOR);
    if (!link) return;
    const href = (link.getAttribute("href") ?? "").trim().toLowerCase();
    const location = linkLocation(link);
    if (href.startsWith("tel:")) trackEvent({ name: "click_call", params: { location } });
    else if (href.startsWith("sms:")) trackEvent({ name: "click_text", params: { location } });
  }
  // Capture phase, so a component that stops propagation can't hide a click.
  root.addEventListener("click", handleClick, true);
  return () => root.removeEventListener("click", handleClick, true);
}
