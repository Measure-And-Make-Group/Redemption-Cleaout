import { business, siteUrl } from "@/content/business";

/** Escapes a vCard 3.0 text value (RFC 2426 §4). */
export function escapeVCardText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

/** Folds a line to 75 characters; continuation lines start with one space. */
export function foldVCardLine(line: string): string {
  if (line.length <= 75) return line;
  const parts = [line.slice(0, 75)];
  for (let i = 75; i < line.length; i += 74) parts.push(` ${line.slice(i, i + 74)}`);
  return parts.join("\r\n");
}

/**
 * Dante's contact card, built from business.ts so it can't drift from the
 * site. vCard 3.0 because iOS, Android and Outlook all import it reliably.
 * No street address: see the address safety rule in business.ts.
 */
export function buildDanteVCard(photoBase64?: string): string {
  const [first = "", ...rest] = business.founderName.split(" ");
  const last = rest.join(" ");
  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${escapeVCardText(last)};${escapeVCardText(first)};;;`,
    `FN:${escapeVCardText(business.founderName)}`,
    `ORG:${escapeVCardText(business.name)}`,
    "TITLE:Founder",
    `TEL;TYPE=CELL,VOICE,PREF:${business.phoneHref}`,
    `EMAIL;TYPE=INTERNET,WORK:${business.email}`,
    `URL:${siteUrl}`,
    `NOTE:${escapeVCardText("Property cleanouts, junk removal and demolition across Metro Detroit. Text photos for a ballpark price.")}`,
    ...(photoBase64 ? [`PHOTO;ENCODING=b;TYPE=JPEG:${photoBase64}`] : []),
    "END:VCARD",
  ];
  return `${lines.map(foldVCardLine).join("\r\n")}\r\n`;
}
