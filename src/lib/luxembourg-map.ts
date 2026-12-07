/**
 * Carte schématique du Luxembourg (section Infos pratiques, plusieurs cabinets) : contour du pays et projection des
 * coordonnées GPS d'un cabinet dans le même repère. Dessinée côté serveur (SVG en ligne) : aucun script ni service de
 * carte tiers (règle 5). Contour : Natural Earth 1:10m (domaine public), via world-atlas 2.0.2, simplifié
 * (Douglas-Peucker, 0,5 unité) ; projection équirectangulaire corrigée de cos(49,8°), précise à l'échelle d'un petit pays.
 */
import type { Geo } from "@/lib/content/types";

const LON0 = 5.7;
const LAT0 = 50.2;
/** Unités SVG par degré de latitude. */
const SCALE = 250;
const COS_LAT = Math.cos((49.8 * Math.PI) / 180);

export const LUXEMBOURG_VIEWBOX = "0 0 132 192";
export const LUXEMBOURG_OUTLINE =
  "M67.5 19.8 64.6 34.1 66.3 34.1 64.0 37.9 65.7 38.8 66.9 40.9 68.1 51.0 71.0 55.2 74.5 64.5 76.2 61.1 79.1 65.4 84.3 78.0 86.7 81.0 92.5 83.1 94.8 84.8 97.1 91.1 98.3 91.5 102.3 89.8 105.3 91.5 112.2 97.9 115.1 98.7 123.3 98.7 129.7 100.8 127.9 109.3 128.5 113.1 126.7 114.3 127.3 118.6 129.1 121.9 126.7 121.9 126.2 122.8 127.9 124.9 115.7 132.5 113.4 135.9 115.7 138.4 115.7 140.1 112.8 146.4 105.8 155.7 105.3 158.2 105.3 166.3 103.5 176.8 104.1 186.1 101.2 185.7 96.5 183.6 88.4 177.2 84.3 175.5 79.7 175.1 70.4 176.4 71.6 178.5 65.7 179.3 64.6 181.0 65.2 182.3 64.6 184.0 62.8 184.4 61.1 186.9 58.8 187.8 44.8 188.6 41.9 189.5 39.6 182.7 36.7 179.3 22.8 175.1 14.6 165.4 18.7 163.7 22.2 159.9 23.9 155.7 21.0 154.4 22.8 152.7 26.2 144.3 29.2 141.4 29.7 139.2 29.2 135.4 28.0 134.6 24.5 134.2 22.8 131.6 23.9 130.0 23.9 127.0 25.7 124.9 24.5 121.5 22.2 121.9 17.0 119.4 17.0 115.6 12.9 106.7 11.7 105.0 9.4 103.8 5.9 102.9 3.0 93.6 5.9 90.3 4.2 88.6 5.3 85.2 9.4 85.6 7.7 83.1 2.4 79.7 3.0 77.2 8.8 67.5 9.4 64.5 12.9 60.7 15.2 60.3 18.1 55.7 16.4 52.7 16.4 49.3 22.2 45.5 22.2 38.3 26.2 33.3 28.0 25.7 30.3 23.2 36.7 20.6 39.0 18.1 41.9 8.8 45.4 8.4 48.3 6.3 50.6 11.8 54.7 13.0 62.3 10.1 64.0 12.2 65.2 18.9Z";

/**
 * Frontières entre les pays voisins autour du Luxembourg (Belgique-France, France-Allemagne, Belgique-Allemagne), dans
 * le même repère : situent les noms des pays. Mêmes données (Natural Earth 1:10m), découpées autour du pays et
 * simplifiées (Douglas-Peucker, 0,6 unité). Les frontières avec le Luxembourg sont celles de son contour.
 */
export const NEIGHBOUR_BORDERS =
  "M-40.6 163.7 -39.4 165.8 -40.6 173.0 -39.4 175.1 -35.9 176.4 -24.9 169.2 -19.6 171.3 -15.6 171.7 -15.0 168.8 -9.2 164.1 1.8 167.1 7.7 162.5 14.6 165.4 M104.1 186.1 107.0 186.1 111.6 183.1 128.5 191.2 132.0 195.8 132.0 199.6 141.8 211.0 140.7 213.1 137.8 213.1 137.2 215.6 140.7 221.6 M67.5 19.8 69.2 16.4 66.9 13.4 68.1 8.8 72.7 7.5 75.0 4.6 74.5 -1.3 72.1 -3.4 79.1 -10.6 89.6 -14.0 92.5 -17.0 91.3 -19.1 93.1 -24.1";

/** Position d'un point GPS sur la carte (unités du viewBox, arrondies au dixième). */
export function projectLuxembourg({ latitude, longitude }: Geo): { x: number; y: number } {
  const round = (n: number) => Math.round(n * 10) / 10;
  return { x: round((longitude - LON0) * COS_LAT * SCALE), y: round((LAT0 - latitude) * SCALE) };
}

/** Distance à vol d'oiseau entre deux points GPS, en kilomètres (formule de haversine). */
export function distanceKm(a: Geo, b: Geo): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const h =
    Math.sin(rad(b.latitude - a.latitude) / 2) ** 2 +
    Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(rad(b.longitude - a.longitude) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}
