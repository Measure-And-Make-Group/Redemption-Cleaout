"use client";

import { usePathname } from "next/navigation";

/** Routes that stand alone, without the site header, footer, banner or tags. */
const STANDALONE_ROUTES = ["/dante"];

/**
 * Hides site-wide chrome on standalone pages. The digital business card is a
 * single-screen page: the header, the fixed mobile bar and the consent banner
 * would cover its two buttons. The analytics tags are left out there too, so
 * there is nothing on that page to ask consent for.
 */
export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return STANDALONE_ROUTES.includes(pathname) ? null : <>{children}</>;
}
