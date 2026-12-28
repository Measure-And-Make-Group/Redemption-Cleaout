"use client";

import { useState } from "react";

/** Opens the phone's share sheet, or copies the link where there isn't one. */
export function ShareCardButton({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // The visitor closed the share sheet, or the clipboard is blocked.
    }
  }

  return (
    <button
      type="button"
      onClick={share}
      className="min-h-[44px] font-condensed text-base font-bold text-clean-white underline decoration-clean-white/40 underline-offset-4 hover:decoration-clean-white"
    >
      <span aria-live="polite">{copied ? "Link copied" : "Share this card"}</span>
    </button>
  );
}
