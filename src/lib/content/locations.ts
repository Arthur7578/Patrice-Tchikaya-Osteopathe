import type { Booking, PracticeLocation, SiteContent } from "./types";

/**
 * Nom de lieu d'un cabinet, tel qu'on le cherche : « Dudelange », « Luxembourg-Gare » (ville + quartier). Nom propre :
 * jamais traduit.
 */
export const placeName = (location: PracticeLocation) =>
  location.district ? `${location.locality}-${location.district}` : location.locality;

/** Lieux de consultation, sans doublon, dans l'ordre des cabinets : « Dudelange », « Luxembourg-Gare ». */
export const placeNames = (content: SiteContent): string[] => [...new Set(content.locations.map(placeName))];

/** Cabinet principal (le premier de Notion) : adresse des pages juridiques. */
export const mainLocation = (content: SiteContent): PracticeLocation => content.locations[0]!;

/** Lien de RDV d'un cabinet : le sien, sinon le lien général. */
export const locationBooking = (content: SiteContent, location: PracticeLocation): Booking =>
  location.booking ?? content.booking;

/** Vrai si au moins un cabinet a un lien de RDV différent du lien général : un bouton par cabinet est alors affiché. */
export const hasPerLocationBooking = (content: SiteContent) =>
  content.locations.some((l) => locationBooking(content, l).url !== content.booking.url);

/** Fiches Google des cabinets (liens « avis », `sameAs`), sans doublon. */
export const googleBusinessUrls = (content: SiteContent): string[] => [
  ...new Set(content.locations.map((l) => l.googleBusinessUrl).filter((u): u is string => Boolean(u))),
];

/** Adresse postale sur une ligne : « 46 Avenue Grande-Duchesse Charlotte, 3440 Dudelange, Luxembourg ». */
export const fullAddress = (location: PracticeLocation) =>
  `${location.street}, ${location.postalCode} ${location.locality}, ${location.countryName}`;
