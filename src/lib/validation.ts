import { z } from "zod";

/**
 * The estimate form is validated here before it is sent. Nothing is stored on
 * this site's server: requests are emailed to Dante (see LEADS_SETUP.md).
 */
const phoneDigits = (value: string) => value.replace(/\D/g, "");

export const estimateRequestSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(100),
  phone: z
    .string()
    .trim()
    .refine((v) => {
      const d = phoneDigits(v);
      return d.length === 10 || (d.length === 11 && d.startsWith("1"));
    }, "Please enter a 10-digit phone number."),
  email: z
    .string()
    .trim()
    .max(200)
    .refine((v) => v === "" || z.string().email().safeParse(v).success, "Please check your email address.")
    .optional()
    .default(""),
  city: z.string().trim().min(2, "Which city is the property in?").max(80),
  service: z.string().trim().min(1, "Choose what you need."),
  timeline: z.string().trim().min(1, "Choose a timeline."),
  details: z.string().trim().max(2000, "Please keep this under 2,000 characters.").optional().default(""),
});

export type EstimateRequest = z.infer<typeof estimateRequestSchema>;

/** Runtime configuration URLs from environment variables fail fast and visibly. */
export const optionalUrlSchema = z
  .string()
  .url()
  .optional()
  .or(z.literal(""));

export function isConfiguredUrl(value: string | undefined): value is string {
  if (!value) return false;
  return optionalUrlSchema.safeParse(value).success && value.length > 0;
}

/** Canonical production origin, used whenever NEXT_PUBLIC_SITE_URL is unusable. */
export const FALLBACK_SITE_URL = "https://redemptioncleanoutservices.com";

/**
 * `??` is not sufficient for this one. A variable that is *declared but blank*
 * — which is what Vercel produces when its import screen pre-fills keys from
 * `.env.example`, and what a bare `KEY=` line in a .env file produces — arrives
 * as "" rather than undefined, so `??` passes it straight through. That empty
 * string then reaches `new URL()` in the root layout's `metadataBase` and
 * throws ERR_INVALID_URL at module evaluation, which fails the entire
 * production build on every route.
 *
 * Blank or unparseable is treated as "not configured", exactly like every
 * other optional value here, and falls back to the canonical origin. A
 * misconfigured URL still fails visibly — the site simply renders with
 * canonical metadata instead of refusing to build.
 */
export function resolveSiteUrl(value: string | undefined): string {
  const trimmed = value?.trim().replace(/\/+$/, "");
  if (!trimmed) return FALLBACK_SITE_URL;
  try {
    new URL(trimmed);
    return trimmed;
  } catch {
    return FALLBACK_SITE_URL;
  }
}
