import { localePath } from "@/config/i18n";
import { getCopy } from "@/content/ui-copy";
import type { Motif, SiteContent } from "@/lib/content/types";
import { placeNames } from "@/lib/content/locations";

/** Longueur maximale d'un <title> (contrôlée par scripts/seo-smoke.ts). */
export const TITLE_MAX = 65;

export function homeMeta(c: SiteContent) {
  const { meta } = getCopy(c.locale);
  const title = c.seo.metaTitle ?? meta.homeTitle(placeNames(c), c.practitioner.name);
  const description = c.seo.metaDescription ?? meta.homeDescription(placeNames(c), c.consultation.durationLabel);
  return { title, description };
}

/** Page d'information (Type = Page d'information) : « {titre} | {praticien} » ; le titre Notion est déjà une phrase complète. */
export function guideMeta(c: SiteContent, guide: Motif) {
  return {
    path: localePath(c.locale, `/${guide.slug}`),
    title: `${guide.title} | ${c.practitioner.name}`,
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
