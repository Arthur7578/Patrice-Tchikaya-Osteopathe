import type { Locale } from "@/config/i18n";
import type { SiteContent } from "@/lib/content/types";
import { applyTranslations, collectTranslatable, type TranslationGroups } from "./localize-content";
import { TRANSLATIONS, type TranslatedLocale, type Translations } from "./repo";

/**
 * Contenu traduit dans `locale` d'après les traductions commitées : aucun appel réseau, aucun coût. Un texte sans
 * traduction reste en français (jamais vide) ; `npm run i18n:todo` les liste.
 */
export function localizeContent(
  content: SiteContent,
  locale: TranslatedLocale,
  translations: Translations = TRANSLATIONS[locale],
): SiteContent {
  const groups: TranslationGroups = {};
  for (const [group, batch] of Object.entries(collectTranslatable(content))) {
    for (const [key, text] of Object.entries(batch)) {
      const translated = translations[text];
      if (translated !== undefined) (groups[group] ??= {})[key] = translated;
    }
  }
  return applyTranslations(content, locale as Locale, groups);
}

/** Textes français à traduire (dédoublonnés), chacun avec le premier champ où il apparaît (« faq.2.a »). */
export function translatableTexts(content: SiteContent): Map<string, string> {
  const texts = new Map<string, string>();
  for (const [group, batch] of Object.entries(collectTranslatable(content))) {
    for (const [key, text] of Object.entries(batch)) if (!texts.has(text)) texts.set(text, group.startsWith("page:") ? `${group}.${key}` : key);
  }
  return texts;
}
