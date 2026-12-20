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
  **Consent Mode v2 (advanced)**. The boot script is `googleAdsInitScript()` in
  `src/lib/analytics.ts`, rendered by `src/components/Analytics.tsx`.
  - **Consent defaults.** A saved banner answer always wins, everywhere
    ("Decline" ⇒ all four signals `denied`). With no answer yet, the EU/EEA,
    UK and Switzerland (`OPT_IN_CONSENT_REGIONS`) default to `denied`; every
    other region — i.e. the Metro Detroit audience — defaults to `granted`.
    Clicking a banner button sends `gtag('consent','update', …)`. GA4 and GTM
    are unchanged: they still load only after "Accept".
  - **`url_passthrough`** is on, so the `gclid` survives internal navigation
    when ad cookies are denied.
  - **Conversion actions** (labels in `googleAdsConversionLabels`, keyed by the
    site event that fires them via `trackEvent()`):

    | Conversion action | `send_to` | Fired by |
    |---|---|---|
    | Lead Form Submit | `AW-18532058947/-NKtCL_rl8gdEMOO44RF` | `generate_lead`, only after FormSubmit confirms delivery |
    | Click to Call | `AW-18532058947/O-_LCLrsl8gdEMOO44RF` | any `tel:` link click (site-wide listener) |
    | Click to Text | `AW-18532058947/P4D3CL3sl8gdEMOO44RF` | any `sms:` link click (site-wide listener) |

  - **Site-wide call/text listener.** `installPhoneLinkTracking()` (installed by
    `Analytics.tsx`, and by `global-error.tsx`, which replaces the layout)
    listens for clicks on every `a[href^="tel:"]` / `a[href^="sms:"]`: footer,
    contact page, hero, service pages, header (desktop + mobile menu), error
    pages, the estimate form and its success screen, and any link added later.
    **Do not add `onClick` conversion handlers to call/text links** — they would
    double-count. To label where a link sits, put `data-track-location="…"` on
    the link or a wrapper; otherwise the location is the enclosing landmark
    (`header`, `footer`, `nav`, `main`) or the page path.
  - **Enhanced Conversions.** After a confirmed delivery the estimate form calls
    `setEnhancedConversionData()` (`gtag('set','user_data',{email,
    phone_number})`, phone in E.164) and then fires `generate_lead`, so the
    Lead Form Submit conversion carries the hashed email/phone. The Ads tag is
    configured with `allow_enhanced_conversions: true`. Nothing is set if the
    visitor clicked "Decline". In Google Ads, turn on Enhanced Conversions for
    leads (Goals → Conversions → Settings) and choose "Google tag" as the method.
  - **CSP** (`next.config.mjs`) allows `www.googleadservices.com`,
    `www.google.com`, `google.com`, `googleads.g.doubleclick.net`,
    `stats.g.doubleclick.net`, `td.doubleclick.net`, `ad.doubleclick.net`
    (conversion pings to `/ccm/s/collect`) and `pagead2.googlesyndication.com`
    (page-view and conversion pings to `/ccm/collect` and `/pagead/conversion`) in `script-src`, `connect-src`,
    `img-src` and `frame-src` as needed, plus `www.gstatic.com` in `script-src`
    for website call metrics (`/wcm/loader.js`). Before this, conversion
    beacons to those hosts were blocked by the browser.
  - **Env var.** An unset, empty or whitespace `NEXT_PUBLIC_GOOGLE_ADS_ID`
    falls back to `AW-18532058947` (`resolveGoogleAdsId()`); a blank value in
    Vercel no longer switches the tag off.
  - "Website - Calls from site" uses a Google forwarding number
    (`googleAdsWebsiteCallLabel`, `phone_conversion_number`): visitors who
    arrived from an ad may see a Google number that forwards to Dante, so
    60s+ calls are counted.
  - Don't also add Google Ads conversion tags inside GTM for these events, or
    conversions will be counted twice.
  - The privacy policy (`src/app/privacy/page.tsx`) describes this measurement,
    including Enhanced Conversions; keep it in step with any change here.
