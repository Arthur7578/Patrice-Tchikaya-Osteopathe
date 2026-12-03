/**
 * Récupère le contenu de Notion et réécrit l'instantané commité (src/content/notion/snapshot.ts), seule source du site.
 * Usage : npm run content:pull   (lit NOTION_TOKEN depuis l'environnement ou .env.local ; première étape de
 * /publier-notion). Affiche les écarts avec l'instantané précédent. N'échoue que si Notion est illisible.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { NOTION_SNAPSHOT } from "@/content/notion/snapshot";
import { contentDrift } from "@/lib/content/drift";
import { serializeSnapshot, SNAPSHOT_FILE } from "@/lib/content/snapshot-file";
import { createNotionClient } from "@/lib/notion/client";
import { fetchSiteContent } from "@/lib/notion/fetch-content";

async function main() {
  const token = process.env.NOTION_TOKEN;
  if (!token) {
    console.error("✗ NOTION_TOKEN absent (environnement ou .env.local).");
    process.exit(1);
  }
  const { content, warnings } = await fetchSiteContent(createNotionClient(token));
  for (const w of warnings) console.warn(`⚠ ${w}`);
  const next = serializeSnapshot(content);
  if (next === readFileSync(SNAPSHOT_FILE, "utf8")) {
    console.log("✓ Instantané déjà à jour avec Notion : rien à publier.");
    return;
  }
  const drift = contentDrift(NOTION_SNAPSHOT, content);
  writeFileSync(SNAPSHOT_FILE, next);
  console.log(`✓ ${SNAPSHOT_FILE} réécrit (${drift.length} écart(s)) :`);
  for (const line of drift) console.log(`  - ${line}`);
}

main().catch((error) => {
  console.error("✗ Échec de la récupération :", error instanceof Error ? error.message : error);
  process.exit(1);
});
