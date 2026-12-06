import type { SiteContent } from "@/lib/content/types";
import { publishedPages } from "@/lib/content/published";
import { collectTranslatable } from "./localize-content";
import { translatableTexts } from "./localize";
import type { TranslatedLocale, Translations } from "./repo";
import { currentSlug, slugPageKey, type SlugPage, type SlugRecord } from "./slugs";
import { validateTranslation } from "./validate";

export const TRANSLATED_LOCALES: readonly TranslatedLocale[] = ["de", "en", "lb", "pt"];
type All = Record<TranslatedLocale, Translations>;

/** Champ → texte français (« faq.2.a », « page:mal-de-dos.3 »). */
export function fieldTexts(content: SiteContent): Map<string, string> {
  const fields = new Map<string, string>();
  for (const [group, batch] of Object.entries(collectTranslatable(content))) {
    for (const [key, text] of Object.entries(batch)) fields.set(group.startsWith("page:") ? `${group}.${key}` : key, text);
  }
  return fields;
}

/** Texte à traduire : langues manquantes, et en contexte l'ancien texte du même champ et ses traductions. */
export type TodoItem = {
  field: string;
  fr: string;
  missing: TranslatedLocale[];
  previous?: { fr: string; translations: Partial<Record<TranslatedLocale, string>> };
};

/**
 * Textes de l'instantané sans traduction dans au moins une langue. `previous` : contenu publié avant la récupération
 * (instantané du dernier commit), pour donner au traducteur l'ancienne version du champ et sa traduction.
 */
export function translationTodo(content: SiteContent, translations: All, previous?: SiteContent): TodoItem[] {
  const before = previous ? fieldTexts(previous) : new Map<string, string>();
  const items: TodoItem[] = [];
  for (const [fr, field] of translatableTexts(content)) {
    const missing = TRANSLATED_LOCALES.filter((l) => translations[l][fr] === undefined);
    if (missing.length === 0) continue;
    const old = before.get(field);
    const item: TodoItem = { field, fr, missing };
    if (old !== undefined && old !== fr) {
      item.previous = { fr: old, translations: Object.fromEntries(TRANSLATED_LOCALES.flatMap((l) => (translations[l][old] === undefined ? [] : [[l, translations[l][old]!]]))) };
    }
    items.push(item);
  }
  return items;
}

/** Traductions qui ne servent plus (texte absent de l'instantané), par langue. */
export function unusedTranslations(content: SiteContent, translations: All): Record<TranslatedLocale, string[]> {
  const used = translatableTexts(content);
  return Object.fromEntries(TRANSLATED_LOCALES.map((l) => [l, Object.keys(translations[l]).filter((fr) => !used.has(fr))])) as Record<
    TranslatedLocale,
    string[]
  >;
}

/** Traductions sans les entrées inutilisées, clés triées (fichiers stables, diffs lisibles). */
export function pruneTranslations(content: SiteContent, translations: Translations): Translations {
  const used = translatableTexts(content);
  return Object.fromEntries(
    Object.entries(translations)
      .filter(([fr]) => used.has(fr))
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
  );
}

/** Problèmes des traductions utilisées (balises, texte vide, règle 10), une ligne par problème. */
export function translationProblems(content: SiteContent, translations: All): string[] {
  const names = content.practitioner.name.split(/\s+/);
  const used = [...translatableTexts(content).keys()];
  return TRANSLATED_LOCALES.flatMap((locale) => {
    const source = Object.fromEntries(used.filter((fr) => translations[locale][fr] !== undefined).map((fr) => [fr, fr]));
    return validateTranslation(source, translations[locale], names).map(
      (p) => `${locale} « ${String(p.key).slice(0, 80)} » : ${p.code} (${p.reason})`,
    );
  });
}

/** Pages publiées sans slug enregistré dans une langue (page nouvelle, ou slug français modifié). */
export function slugTodo(content: SiteContent, records: SlugRecord[]) {
  return publishedPages(content).flatMap((m) => {
    const page: SlugPage = { pageKey: slugPageKey(m), frSlug: m.slug };
    const missing = TRANSLATED_LOCALES.filter((l) => !currentSlug(records, page, l));
    return missing.length === 0 ? [] : [{ ...page, title: m.title, missing }];
  });
}
