import { DEFAULT_LOCALE, type Locale } from "@/config/i18n";

/**
 * Slug traduit, enregistré une fois pour toutes (src/content/i18n/slugs.json) : page (`pageKey` : identifiant Notion),
 * slug français au moment de l'enregistrement, langue, slug traduit, date (ms). Jamais modifié ni supprimé : un slug
 * français qui change donne de nouveaux enregistrements (/publier-notion), les anciens servent à rediriger les anciennes
 * adresses.
 */
export type SlugRecord = { pageKey: string; frSlug: string; locale: Locale; slug: string; createdAt: number };

/** Slugs d'une page : adresse actuelle dans chaque langue, et anciennes adresses (redirigées vers l'actuelle). */
export type PageSlugs = { slugs: Record<Locale, string>; aliases: Record<Locale, string[]> };

/** Slugs de chaque page publiée, par slug français actuel. */
export type SlugMap = Map<string, PageSlugs>;

export type SlugPage = { pageKey: string; frSlug: string };

/** Clé d'une page pour les slugs : identifiant Notion (stable même si le slug français change). */
export const slugPageKey = (m: { notionPageId: string | null; slug: string }) => m.notionPageId ?? `slug-${m.slug}`;

/** Enregistrement retenu pour (page, slug français, langue) : le plus ancien. */
export function currentSlug(records: SlugRecord[], page: SlugPage, locale: Locale): SlugRecord | undefined {
  return records
    .filter((r) => r.pageKey === page.pageKey && r.frSlug === page.frSlug && r.locale === locale)
    .sort((a, b) => a.createdAt - b.createdAt || a.slug.localeCompare(b.slug))[0];
}

/**
 * Slugs des pages publiées d'après les enregistrements commités. Une page sans enregistrement dans une langue (page
 * nouvelle pas encore passée par /publier-notion) garde son slug français. Anciennes adresses d'une page : ses slugs
 * traduits précédents, ses anciens slugs français, et son slug français sous les autres langues
 * (« /de/osteopathie-du-sport »).
 */
export function buildSlugMap(pages: SlugPage[], locales: readonly Locale[], records: SlugRecord[]): SlugMap {
  const map: SlugMap = new Map();
  for (const page of pages) {
    const slugs = Object.fromEntries(
      locales.map((l) => [l, l === DEFAULT_LOCALE ? page.frSlug : (currentSlug(records, page, l)?.slug ?? page.frSlug)]),
    ) as Record<Locale, string>;
    const own = records.filter((r) => r.pageKey === page.pageKey);
    const oldFrSlugs = own.map((r) => r.frSlug);
    const aliases = Object.fromEntries(
      locales.map((l) => {
        const candidates = [...oldFrSlugs, ...(l === DEFAULT_LOCALE ? [] : [page.frSlug, ...own.filter((r) => r.locale === l).map((r) => r.slug)])];
        return [l, [...new Set(candidates)].filter((s) => s !== slugs[l])];
      }),
    ) as Record<Locale, string[]>;
    map.set(page.frSlug, { slugs, aliases });
  }
  return map;
}

/**
 * Problèmes des enregistrements de slugs (`npm run i18n:check`) : format, slug déjà pris dans la langue par une autre
 * page, slug réservé (route du site) ou égal au slug français d'une autre page.
 */
export function slugProblems(records: SlugRecord[], pages: SlugPage[], reserved: ReadonlySet<string>): string[] {
  const problems: string[] = [];
  const owner = new Map<string, string>();
  for (const r of records) {
    const where = `${r.locale}/${r.slug} (${r.frSlug})`;
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(r.slug)) problems.push(`${where} : format invalide (minuscules, chiffres et tirets)`);
    if (!Number.isFinite(r.createdAt)) problems.push(`${where} : createdAt invalide`);
    if (reserved.has(r.slug)) problems.push(`${where} : slug réservé à une route du site`);
    const key = `${r.locale}/${r.slug}`;
    const previous = owner.get(key);
    if (previous && previous !== r.pageKey) problems.push(`${where} : déjà pris par une autre page dans cette langue`);
    owner.set(key, r.pageKey);
    if (pages.some((p) => p.pageKey !== r.pageKey && p.frSlug === r.slug)) problems.push(`${where} : slug français d'une autre page`);
  }
  return problems;
}
