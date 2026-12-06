/**
 * `npm run maps:build` : plan du quartier de chaque cabinet (instantané Notion), assemblé depuis les tuiles
 * OpenStreetMap (https://operations.osmfoundation.org/policies/tiles/ : quelques tuiles, une fois, avec un
 * User-Agent identifiable et l'attribution affichée sous le plan). Écrit `public/maps/<cabinet>.webp` et
 * `src/content/street-maps.json` (fichiers à commiter). À relancer quand l'adresse d'un cabinet change.
 * Nécessite l'accès réseau à tile.openstreetmap.org (bloqué dans l'environnement cloud par défaut).
 */
import { NOTION_SNAPSHOT } from "@/content/notion/snapshot";
import { buildStreetMaps } from "@/lib/street-map-build";

buildStreetMaps(NOTION_SNAPSHOT.locations).catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
