import { business, googleBusinessUrl, siteUrl } from "@/content/business";
import { cities } from "@/content/cities";
import { faqs } from "@/content/faqs";
import { serviceAreas } from "@/content/serviceAreas";
import { services } from "@/content/services";

/**
 * /llms.txt — a plain-language summary for AI assistants and answer engines
 * (ChatGPT, Perplexity, Gemini, Claude, Google AI Overviews). Built from the
 * same typed content as the pages, so it can never drift from the site.
 * Spec: https://llmstxt.org
 */
export const dynamic = "force-static";

export function GET() {
  const lines: string[] = [
    `# ${business.name}`,
    "",
    `> Full property cleanouts, estate cleanouts, junk removal, and demolition across Metro Detroit, Michigan (${business.serviceRegionSummary}). Founded by ${business.founderName}, who brings 13 years of real-estate experience. Insured. Free estimates: photos first for a ballpark by phone, then a firm written quote after an on-site walkthrough.`,
    "",
    "## Contact",
    `- Call or text: ${business.phoneDisplay}`,
    `- Email: ${business.email}`,
    `- Free estimate request: ${siteUrl}/request-walkthrough`,
    `- Instagram: ${business.instagramUrl}`,
    ...(googleBusinessUrl
      ? [`- Google Business Profile and reviews: ${googleBusinessUrl}`]
      : []),
    "",
    "## Services",
    ...services.map(
      (s) => `- [${s.name}](${siteUrl}/services/${s.slug}): ${s.metaDescription}`,
    ),
    "",
    "## Service areas",
    ...serviceAreas.map((area) => {
      const areaCities = cities
        .filter((c) => c.countySlug === area.slug)
        .map((c) => `[${c.cityName}](${siteUrl}/service-areas/${area.slug}/${c.slug})`);
      return `- [${area.countyName} County](${siteUrl}/service-areas/${area.slug})${
        areaCities.length ? `: ${areaCities.join(", ")}` : ""
      }`;
    }),
    "",
    "## Frequently asked questions",
    ...faqs.flatMap((f) => [`### ${f.question}`, f.answer, ""]),
    "## More",
    `- [How it works](${siteUrl}/how-it-works)`,
    `- [Before and after projects](${siteUrl}/projects)`,
    `- [About ${business.founderName}](${siteUrl}/about)`,
    `- [Guides and resources](${siteUrl}/resources)`,
    `- [All FAQs](${siteUrl}/faq)`,
    "",
  ];

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
