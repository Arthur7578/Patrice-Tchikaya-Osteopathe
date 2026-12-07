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

/**
 * Itinéraire sur Android : lien `geo:`, que le système ouvre avec l'application de navigation choisie par le visiteur
 * (sélecteur d'applications, ou celle réglée par défaut : Google Maps, Waze…). Par les coordonnées GPS si connues.
 */
export const geoDirectionsUri = (location: PracticeLocation) =>
  location.geo
    ? `geo:${location.geo.latitude},${location.geo.longitude}?q=${location.geo.latitude},${location.geo.longitude}(${encodeURIComponent(fullAddress(location))})`
    : `geo:0,0?q=${encodeURIComponent(fullAddress(location))}`;
