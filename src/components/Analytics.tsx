"use client";

import Script from "next/script";
import { useEffect, useState } from "react";
import { CONSENT_KEY, hasAnalyticsConsent } from "@/lib/analytics";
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
    return () => window.removeEventListener("redemption-consent-change", handleConsentChange);
  }, []);

  return (
    <>
      {googleAdsId && (
        // Google Ads tag in Consent Mode (advanced). It loads for every
        // visitor, but until they click "Accept" every consent signal is
        // "denied": no cookies are set and no ad identifiers are sent, only
        // cookieless conversion pings Google uses for modeled conversions.
        // Without this, leads from visitors who never answered the banner
        // were invisible to Google Ads.
        <>
          <Script
            id="gads-init"
            strategy="afterInteractive"
          >{`window.dataLayer = window.dataLayer || [];
window.gtag = window.gtag || function(){window.dataLayer.push(arguments);};
var granted = false;
try { granted = window.localStorage.getItem('${CONSENT_KEY}') === 'granted'; } catch (e) {}
var v = granted ? 'granted' : 'denied';
window.gtag('consent', 'default', { ad_storage: v, ad_user_data: v, ad_personalization: v, analytics_storage: v, wait_for_update: 500 });
window.gtag('js', new Date());
window.gtag('config', '${googleAdsId}');
window.gtag('config', '${googleAdsId}/${googleAdsWebsiteCallLabel}', { phone_conversion_number: '${business.phoneDisplay}' });`}</Script>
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
