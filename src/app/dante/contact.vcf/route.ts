import { readFile } from "node:fs/promises";
import path from "node:path";
import { buildDanteVCard } from "@/lib/vcard";

/** Built once at deploy time; the photo is read from public/ during the build. */
export const dynamic = "force-static";

export async function GET() {
  const photo = await readFile(
    path.join(process.cwd(), "public/images/brand/dante-contact-photo.jpg"),
  );
  return new Response(buildDanteVCard(photo.toString("base64")), {
    headers: {
      "Content-Type": "text/vcard; charset=utf-8",
      // "inline" lets iPhone open its add-contact sheet straight away.
      "Content-Disposition": 'inline; filename="Dante-Redemption-Cleanout.vcf"',
    },
  });
}
