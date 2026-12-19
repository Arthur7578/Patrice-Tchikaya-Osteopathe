/**
 * Distance entre deux points GPS (« Le plus proche de moi », section Infos pratiques). Calcul local : la position du
 * visiteur ne quitte pas l'appareil.
 */
import type { Geo } from "@/lib/content/types";

/** Distance à vol d'oiseau entre deux points GPS, en kilomètres (formule de haversine). */
export function distanceKm(a: Geo, b: Geo): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const h =
    Math.sin(rad(b.latitude - a.latitude) / 2) ** 2 +
    Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(rad(b.longitude - a.longitude) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}
