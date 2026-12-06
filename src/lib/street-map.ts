import type { Geo, PracticeLocation } from "@/lib/content/types";
import manifest from "@/content/street-maps.json";

/**
 * Plan du quartier de chaque cabinet (fiche du cabinet) : image fixe générée une fois par `npm run maps:build` à partir
 * des tuiles OpenStreetMap, commitée dans `public/maps/` (DECISIONS 07/12/2026). Aucune requête vers un service de
 * cartes au chargement de la page (règle 5) ; le repère du cabinet est posé au centre par le site.
 */
export const TILE_SIZE = 256;
/**
 * Zoom 16 (environ 750 m de large) et image petite : affichée presque à sa taille réelle sur mobile (~330 px), les
 * noms de rues restent lisibles. À 800 px de large, réduits de moitié, ils faisaient 5 px.
 */
export const STREET_MAP = { zoom: 16, width: 480, height: 240 } as const;

/** Position en pixels dans le monde (projection Web Mercator des tuiles) au niveau de zoom donné. */
export function worldPixel({ latitude, longitude }: Geo, zoom: number): { x: number; y: number } {
  const size = TILE_SIZE * 2 ** zoom;
  const sin = Math.sin((latitude * Math.PI) / 180);
  return { x: ((longitude + 180) / 360) * size, y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size };
}

/** Tuiles à assembler pour une image `width`×`height` centrée sur `geo`, avec la position de chacune dans l'image. */
export function tilePlan(geo: Geo, zoom: number, width: number, height: number) {
  const center = worldPixel(geo, zoom);
  const left = Math.round(center.x - width / 2);
  const top = Math.round(center.y - height / 2);
  const tiles: { x: number; y: number; left: number; top: number }[] = [];
  for (let y = Math.floor(top / TILE_SIZE); y <= Math.floor((top + height - 1) / TILE_SIZE); y++)
    for (let x = Math.floor(left / TILE_SIZE); x <= Math.floor((left + width - 1) / TILE_SIZE); x++)
      tiles.push({ x, y, left: x * TILE_SIZE - left, top: y * TILE_SIZE - top });
  return tiles;
}

export type StreetMapImage = { src: string; width: number; height: number; geo: Geo };

/**
 * Plan d'un cabinet, seulement s'il a été généré pour sa position actuelle (coordonnées déplacées dans Notion :
 * plus de plan, plutôt qu'un repère au mauvais endroit, jusqu'au prochain `maps:build`).
 */
export function streetMap(id: string, geo: Geo | null, maps: Record<string, StreetMapImage> = manifest): StreetMapImage | null {
  const map = maps[id];
  if (!map || !geo) return null;
  const same = Math.abs(map.geo.latitude - geo.latitude) < 1e-6 && Math.abs(map.geo.longitude - geo.longitude) < 1e-6;
  return same ? map : null;
}

/**
 * Plans à (re)générer (`npm run maps:check`) : cabinet géolocalisé sans plan, ou dont le plan a été fait pour une autre
 * position (adresse changée dans Notion) ; plans de cabinets disparus (à supprimer).
 */
export function streetMapIssues(locations: PracticeLocation[], maps: Record<string, StreetMapImage> = manifest) {
  const located = locations.filter((l) => l.geo);
  return {
    missing: located.filter((l) => !maps[l.id]).map((l) => l.id),
    stale: located.filter((l) => maps[l.id] && !streetMap(l.id, l.geo, maps)).map((l) => l.id),
    orphans: Object.keys(maps).filter((id) => !located.some((l) => l.id === id)),
  };
}
