"use client";

import { business, formatPhoneSmsHref, formatPhoneTelHref } from "@/content/business";

type CallFirstProps = {
  /** Analytics location label, e.g. "estimate_hero" (read by the site-wide call/text listener). */
  location: string;
  /** "dark" for use on the black hero, "light" on page backgrounds. */
  tone?: "dark" | "light";
};

/**
 * Call-first actions: a large Call button with the number on it, then Text.
 * Calls convert best for cleanout and demolition work, so calling always
 * leads and the online form is the backup.
 */
export function CallFirst({ location, tone = "light" }: CallFirstProps) {
  return (
    <div
      className="flex flex-col gap-3 sm:flex-row sm:items-center"
      data-track-location={location}
    >
      <a
        href={formatPhoneTelHref()}
        className="btn-primary text-base sm:text-lg"
      >
        Call {business.phoneDisplay}
      </a>
      <a
        href={formatPhoneSmsHref()}
        className={tone === "dark" ? "btn-on-dark" : "btn-secondary"}
      >
        Text Photos
      </a>
    </div>
  );
}