- **Call tracking** — not implemented. If a call-tracking number/service is
  adopted later, swap `business.phoneDisplay`/`phoneHref` in
  `src/content/business.ts` for the tracking number so every `tel:`/`sms:`
  link across the site updates from one place.
- **UTM / click-ID persistence** — implemented. `src/lib/attribution.ts`
  captures `utm_*`, `gclid`/`gbraid`/`wbraid`, the external referrer and the
  landing page once per session (sessionStorage), and the estimate form
  includes a "How they found us" line in every lead email.
- **Lead conversion** — `generate_lead` fires after a confirmed form send and
  records the Lead Form Submit conversion directly (above); don't duplicate it
  as a Google Ads trigger in GTM. See `LEADS_SETUP.md`.

## Verifying Google Ads tracking (Tag Assistant)

Use a preview or production URL. **Do not submit test leads to the production
FormSubmit endpoint** — they email Dante and count as real conversions. To test
the form, use a preview deployment with `NEXT_PUBLIC_LEAD_FORM_ENDPOINT`
pointed at a test inbox, or stop at the network request.

1. Open https://tagassistant.google.com, click **Add domain**, enter the site
   URL and **Connect**. The site opens in a new tab with the debugger attached.
2. In the Tag Assistant tab, select the **AW-18532058947** tag. On the first
   event (**Consent**) the *Consent* tab should show, for a US visitor with no
   saved answer, all four signals *Granted* by default (in the EEA/UK/CH:
   *Denied*). After clicking **Decline** on the banner and reloading, defaults
   should be *Denied*.
3. Check the **Container Loaded** / config event: `url_passthrough` = true and
   `allow_enhanced_conversions` = true.
4. Click a **Call** link (header, footer, hero, contact page — any of them; on
   desktop the browser may ask to open a phone app, cancel it). Exactly one
   `click_call` event and one **conversion** hit with
   `send_to: AW-18532058947/O-_LCLrsl8gdEMOO44RF` should appear. Repeat with a
   **Text** link: `click_text` + `…/P4D3CL3sl8gdEMOO44RF`.
5. On a preview build pointed at a test endpoint, submit the estimate form. After
   the "Request received" screen: a `set user_data` call, then `generate_lead`
   and one conversion with `send_to: AW-18532058947/-NKtCL_rl8gdEMOO44RF`, with
   *Enhanced conversions* data shown as present. A failed delivery must show
   none of these.
6. In Chrome DevTools → Console, confirm there are **no** "Refused to load /
   connect … Content Security Policy" errors for googleadservices.com,
   google.com or doubleclick.net hosts. In the Network tab, filter on
   `googleadservices` / `doubleclick` and confirm the conversion requests
   return 200/204/302.
7. In Google Ads → Goals → Conversions, each action's status moves from
   "No recent conversions" to "Recording conversions" within ~24 hours, and the
   Enhanced Conversions diagnostics page reports a match rate after a few days.

## Event catalog

Every event is defined in `src/lib/analytics.ts` as a typed union — this is
the single source of truth; do not fire an ad-hoc `gtag` call anywhere else
in the codebase.

| Event | Fires when | File |
|---|---|---|
| `click_call` | Any `tel:` link is clicked (params: `location`) | Site-wide listener, `installPhoneLinkTracking()` in `src/lib/analytics.ts` |
| `click_text` | Any `sms:` link is clicked (params: `location`) | Site-wide listener, `installPhoneLinkTracking()` in `src/lib/analytics.ts` |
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

The single exception is Enhanced Conversions: `setEnhancedConversionData()`
passes the lead's own email and phone to `gtag('set','user_data', …)` after a
confirmed estimate request, never as event parameters, and never to GA4 or
the GTM dataLayer. gtag hashes them (SHA-256) before they leave the browser.
