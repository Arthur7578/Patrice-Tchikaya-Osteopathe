import { fullAddress } from "@/lib/content/locations";
import type { PracticeLocation } from "@/lib/content/types";

/** Lien « voir sur la carte » d'un cabinet (Maps URLs officielles, sans clé API). */
export const googleMapsSearchUrl = (practitionerName: string, location: PracticeLocation) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${practitionerName} ostéopathe, ${fullAddress(location)}`)}`;

/** Lien « itinéraire » vers un cabinet. */
export const googleMapsDirectionsUrl = (location: PracticeLocation) =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(fullAddress(location))}`;

/** Itinéraire dans Plans (Apple) : ouvre l'application sur iPhone et Mac, le site ailleurs. */
export const appleMapsDirectionsUrl = (location: PracticeLocation) =>
  `https://maps.apple.com/?daddr=${encodeURIComponent(fullAddress(location))}`;

/** Itinéraire dans Waze : par les coordonnées GPS si connues (plus précis), sinon par l'adresse. */
export const wazeDirectionsUrl = (location: PracticeLocation) =>
  location.geo
    ? `https://waze.com/ul?ll=${location.geo.latitude},${location.geo.longitude}&navigate=yes`
    : `https://waze.com/ul?q=${encodeURIComponent(fullAddress(location))}&navigate=yes`;
