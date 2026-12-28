import { describe, expect, it } from "vitest";
import { business } from "@/content/business";
import { buildDanteVCard, escapeVCardText, foldVCardLine } from "@/lib/vcard";

describe("Dante's contact card", () => {
  const card = buildDanteVCard("A".repeat(300));

  it("carries his name, business and the number used on the site", () => {
    expect(card).toContain("FN:Dante Terracciano\r\n");
    expect(card).toContain("N:Terracciano;Dante;;;\r\n");
    expect(card).toContain(`ORG:${business.name}\r\n`);
    expect(card).toContain(`:${business.phoneHref}\r\n`);
  });

  it("never publishes the street address", () => {
    expect(card).not.toContain(business.address.street);
    expect(card).not.toContain(business.address.zip);
  });

  it("is a well-formed vCard with folded lines", () => {
    expect(card.startsWith("BEGIN:VCARD\r\nVERSION:3.0\r\n")).toBe(true);
    expect(card.endsWith("END:VCARD\r\n")).toBe(true);
    for (const line of card.split("\r\n")) expect(line.length).toBeLessThanOrEqual(75);
  });

  it("escapes and folds without losing characters", () => {
    expect(escapeVCardText("a,b;c\\d")).toBe("a\\,b\\;c\\\\d");
    const long = "x".repeat(200);
    expect(foldVCardLine(long).replace(/\r\n /g, "")).toBe(long);
  });
});
