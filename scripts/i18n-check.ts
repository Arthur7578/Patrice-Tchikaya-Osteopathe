/**
 * Vérifie les traductions et les slugs commités (src/content/i18n) par rapport à l'instantané Notion.
 * - Échec : traduction invalide (balises, texte vide, règle 10) ou slug invalide (format, doublon, route réservée).
 * - Avertissement (échec avec --strict, utilisé par /publier-notion) : texte ou page publiée sans traduction ; la page
 *   s'affiche alors en français dans cette langue.
 * - --prune : retire les traductions inutilisées et trie les clés (fichiers réécrits).
 * Usage : npm run i18n:check [-- --strict] [-- --prune]
 */
import { writeFileSync } from "node:fs";
import { RESERVED_SLUGS } from "@/config/site";
import { NOTION_SNAPSHOT } from "@/content/notion/snapshot";
import { publishedPages } from "@/lib/content/published";
import { SLUG_RECORDS, TRANSLATIONS } from "@/lib/i18n/repo";
import { slugPageKey, slugProblems } from "@/lib/i18n/slugs";
import { pruneTranslations, slugTodo, TRANSLATED_LOCALES, translationProblems, translationTodo, unusedTranslations } from "@/lib/i18n/todo";

const strict = process.argv.includes("--strict");
const prune = process.argv.includes("--prune");

const pages = publishedPages(NOTION_SNAPSHOT).map((m) => ({ pageKey: slugPageKey(m), frSlug: m.slug }));
const errors = [...translationProblems(NOTION_SNAPSHOT, TRANSLATIONS), ...slugProblems(SLUG_RECORDS, pages, RESERVED_SLUGS)];
const missing = [
  ...translationTodo(NOTION_SNAPSHOT, TRANSLATIONS).map((t) => `texte ${t.field} [${t.missing.join(", ")}]`),
  ...slugTodo(NOTION_SNAPSHOT, SLUG_RECORDS).map((s) => `slug /${s.frSlug} [${s.missing.join(", ")}]`),
];

for (const e of errors) console.error(`✗ ${e}`);
for (const m of missing) console.log(`${strict ? "✗" : "⚠"} sans traduction : ${m}`);
const unused = unusedTranslations(NOTION_SNAPSHOT, TRANSLATIONS);
const unusedCount = TRANSLATED_LOCALES.reduce((n, l) => n + unused[l].length, 0);
if (prune) {
  for (const l of TRANSLATED_LOCALES) {
    writeFileSync(`src/content/i18n/${l}.json`, `${JSON.stringify(pruneTranslations(NOTION_SNAPSHOT, TRANSLATIONS[l]), null, 2)}\n`);
  }
  console.log(`✓ ${unusedCount} traduction(s) inutilisée(s) retirée(s), clés triées.`);
} else if (unusedCount > 0) console.log(`ℹ ${unusedCount} traduction(s) inutilisée(s) (npm run i18n:check -- --prune pour les retirer)`);

if (errors.length > 0 || (strict && missing.length > 0)) process.exit(1);
console.log(`✓ Traductions et slugs valides${missing.length > 0 ? ` (${missing.length} manquant(s))` : ""}.`);
