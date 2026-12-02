import { fullAddress } from "@/lib/content/locations";
import type { PracticeLocation } from "@/lib/content/types";

/** Lien « voir sur la carte » d'un cabinet (Maps URLs officielles, sans clé API). */
export const googleMapsSearchUrl = (practitionerName: string, location: PracticeLocation) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${practitionerName} ostéopathe, ${fullAddress(location)}`)}`;

/** Lien « itinéraire » vers un cabinet. */
export const googleMapsDirectionsUrl = (location: PracticeLocation) =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(fullAddress(location))}`;
