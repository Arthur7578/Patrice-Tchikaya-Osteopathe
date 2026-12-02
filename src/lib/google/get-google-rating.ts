import "server-only";
import { cache } from "react";
import type { Rating } from "@/lib/content/types";
import { fetchPlaceRating } from "./places";

/** Aligné sur l'ISR du site (layout.tsx) : au plus un appel facturé par heure et par fiche, toutes pages confondues. */
const REVALIDATE_SECONDS = 3600;

/**
 * Note de plusieurs fiches additionnées (une fiche Google par cabinet) : nombres d'avis additionnés, note moyenne
 * pondérée par le nombre d'avis de chaque fiche. Une fiche sans avis (note null) ne compte pas. Si une fiche a une note
 * sans nombre d'avis, la pondération est impossible : moyenne simple et nombre d'avis inconnu (jamais un total faux).
 */
export function combineRatings(ratings: Array<Rating | null>): Rating | null {
  const rated = ratings.filter((r): r is Rating => r !== null);
  if (rated.length === 0) return null;
  if (rated.length === 1) return rated[0]!;
  if (rated.some((r) => r.count === null)) {
    return { value: rated.reduce((sum, r) => sum + r.value, 0) / rated.length, count: null };
  }
  const count = rated.reduce((sum, r) => sum + r.count!, 0);
  return { value: rated.reduce((sum, r) => sum + r.value * r.count!, 0) / count, count };
}

/**
 * Note Google en direct (API Google Places), pour ne pas avoir à la recopier dans Notion.
 * Désactivée tant que GOOGLE_PLACES_API_KEY et GOOGLE_PLACE_ID ne sont pas définies. GOOGLE_PLACE_ID accepte plusieurs
 * Place ID séparés par des virgules (une fiche par cabinet) : les notes sont additionnées (`combineRatings`).
 * Jamais bloquante : en cas d'échec d'une fiche, null → le site garde Note_Google (Notion), ou masque la note
 * (un total partiel serait faux).
 */
export const getGoogleRating = cache(async (): Promise<Rating | null> => {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY;
  const placeIds = [...new Set((process.env.GOOGLE_PLACE_ID ?? "").split(",").map((id) => id.trim()).filter(Boolean))];
  if (!apiKey || placeIds.length === 0) return null;
  try {
    const results = await Promise.all(
      placeIds.map(async (placeId) => {
        const { name, rating } = await fetchPlaceRating({ apiKey, placeId, revalidate: REVALIDATE_SECONDS });
        if (rating) console.info(`[google] note de « ${name ?? placeId} » : ${rating.value} (${rating.count ?? "?"} avis)`);
        else console.warn(`[google] « ${name ?? placeId} » : aucune note renvoyée${placeIds.length === 1 ? " → Note_Google (Notion)" : ""}`);
        return rating;
      }),
    );
    return combineRatings(results);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.warn(`[google] note indisponible (${reason}) → Note_Google (Notion)`);
    return null;
  }
});
