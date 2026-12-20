"use client";

import Script from "next/script";
import { useEffect, useState } from "react";
import {
  googleAdsInitScript,
  hasAnalyticsConsent,
  installPhoneLinkTracking,
} from "@/lib/analytics";
import {
  business,
  gaMeasurementId,
  googleAdsId,
  googleAdsWebsiteCallLabel,
  gtmContainerId,
} from "@/content/business";

const CONSENT_SIGNALS = ["ad_storage", "ad_user_data", "ad_personalization", "analytics_storage"];

function consentState(granted: boolean): Record<string, "granted" | "denied"> {
  const value = granted ? "granted" : "denied";
  return Object.fromEntries(CONSENT_SIGNALS.map((signal) => [signal, value]));
}

export function Analytics() {
  const [consentGranted, setConsentGranted] = useState(false);

  useEffect(() => {
    // localStorage isn't available during SSR, so consent must be read
    // after mount rather than in a lazy useState initializer.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setConsentGranted(hasAnalyticsConsent());

    function handleConsentChange() {
      const granted = hasAnalyticsConsent();
      setConsentGranted(granted);
      // Tell the already-loaded Google tag about the visitor's answer.
      window.gtag?.("consent", "update", consentState(granted));
    }

    window.addEventListener("redemption-consent-change", handleConsentChange);
    // Click to Call / Click to Text for every tel: and sms: link on the site.
    const removePhoneLinkTracking = installPhoneLinkTracking();
    return () => {
      window.removeEventListener("redemption-consent-change", handleConsentChange);
      removePhoneLinkTracking();
    };
  }, []);

  return (
    <>
      {googleAdsId && (
        // Google Ads tag in Consent Mode v2 (advanced). It loads for every
        // visitor. Defaults:
        // - A saved answer ("Accept" or "Decline") always wins, everywhere.
        // - No answer yet: "denied" in the EEA/UK/Switzerland (opt-in law),
        //   "granted" everywhere else (the Metro Detroit audience), until the
        //   visitor clicks Decline.
        // url_passthrough keeps the gclid on internal links when ad cookies
        // are denied, so a later lead can still be credited to the ad click.
        // allow_enhanced_conversions lets the lead conversion carry the
        // (hashed) email/phone set by setEnhancedConversionData().
        <>
          <Script
            id="gads-init"
            strategy="afterInteractive"
          >
            {googleAdsInitScript({
              googleAdsId,
              websiteCallLabel: googleAdsWebsiteCallLabel,
              phoneConversionNumber: business.phoneDisplay,
            })}
          </Script>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${googleAdsId}`}
            strategy="afterInteractive"
          />
        </>
      )}
      {consentGranted && gtmContainerId && (
        // Google's standard container snippet, injected only after consent.
        // The <noscript> iframe from Google's install instructions is
        // deliberately omitted: it only runs for visitors with JavaScript off,
        // who can never have accepted the consent banner.
        <Script id="gtm-init" strategy="afterInteractive">
          {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','${gtmContainerId}');`}
        </Script>
      )}
      {consentGranted && gaMeasurementId && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${gaMeasurementId}`}
            strategy="afterInteractive"
          />
          <Script id="ga-init" strategy="afterInteractive">
            {`
              window.dataLayer = window.dataLayer || [];
              window.gtag = window.gtag || function(){window.dataLayer.push(arguments);};
              window.gtag('js', new Date());
              window.gtag('config', '${gaMeasurementId}', { anonymize_ip: true });
            `}
          </Script>
        </>
      )}
    </>
  );
}
