# Analytics

## Stack

- **GA4** via `src/components/Analytics.tsx`, gated behind visitor consent
  (`src/components/ConsentBanner.tsx`). The GA script tags never load until
  a visitor clicks "Accept."
- **Google Tag Manager** — container `GTM-N5TDNDFQ`, injected by
  `Analytics.tsx` after consent, same gate as GA4. Google's `<noscript>`
  iframe is intentionally not installed (it would run for visitors who can
  never have consented). If GA4 is also configured inside the container,
  remove the direct GA4 tag above or one of the two, or pageviews will be
  counted twice. Consent-gated means the GTM Test/Preview tools only see the
  container after you accept the banner.
- **Search Console** — not wired into the codebase; verify the domain and
  submit `https://redemptioncleanoutservices.com/sitemap.xml` manually
  after launch (see `DEPLOYMENT.md`).
- **Google Ads conversion tracking** — the Google Ads tag (`AW-18532058947`,
  `googleAdsId` in `src/content/business.ts`) loads for every visitor in
  **Consent Mode (advanced)**. Until the visitor clicks "Accept", all four
  consent signals (`ad_storage`, `ad_user_data`, `ad_personalization`,
  `analytics_storage`) are `denied`: no cookies, no ad identifiers, only
  cookieless conversion pings that Google uses for modeled conversions.
  Accepting sends `gtag('consent','update', …granted)`. Before this, the tag
  was missing entirely and Google Ads reported every website conversion as
  "never received data."
  - Conversions fire from `trackEvent()` for `generate_lead`, `click_call`
    and `click_text` (labels in `googleAdsConversionLabels`).
  - "Website - Calls from site" uses a Google forwarding number
    (`googleAdsWebsiteCallLabel`, `phone_conversion_number`): visitors who
    arrived from an ad may see a Google number that forwards to Dante, so
    60s+ calls are counted.
  - Don't also add Google Ads conversion tags inside GTM for these events, or
    conversions will be counted twice.
- **Call tracking** — not implemented. If a call-tracking number/service is
  adopted later, swap `business.phoneDisplay`/`phoneHref` in
  `src/content/business.ts` for the tracking number so every `tel:`/`sms:`
  link across the site updates from one place.
- **UTM / click-ID persistence** — implemented. `src/lib/attribution.ts`
  captures `utm_*`, `gclid`/`gbraid`/`wbraid`, the external referrer and the
  landing page once per session (sessionStorage), and the estimate form
  includes a "How they found us" line in every lead email.
- **Lead conversion** — `generate_lead` fires after a confirmed form send. Use
  it as the Google Ads conversion trigger in GTM. See `LEADS_SETUP.md`.

## Event catalog

Every event is defined in `src/lib/analytics.ts` as a typed union — this is
the single source of truth; do not fire an ad-hoc `gtag` call anywhere else
in the codebase.

| Event | Fires when | File |
|---|---|---|
| `click_call` | A call link/button is clicked | Header, MobileActionBar, CallToAction, EstimateRequestForm |
| `click_text` | A text link/button is clicked | MobileActionBar, CallToAction |
| `click_request_walkthrough` | A "Get a Free Estimate" CTA is clicked | Header, MobileActionBar, CallToAction |
| `estimate_form_start` | First focus inside the estimate form | EstimateRequestForm |
| `generate_lead` | Estimate request confirmed delivered (params: `service`, `source`) | EstimateRequestForm |
| `estimate_form_error` | Delivery failed; visitor shown call/text | EstimateRequestForm |
| `view_service` | Reserved for a service page view — not yet fired automatically to avoid double-counting with GA4's own pageview | — |
| `click_leave_review` | The "Leave a Google Review" button is clicked | ReviewSection (fires once `NEXT_PUBLIC_GOOGLE_REVIEW_URL` is set) |
| `click_google_reviews` | The "See the Google listing" link is clicked | ReviewSection (fires once `NEXT_PUBLIC_GOOGLE_BUSINESS_URL` is set) |
| `download_guide` | Reserved for a future downloadable PDF guide | — |

`click_leave_review` is the one to watch once the Google Business Profile is
live — it measures whether the site actually feeds the review engine, which is
the stated plan for building review volume.

`view_service` and `download_guide` are defined but not yet fired, because the
underlying content doesn't exist yet — wire them up when it ships, using the
same `trackEvent()` helper. (`click_professional_partner` and `view_project`
were removed when the who-we-serve pages and per-project pages were retired.)

## Privacy rule

**Never** pass form field values, names, phone numbers, email addresses,
physical addresses, or uploaded-image data as event parameters. Every
`params` object in `AnalyticsEvent` (see `src/lib/analytics.ts`) is
restricted to non-PII context like `location` or `service` — keep it that
way when adding new events.
