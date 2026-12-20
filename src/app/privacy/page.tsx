import type { Metadata } from "next";
import { PageHero } from "@/components/sections/PageHero";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { StructuredData } from "@/components/StructuredData";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { business, siteUrl } from "@/content/business";

export const metadata: Metadata = pageMetadata({
  title: "Privacy Policy",
  description: "Privacy policy for Redemption Cleanout Services.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <>
      <StructuredData data={breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Privacy Policy", path: "/privacy" }])} />
      <Breadcrumbs items={[{ name: "Home", href: "/" }, { name: "Privacy Policy", href: "/privacy" }]} />
      <PageHero eyebrow="Legal" title="Privacy Policy" variant="light" />
      <article className="container-page max-w-measure-lg space-y-6 py-section text-body-base text-steel-gray">
        <p>
          This policy describes how {business.name} ({siteUrl}) handles information
          collected through this website.
        </p>

        <h2 className="mt-10 font-display text-xl font-semibold text-heritage-black">Information We Collect</h2>
        <p>
          This website does not operate its own lead-storage database. When you
          submit our estimate request form, the details you enter (name, phone,
          optional email, property city, the service you need, your timeline, and
          any notes) are sent by email to Redemption so we can reply about your
          project, along with how you found the site (for example, a Google search
          or an ad campaign). We do not store form submissions on our website
          server, and we only use this information to respond to your request.
        </p>

        <h2 className="mt-10 font-display text-xl font-semibold text-heritage-black">Analytics</h2>
        <p>
          With your consent, we use Google Analytics to understand how visitors use
          this site. Google Analytics only loads after you choose &ldquo;Accept,&rdquo;
          and analytics data does not include form contents, names, phone numbers,
          email addresses, or uploaded images.
        </p>

        <h2 className="mt-10 font-display text-xl font-semibold text-heritage-black">Google Ads Conversion Measurement</h2>
        <p>
          We advertise with Google Ads and use Google&apos;s conversion tag to learn
          which ads lead to a call, a text, or an estimate request. When you tap a
          call or text link, or when an estimate request is successfully delivered,
          the tag tells Google Ads that the action happened. It may set cookies and
          may keep an ad click identifier in our page links so the action can be
          credited to the ad you clicked.
        </p>
        <p>
          When an estimate request is delivered, the tag also sends the email
          address and phone number you entered to Google in hashed (scrambled) form,
          a Google feature called Enhanced Conversions. Google uses it only to match
          the request to an ad interaction and report results to us; we never
          receive anything back that identifies you. Google handles this data under
          its own privacy policy.
        </p>
        <p>
          You can turn this off at any time by choosing &ldquo;Decline&rdquo; on the
          consent banner; to change an earlier answer, clear this site&apos;s data in
          your browser and the banner will appear again. Visitors in the European
          Economic Area, the United Kingdom, and Switzerland are not measured unless
          they choose &ldquo;Accept.&rdquo; You can also manage Google ad settings at
          adssettings.google.com.
        </p>

        <h2 className="mt-10 font-display text-xl font-semibold text-heritage-black">Third-Party Services</h2>
        <p>
          Estimate requests are delivered to us by email through FormSubmit
          (formsubmit.co), a third-party form-delivery service, under its own
          privacy policy. Google Ads and Google Analytics are provided by Google
          under Google&apos;s privacy policy. We do not sell your information.
        </p>

        <h2 className="mt-10 font-display text-xl font-semibold text-heritage-black">Contact</h2>
        <p>
          Questions about this policy can be directed to us by phone or text at{" "}
          {business.phoneDisplay}.
        </p>
      </article>
    </>
  );
}
