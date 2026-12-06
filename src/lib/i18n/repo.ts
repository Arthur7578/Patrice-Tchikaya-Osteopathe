import type { Locale } from "@/config/i18n";
import de from "@/content/i18n/de.json";
import en from "@/content/i18n/en.json";
import lb from "@/content/i18n/lb.json";
import pt from "@/content/i18n/pt.json";
import slugs from "@/content/i18n/slugs.json";
import type { SlugRecord } from "./slugs";

/** Traductions d'une langue : texte français (balisage compris pour les blocs riches) → traduction. */
export type Translations = Record<string, string>;

/** Langues traduites (toutes sauf le français). */
export type TranslatedLocale = Exclude<Locale, "fr">;

/**
 * Traductions commitées (src/content/i18n/<langue>.json), écrites par /publier-notion et vérifiées par
 * `npm run i18n:check`. Rangées par texte français : réordonner des lignes dans Notion ne fait rien retraduire, et un
 * texte modifié n'a plus de traduction (affiché en français) au lieu d'en recevoir une qui ne lui correspond plus.
 */
export const TRANSLATIONS: Record<TranslatedLocale, Translations> = { de, en, lb, pt };

/** Slugs traduits et figés des pages détaillées (src/content/i18n/slugs.json). */
export const SLUG_RECORDS = slugs as SlugRecord[];
