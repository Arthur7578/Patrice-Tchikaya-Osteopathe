/**
 * Textes et slugs à traduire après `npm run content:pull` (étape de /publier-notion). Écrit `i18n-todo.json` (ignoré
 * par git) : pour chaque texte, les langues manquantes et, en contexte, l'ancien texte du même champ (instantané du
 * dernier commit) et ses traductions ; pour chaque page publiée sans slug enregistré, les langues manquantes.
 * Usage : npm run i18n:todo
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { NOTION_SNAPSHOT } from "@/content/notion/snapshot";
import { SNAPSHOT_FILE } from "@/lib/content/snapshot-file";
import type { SiteContent } from "@/lib/content/types";
import { SLUG_RECORDS, TRANSLATIONS } from "@/lib/i18n/repo";
import { slugTodo, translationTodo } from "@/lib/i18n/todo";

/** Instantané du dernier commit (avant content:pull), ou undefined (premier commit, fichier absent). */
async function previousSnapshot(): Promise<SiteContent | undefined> {
  let source: string;
  try {
    source = execFileSync("git", ["show", `HEAD:${SNAPSHOT_FILE}`], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  } catch {
    return undefined;
  }
  const dir = mkdtempSync(join(tmpdir(), "snapshot-"));
  try {
    const file = join(dir, "snapshot.ts");
    writeFileSync(file, source.replace(/^import type .*$/m, ""));
    return ((await import(pathToFileURL(file).href)) as { NOTION_SNAPSHOT: SiteContent }).NOTION_SNAPSHOT;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

async function main() {
  const texts = translationTodo(NOTION_SNAPSHOT, TRANSLATIONS, await previousSnapshot());
  const slugs = slugTodo(NOTION_SNAPSHOT, SLUG_RECORDS);
  writeFileSync("i18n-todo.json", `${JSON.stringify({ texts, slugs }, null, 2)}\n`);
  console.log(`${texts.length} texte(s) à traduire, ${slugs.length} page(s) sans slug traduit → i18n-todo.json`);
  for (const t of texts) console.log(`  - ${t.field} [${t.missing.join(", ")}] « ${t.fr.replace(/\s+/g, " ").slice(0, 90)} »`);
  for (const s of slugs) console.log(`  - slug /${s.frSlug} [${s.missing.join(", ")}]`);
}

void main();
