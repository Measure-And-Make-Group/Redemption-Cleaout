# Leads setup — estimate form

Replaces the earlier Jobber plan (Redemption doesn't use Jobber). The estimate
form on `/request-walkthrough` emails each request to Dante. Nothing is stored
on this site's server.

## How it works

- `src/components/EstimateRequestForm.tsx` validates the request
  (`estimateRequestSchema` in `src/lib/validation.ts`) and posts it to
  `leadFormEndpoint` (`src/content/business.ts`).
- Default endpoint: **FormSubmit** (free, no account):
  `https://formsubmit.co/ajax/Dante@redemptioncleanoutservices.com`.
- Each email includes name, phone, optional email, property city, service,
  timeline, notes, and **how they found us** (Google Ads, Google search/Maps,
  Instagram, a UTM campaign, or direct), plus the landing page. Source comes
  from `src/lib/attribution.ts`, captured once per session.
- Spam: hidden honeypot field (`_honey`). FormSubmit's captcha page is off so
  the form stays one step.
- The form never shows success unless FormSubmit returns `success: "true"`.
  Call and text links are visible at every step.

## One-time activation (required before leads arrive)

1. After the site deploys, submit one test request from the live site.
2. FormSubmit emails **Dante@redemptioncleanoutservices.com** an
   "Activate Form" message. Dante (or whoever reads that inbox) clicks
   **Activate**. Until then, requests are held, not delivered.
3. Optional, recommended: the activation email gives a random alias
   (e.g. `https://formsubmit.co/ajax/abc123...`). Set it in Vercel as
   `NEXT_PUBLIC_LEAD_FORM_ENDPOINT` (Production + Preview) and redeploy, so
   Dante's address isn't in the page source.

Check the inbox's spam folder for the first few leads and mark them "not spam".

## Measuring leads (Google Ads / GA4)

The form fires `generate_lead` (with `service` and `source`) after a confirmed
send. With consent granted, it goes to `gtag` if GA4 is configured, otherwise
to the GTM `dataLayer` (container `GTM-N5TDNDFQ`).

In GTM: Trigger → Custom Event → `generate_lead` → attach the Google Ads
conversion tag (and a GA4 event tag). Make this the primary Ads conversion,
alongside calls from ads.

## Later

When MMG Systems (the CRM) is ready, point `NEXT_PUBLIC_LEAD_FORM_ENDPOINT` at
its intake endpoint instead. The form's JSON payload stays the same.
