import type { Metadata } from "next";
import { PageHero } from "@/components/sections/PageHero";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { CallFirst } from "@/components/CallFirst";
import { EstimateRequestForm } from "@/components/EstimateRequestForm";
import { StructuredData } from "@/components/StructuredData";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/seo";
import { formatEmailHref } from "@/content/business";

export const metadata: Metadata = pageMetadata({
  title: "Get a Free Estimate",
  description:
    "Get a free cleanout or demolition estimate from Redemption Cleanout Services. Send photos or call or text (248) 321-9609. Serving Metro Detroit.",
  path: "/request-walkthrough",
});

const breadcrumbs = [
  { name: "Home", href: "/" },
  { name: "Get a Free Estimate", href: "/request-walkthrough" },
];

export default function RequestWalkthroughPage() {
  return (
    <>
      <StructuredData
        data={breadcrumbJsonLd(
          breadcrumbs.map(({ name, href }) => ({ name, path: href })),
        )}
      />
      <Breadcrumbs items={breadcrumbs} />

      <PageHero
        title="Get a free estimate"
        description="The fastest way is to call Dante. Share a few photos and tell us what needs to go. We’ll give you an estimate by phone and confirm the price in writing after an on-site walkthrough."
      >
        <CallFirst location="estimate_hero" tone="dark" />
      </PageHero>

      <section className="py-section">
        <div className="container-page grid gap-9 lg:grid-cols-[7fr_5fr] lg:gap-14">
          <div>
            <div className="frame-double mb-12">
              <div className="bg-warm-concrete p-6 sm:p-8">
                <p className="eyebrow-plain text-steel-gray">Fastest</p>
                <h2 className="mt-2 text-section font-bold text-heritage-black">
                  Call Dante now
                </h2>
                <p className="mt-3 max-w-measure text-body-base text-steel-gray">
                  Talk it through and get a ballpark on the same call. Or text a few
                  photos and the property&apos;s city.
                </p>
                <div className="mt-6">
                  <CallFirst location="estimate_call_card" />
                </div>
              </div>
            </div>
            <h2 className="mb-2 text-section font-bold text-heritage-black">
              Can&apos;t call right now?
            </h2>
            <p className="mb-5 text-body-base text-steel-gray">
              Send a request and Dante will call you back.
            </p>
            <EstimateRequestForm />
            <p className="mt-5 text-body-base text-steel-gray">
              Prefer email?{" "}
              <a
                href={formatEmailHref()}
                className="font-semibold underline underline-offset-4"
              >
                Email your photos and project details
              </a>
              .
            </p>
          </div>

          <div className="border-t-2 border-redemption-red pt-6">
            <h2 className="font-display text-2xl font-bold text-heritage-black">
              What to share
            </h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-body-base text-steel-gray">
              <li>The city where the property is located.</li>
              <li>Photos of the rooms, items, or structure that need clearing.</li>
              <li>Any deadline, tight access, or belongings you want set aside.</li>
            </ul>
            <p className="mt-6 text-body-base text-steel-gray">
              The estimate is free, and you can decide whether to book after you receive
              your quote.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
