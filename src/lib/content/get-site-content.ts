import "server-only";
import { cache } from "react";
import { DEFAULT_LOCALE, ENABLED_LOCALES, type Locale } from "@/config/i18n";
import { NOTION_SNAPSHOT } from "@/content/notion/snapshot";
import { localizeContent } from "@/lib/i18n/localize";
import { applySlugs, localizeBooking } from "@/lib/i18n/localize-content";
import { SLUG_RECORDS, type TranslatedLocale } from "@/lib/i18n/repo";
import { buildSlugMap, slugPageKey, type SlugMap } from "@/lib/i18n/slugs";
import { publishedPages } from "./published";
import type { SiteContent } from "./types";

/** Slugs traduits et figés des pages publiées (src/content/i18n/slugs.json). */
export function slugMapOf(content: SiteContent): SlugMap {
  const pages = publishedPages(content).map((m) => ({ pageKey: slugPageKey(m), frSlug: m.slug }));
  return buildSlugMap(pages, ENABLED_LOCALES, SLUG_RECORDS);
}

/**
 * Contenu dans une langue, à partir d'un contenu français : traductions et slugs commités dans le dépôt.
 * Fonction pure (sans cache) : sert à getSiteContent et aux tests.
 */
export function contentIn(content: SiteContent, locale: Locale): SiteContent {
  const slugMap = slugMapOf(content);
  if (locale === DEFAULT_LOCALE) {
    // Page de réservation en français même si l'URL collée dans Notion est celle d'une autre langue (Doctena « /en/… »).
    const booking = localizeBooking(content.booking, DEFAULT_LOCALE);
    return applySlugs(booking === content.booking ? content : { ...content, booking }, slugMap, DEFAULT_LOCALE);
  }
  return applySlugs(localizeContent(content, locale as TranslatedLocale), slugMap, locale);
}

/**
 * Point d'entrée UNIQUE du contenu, dans la langue de la page (français par défaut), dédoublonné par rendu.
 * Source : l'instantané Notion commité (src/content/notion/snapshot.ts) et les traductions du dépôt ; plus aucune
 * lecture de Notion ni appel de traduction au build ou à l'exécution (issue #52). Publier une modification de
 * Notion : commande /publier-notion, puis fusion de sa PR.
 */
export const getSiteContent = cache(async (locale: Locale = DEFAULT_LOCALE): Promise<SiteContent> => contentIn(NOTION_SNAPSHOT, locale));
