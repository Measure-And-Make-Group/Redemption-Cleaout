import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ShareCardButton } from "@/components/ShareCardButton";
import {
  business,
  formatEmailHref,
  formatPhoneSmsHref,
  formatPhoneTelHref,
} from "@/content/business";
import { absoluteUrl, pageMetadata } from "@/lib/seo";

/** Kept out of search so it never competes with the service pages. */
export const metadata: Metadata = pageMetadata({
  title: business.founderName,
  description: `Save Dante's number or leave a Google review. ${business.phoneDisplay}. Cleanouts, junk removal and demolition across Metro Detroit.`,
  path: "/dante",
  noIndex: true,
});

const quickLinks = [
  { label: "Call", href: formatPhoneTelHref() },
  { label: "Text", href: formatPhoneSmsHref() },
  { label: "Email", href: formatEmailHref() },
  { label: "Instagram", href: business.instagramUrl },
];

function ContactIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-7 w-7 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="square"
      aria-hidden="true"
    >
      <circle cx="10" cy="8" r="4" />
      <path d="M3 20c0-3.9 3.1-6 7-6s7 2.1 7 6M19 7v6M16 10h6" />
    </svg>
  );
}

function StarIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-7 w-7 shrink-0 text-redemption-red"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="m12 2 3 6.6 7.2.8-5.4 4.8 1.5 7.1L12 17.7l-6.3 3.6 1.5-7.1L1.8 9.4 9 8.6z" />
    </svg>
  );
}

/**
 * Dante's digital business card: redemptioncleanoutservices.com/dante.
 * Two jobs, two buttons: save his number, leave a Google review.
 */
export default function DanteCardPage() {
  return (
    <div className="card-page on-dark min-h-svh bg-heritage-black text-clean-white">
      <div className="card-intro" aria-hidden="true">
        <Image
          src="/images/brand/logo-header@4x.png"
          alt=""
          width={466}
          height={192}
          priority
        />
      </div>

      <article className="mx-auto flex min-h-svh w-full max-w-[480px] flex-col">
        <div className="relative">
          <Image
            src="/images/photos/card-dante-trailer.jpg"
            alt="Dante Terracciano, left, and a crew member in front of the Redemption Cleanout Services dump trailer."
            width={1180}
            height={715}
            priority
            sizes="(max-width: 480px) 100vw, 480px"
            className="aspect-[15/7] w-full object-cover object-top"
          />
          <div
            className="absolute inset-x-0 bottom-0 h-1 bg-redemption-red"
            aria-hidden="true"
          />
        </div>

        <div className="flex flex-1 flex-col px-6 pb-6 pt-6">
          <h1 className="text-[2.5rem] font-bold uppercase leading-none tracking-tight">
            {business.founderName}
          </h1>
          <p className="mt-3 text-lg font-semibold">Founder, {business.name}</p>
          <p className="mt-1 text-base text-clean-white/75">
            Cleanouts, junk removal and demolition across Metro Detroit
          </p>

          <div className="mt-6 flex flex-col gap-3">
            <a
              href="/dante/contact.vcf"
              className="flex min-h-[76px] items-center gap-4 bg-redemption-red px-5 py-3 transition-colors duration-micro hover:bg-restoration-red-dark"
            >
              <ContactIcon />
              <span>
                <span className="block font-display text-xl font-semibold">
                  Save my number
                </span>
                <span className="block text-base">{business.phoneDisplay}</span>
              </span>
            </a>
            <a
              href="/review"
              className="flex min-h-[76px] items-center gap-4 bg-clean-white px-5 py-3 text-heritage-black transition-colors duration-micro hover:bg-warm-concrete"
            >
              <StarIcon />
              <span>
                <span className="block font-display text-xl font-semibold">
                  Leave a Google review
                </span>
                <span className="block text-base text-steel-gray">
                  Tell people how we did
                </span>
              </span>
            </a>
          </div>

          <nav aria-label="Contact Dante" className="mt-3">
            <ul className="grid grid-cols-4 divide-x divide-clean-white/20 border border-clean-white/20">
              {quickLinks.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    className="flex min-h-[52px] items-center justify-center font-condensed text-base font-bold transition-colors duration-micro hover:bg-clean-white hover:text-heritage-black"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="mt-auto flex flex-wrap items-center justify-between gap-x-6 pt-5">
            <Link
              href="/"
              className="inline-flex min-h-[44px] items-center font-condensed text-base font-bold underline decoration-clean-white/40 underline-offset-4 hover:decoration-clean-white"
            >
              Visit our website
            </Link>
            <ShareCardButton
              url={absoluteUrl("/dante")}
              title={`${business.founderName}, ${business.name}`}
            />
          </div>
        </div>
      </article>
    </div>
  );
}
