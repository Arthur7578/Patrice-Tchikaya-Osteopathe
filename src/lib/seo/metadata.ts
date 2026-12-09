import { createHash } from "node:crypto";
import { ENABLED_LOCALES, LOCALE_META, localePath } from "@/config/i18n";
import { getCopy } from "@/content/ui-copy";
import type { Motif, SiteContent } from "@/lib/content/types";
import { mainLocation, placeNames } from "@/lib/content/locations";

/** Longueur maximale d'un <title> (contrôlée par scripts/seo-smoke.ts). */
export const TITLE_MAX = 65;

/** Version du dessin de l'image de partage : l'augmenter quand app/[locale]/opengraph-image.tsx change d'apparence. */
export const OG_IMAGE_DESIGN = 1;

/** Textes de l'image de partage (app/[locale]/opengraph-image.tsx), aussi utilisés pour versionner son URL. */
export function ogImageText(c: SiteContent) {
  return {
    kicker: `${c.practitioner.title} • ${placeNames(c).join(" • ")}, ${mainLocation(c).countryName}`,
    name: c.practitioner.name,
    tagline: getCopy(c.locale).ogImage.tagline(placeNames(c)),
  };
}

/**
 * Image de partage du site, à redonner dans tout `openGraph` / `twitter` de page. URL suivie de `?v=` (empreinte des
 * textes et du dessin) : Facebook, WhatsApp ou LinkedIn gardent une image en cache par URL ; une nouvelle URL quand
 * l'image change les oblige à la recharger.
 */
export function siteOgImage(c: SiteContent) {
  const version = createHash("sha256").update(JSON.stringify([OG_IMAGE_DESIGN, ogImageText(c)])).digest("hex").slice(0, 12);
  return {
    url: `${localePath(c.locale, "/opengraph-image")}?v=${version}`,
    width: 1200,
    height: 630,
    alt: getCopy(c.locale).meta.imageAlt(c.practitioner.name, c.practitioner.title, placeNames(c)),
  };
}

/**
 * Champs Open Graph communs à toutes les pages. Un `openGraph` de page remplace celui du layout en entier :
 * chaque page le reprend donc avec `{ ...siteOpenGraph(c), url }`, sinon og:image, og:locale, og:site_name ou og:url
 * manquent (l'image du fichier opengraph-image n'est plus héritée par les pages enfants).
 */
export function siteOpenGraph(c: SiteContent) {
  return {
    images: [siteOgImage(c)],
    type: "website" as const,
    locale: LOCALE_META[c.locale].ogLocale,
    alternateLocale: ENABLED_LOCALES.filter((l) => l !== c.locale).map((l) => LOCALE_META[l].ogLocale),
    siteName: `${c.practitioner.name} – ${c.practitioner.title}`,
  };
}

export function homeMeta(c: SiteContent) {
  const { meta } = getCopy(c.locale);
  const title = c.seo.metaTitle ?? meta.homeTitle(placeNames(c), c.practitioner.name);
  const description = c.seo.metaDescription ?? meta.homeDescription(placeNames(c), c.consultation.durationLabel);
  return { title, description };
}

/**
 * Page d'information (Type = Page d'information) : « {titre} | {praticien} » ; le titre Notion est déjà une phrase
 * complète. Sans le nom du praticien au-delà de 65 caractères (comme les pages motifs).
 */
export function guideMeta(c: SiteContent, guide: Motif) {
  const withName = `${guide.title} | ${c.practitioner.name}`;
  return {
    path: localePath(c.locale, `/${guide.slug}`),
    title: withName.length <= TITLE_MAX ? withName : guide.title,
    description: guide.description.trim(),
  };
}

/** Page motif : « {Motif} à {lieux} | {praticien} » (sans praticien si trop long) ; description = Description_Courte (+ rappel local si ≤ 160 car.). */
export function motifMeta(c: SiteContent, motif: Motif) {
  const copy = getCopy(c.locale);
  const path = localePath(c.locale, `/${motif.slug}`);
  const h1 = copy.motifPage.h1(motif.title, placeNames(c));
  // Plusieurs lieux allongent le titre : sans le nom du praticien au-delà de 65 caractères (seuil de seo:smoke).
  const withName = `${h1} | ${c.practitioner.name}`;
  const title = withName.length <= TITLE_MAX ? withName : h1;
  const base = motif.description.trim();
  const withLocal = `${base} ${copy.meta.motifLocal(placeNames(c))}`;
  return { path, title, description: withLocal.length <= 160 ? withLocal : base };
}
