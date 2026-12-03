/**
 * Vérifie l'accès Notion + la qualité du contenu, et liste les modifications de Notion pas encore publiées (écarts
 * avec l'instantané commité), sans lancer Next.
 * Usage : npm run notion:check   (lit NOTION_TOKEN depuis l'environnement ou .env.local)
 */
import { writeFileSync } from "node:fs";
import { NOTION_SNAPSHOT } from "@/content/notion/snapshot";
import { contentDrift } from "@/lib/content/drift";
import { createNotionClient } from "@/lib/notion/client";
import { fetchSiteContent } from "@/lib/notion/fetch-content";

async function main() {
  const token = process.env.NOTION_TOKEN;
  if (!token) {
    console.error("✗ NOTION_TOKEN absent (.env.local).");
    process.exit(1);
  }
  try {
    const { content, warnings } = await fetchSiteContent(createNotionClient(token));
    console.log(`✓ Notion OK — ${content.motifs.length} motifs, ${content.reviews.length} avis, ${content.faq.length} questions FAQ`);
    for (const [slot, img] of Object.entries(content.images)) {
      console.log(`  image ${slot}: ${img.src ? "OK" : "placeholder"} — alt « ${img.alt} »`);
    }
    for (const m of [...content.motifs, ...content.guides]) {
      console.log(`  page /${m.slug}: ${m.page ? `publiée (${m.page.wordCount} mots)` : "non publiée"}`);
    }
    if (warnings.length === 0) console.log("✓ Aucun avertissement");
    for (const w of warnings) console.warn(`⚠ ${w}`);
    // Le site est construit à partir de l'instantané commité : un écart = une modification de Notion pas encore
    // publiée (commande /publier-notion). Avertissement seulement, jamais un échec.
    const drift = contentDrift(NOTION_SNAPSHOT, content);
    if (drift.length === 0) console.log("✓ Toutes les modifications de Notion sont publiées");
    else {
      const summary = `${drift.length} modification${drift.length > 1 ? "s" : ""} de Notion non publiée${drift.length > 1 ? "s" : ""} : lancer /publier-notion`;
      console.warn(`⚠ ${summary}`);
      for (const line of drift.slice(0, 25)) console.warn(`  - ${line}`);
      if (drift.length > 25) console.warn(`  … et ${drift.length - 25} autre(s)`);
      if (process.env.GITHUB_ACTIONS) console.log(`::warning title=Modifications Notion non publiées::${summary}`);
    }
    // Contrôle quotidien : écarts écrits pour l'issue « Modifications Notion non publiées » (fichier vide = aucun
    // écart : l'issue ouverte est fermée).
    const driftFile = process.env.NOTION_DRIFT_FILE;
    if (driftFile) writeFileSync(driftFile, drift.join("\n"));
  } catch (error) {
    console.error("✗ Échec de lecture Notion :", error instanceof Error ? error.message : error);
    console.error("  → L'intégration est-elle connectée à la page « Site web Ostéopathie Dudelange » ?");
    process.exit(1);
  }
}

void main();
