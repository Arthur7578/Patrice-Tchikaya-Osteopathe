import { LOCALES, DEFAULT_LOCALE, ENABLED_LOCALES, isLocale } from "@/config/i18n";
import { getFrenchContent } from "@/lib/content/get-site-content";
import { localizeContent } from "@/lib/i18n/localize";
import { collectTranslatable } from "@/lib/i18n/localize-content";
import { blobSlugStore } from "@/lib/i18n/slug-store";

/**
 * TEMPORAIRE (issue #52, migration des traductions vers le dépôt) : expose, au build, le contenu français lu dans
 * Notion, les traductions servies par la production (texte français → traduction) et les slugs figés du store Blob.
 * Tout est déjà public sur le site. À supprimer dès que les fichiers sont commités dans le dépôt.
 */
export const dynamic = "force-static";

const PARTS = ["fr", "slugs", ...LOCALES.filter((l) => l !== DEFAULT_LOCALE)] as const;

export function generateStaticParams() {
  return PARTS.map((part) => ({ part }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ part: string }> }) {
  const { part } = await params;
  const fr = await getFrenchContent();
  if (part === "fr") return Response.json(fr);
  if (part === "slugs") return Response.json((await blobSlugStore()?.list()) ?? null);
  if (!isLocale(part) || part === DEFAULT_LOCALE || !ENABLED_LOCALES.includes(part)) return new Response("Not found", { status: 404 });
  const source = collectTranslatable(fr);
  const target = collectTranslatable(await localizeContent(fr, part));
  const pairs: Record<string, string> = {};
  for (const [group, batch] of Object.entries(source)) {
    for (const [key, text] of Object.entries(batch)) {
      const translated = target[group]?.[key];
      if (translated !== undefined) pairs[text] = translated;
    }
  }
  return Response.json(pairs);
}
