/**
 * `npm run maps:check [-- --strict]` : plans de quartier à jour par rapport à l'instantané Notion (DECISIONS 07/12/2026).
 * Un cabinet dont l'adresse a changé n'a plus de plan sur le site tant que `npm run maps:build` n'a pas été relancé.
 * Sans `--strict` (CI) : avertissement seulement (annotation GitHub) ; avec (`/publier-notion`) : échec.
 * `MAPS_ISSUES_FILE` (contrôle quotidien) : écrit les problèmes dans ce fichier, un par ligne, vide si tout va bien.
 */
import { writeFileSync } from "node:fs";
import { NOTION_SNAPSHOT } from "@/content/notion/snapshot";
import { streetMapIssues } from "@/lib/street-map";

const strict = process.argv.includes("--strict");
const { missing, stale, orphans } = streetMapIssues(NOTION_SNAPSHOT.locations);
const problems = [
  ...missing.map((id) => `${id} : pas de plan du quartier`),
  ...stale.map((id) => `${id} : plan fait pour une ancienne position (adresse ou GPS changés dans Notion)`),
  ...orphans.map((id) => `${id} : plan d'un cabinet qui n'est plus publié (supprimer public/maps/${id}.webp)`),
];
if (process.env.MAPS_ISSUES_FILE) writeFileSync(process.env.MAPS_ISSUES_FILE, problems.map((p) => `${p}\n`).join(""));
if (problems.length === 0) {
  console.log("✓ Plans de quartier à jour.");
} else {
  const fix = "Relancer `npm run maps:build` (environnement Patrice-Tchikaya-Osteopathe ou machine avec accès à tile.openstreetmap.org), puis commiter public/maps/ et src/content/street-maps.json.";
  for (const problem of problems) {
    console.log(process.env.GITHUB_ACTIONS ? `::warning title=Plans de quartier::${problem}. ${fix}` : `⚠ ${problem}`);
  }
  console.log(fix);
  if (strict) process.exit(1);
}
