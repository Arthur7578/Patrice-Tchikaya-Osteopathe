import type { Booking, Phone, PracticeLocation, SiteContent } from "./types";

/**
 * Nom de lieu d'un cabinet, tel qu'on le cherche : « Dudelange », « Luxembourg-Gare » (ville + quartier). Nom propre :
 * jamais traduit.
 */
export const placeName = (location: PracticeLocation) =>
  location.district ? `${location.locality}-${location.district}` : location.locality;

/** Lieux de consultation, sans doublon, dans l'ordre des cabinets : « Dudelange », « Luxembourg-Gare ». */
export const placeNames = (content: SiteContent): string[] => [...new Set(content.locations.map(placeName))];

/**
 * Villes des cabinets, sans doublon ni quartier : « Dudelange », « Luxembourg ». Pour schema.org (`City`), où un
 * quartier comme « Luxembourg-Gare » n'est pas une ville.
 */
export const cityNames = (content: SiteContent): string[] => [...new Set(content.locations.map((l) => l.locality))];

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

/**
 * Cabinets dans l'ordre d'affichage du site (infos pratiques, numéros) : du nord au sud, l'ordre de lecture de la carte
 * (DECISIONS 06/12/2026). Un cabinet sans GPS vient après ; à égalité, l'ordre de Notion. Le cabinet principal reste
 * `locations[0]` (pages juridiques, JSON-LD).
 */
export const northToSouth = (locations: PracticeLocation[]): PracticeLocation[] =>
  [...locations].sort((a, b) => (b.geo?.latitude ?? -90) - (a.geo?.latitude ?? -90));

/**
 * Vrai si le numéro d'un cabinet est le mobile du praticien (cabinet sans standard, ex. Luxembourg-Gare, DECISIONS
 * 07/12/2026) : on l'annonce alors « Mobile », pas « Cabinet ».
 */
export const isMobileLine = (content: SiteContent, phone: Phone | null): boolean =>
  phone !== null && phone.e164 === content.contact.mobilePhone?.e164;

/**
 * Numéros des cabinets qui en ont un, du nord au sud. Jamais le mobile ajouté d'office ; il n'y figure que s'il est
 * le numéro saisi pour un cabinet dans Notion.
 */
export const cabinetPhones = (content: SiteContent): { id: string; place: string; phone: Phone }[] =>
  northToSouth(content.locations).flatMap((l) => (l.phone ? [{ id: l.id, place: placeName(l), phone: l.phone }] : []));
