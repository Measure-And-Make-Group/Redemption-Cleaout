/** @type {import('next').NextConfig} */
const isPreview = process.env.VERCEL_ENV === "preview";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
  },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      // Google Ads conversion tracking (gtag.js): the tag loads helper scripts
      // from googleadservices.com, google.com and googleads.g.doubleclick.net,
      // then reports conversions as beacons/pixels to those hosts plus
      // stats.g.doubleclick.net and td.doubleclick.net. Blocking any of them
      // silently drops conversions — Google Ads then shows "No recent
      // conversions" even though the site fires them. Website call metrics
      // load www.gstatic.com/wcm/loader.js, and conversion pings also go to
      // ad.doubleclick.net/ccm/s/collect and
      // pagead2.googlesyndication.com (/ccm/collect, /pagead/conversion).
      // See ANALYTICS.md.
      "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://*.google-analytics.com https://www.googleadservices.com https://www.google.com https://googleads.g.doubleclick.net https://www.gstatic.com",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      "img-src 'self' data: https: https://www.googleadservices.com https://www.google.com https://google.com https://googleads.g.doubleclick.net https://stats.g.doubleclick.net https://td.doubleclick.net https://ad.doubleclick.net https://pagead2.googlesyndication.com",
      "connect-src 'self' https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com https://www.googleadservices.com https://www.google.com https://google.com https://googleads.g.doubleclick.net https://stats.g.doubleclick.net https://td.doubleclick.net https://ad.doubleclick.net https://pagead2.googlesyndication.com https://formsubmit.co",
      "frame-src 'self' https://www.googletagmanager.com https://td.doubleclick.net https://www.google.com https://googleads.g.doubleclick.net",
      "form-action 'self' https://formsubmit.co",
      "base-uri 'self'",
      "object-src 'none'",
    ].join("; "),
  },
];

if (isPreview) {
  securityHeaders.push({ key: "X-Robots-Tag", value: "noindex, nofollow" });
}

/**
 * Permanent redirects for the URLs retired in the two-pillar restructure.
 *
 * Six standalone service pages folded into the cleanouts pillar, so each one
 * points at its equivalent section anchor rather than the page top; the
 * who-we-serve tree and the two Rochester city pages were removed outright.
 * These are 301s (permanent: true) — do not downgrade them to temporary, and
 * do not delete them: they are what carries the old pages' ranking signal to
 * the new ones, and external links to them still exist.
 */
const legacyRedirects = [
  // Retired service pages → the cleanouts pillar.
  ["/services/estate-cleanouts", "/services/full-property-cleanouts"],
  ["/services/commercial-cleanouts", "/services/full-property-cleanouts"],
  ["/services/foreclosure-cleanouts", "/services/full-property-cleanouts"],
  ["/services/hoarding-cleanouts", "/services/full-property-cleanouts"],
  ["/services/move-out-cleanouts", "/services/full-property-cleanouts"],
  ["/services/residential-junk-removal", "/services/full-property-cleanouts"],
  // Light demolition became the demolition pillar.
  ["/services/light-demolition", "/services/demolition"],
  // City pages replaced by county coverage.
  ["/service-areas/rochester-mi", "/service-areas/oakland-county-mi/rochester-mi"],
  [
    "/service-areas/rochester-hills-mi",
    "/service-areas/oakland-county-mi/rochester-hills-mi",
  ],
  // Audience pages folded into the cleanouts pillar.
  ["/who-we-serve", "/services/full-property-cleanouts"],
  ["/who-we-serve/homeowners-and-families", "/services/full-property-cleanouts"],
  ["/who-we-serve/realtors", "/services/full-property-cleanouts"],
  ["/who-we-serve/estate-professionals", "/services/full-property-cleanouts"],
  ["/who-we-serve/property-managers", "/services/full-property-cleanouts"],
  ["/who-we-serve/investors", "/services/full-property-cleanouts"],
  ["/who-we-serve/commercial", "/services/full-property-cleanouts"],
];

/**
 * /review is the short link on Dante's digital card, QR codes and texts. It is
 * temporary (307) on purpose: the printed link stays the same if the Google
 * destination ever changes. Falls back to the listing, then our reviews page.
 */
const reviewDestination =
  process.env.NEXT_PUBLIC_GOOGLE_REVIEW_URL?.trim() ||
  process.env.NEXT_PUBLIC_GOOGLE_BUSINESS_URL?.trim() ||
  "/reviews";

const nextConfig = {
  reactStrictMode: true,
  images: {
    formats: ["image/avif", "image/webp"],
  },
  async redirects() {
    return [
      { source: "/review", destination: reviewDestination, permanent: false },
      ...legacyRedirects.map(([source, destination]) => ({
        source,
        destination,
        permanent: true,
      })),
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
