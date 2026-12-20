import { track } from "@vercel/analytics";
import type { Booking } from "@/lib/content/types";

/**
 * Emplacement du bouton de RDV cliqué : seule donnée envoyée avec l'événement (aucune donnée personnelle).
 * Sert à mesurer l'entrée dans le parcours de réservation, quel que soit le prestataire (voir docs/DECISIONS.md).
 */
export type BookingPlacement = "header" | "hero" | "mobile-bar" | "faq" | "infos" | "motif-hero" | "motif-cta" | "not-found";

export const BOOKING_CLICK_EVENT = "booking_click";
/** Clic sur un lien `tel:` (numéro d'un cabinet ou mobile du praticien) : contact par téléphone. */
export const PHONE_CLICK_EVENT = "phone_click";
/** Clic sur « Itinéraire » ou sur le plan du quartier d'un cabinet : intention de venir. */
export const DIRECTIONS_CLICK_EVENT = "directions_click";

/**
 * Envoie un événement de mesure (docs/mesure-growth.md) :
 * - Vercel Web Analytics (sans cookie, donc sans consentement) : `track()` ne fait rien si le script est absent ;
 * - dataLayer GTM, seulement s'il existe, c'est-à-dire seulement si le visiteur a accepté les cookies
 *   (`CookieConsent` crée `window.dataLayer` avec le script GTM). Un déclencheur est à créer dans GTM.
 * Une erreur de mesure ne doit jamais empêcher le RDV, l'appel ou l'itinéraire : tout est protégé.
 * Aucune donnée personnelle : seulement des emplacements, identifiants de cabinet et numéros professionnels.
 */
export function trackEvent(name: string, data: Record<string, string>, dataLayerData: Record<string, string>) {
  try {
    track(name, data);
  } catch {
    // mesure perdue, RDV intact
  }
  const dataLayer = (window as { dataLayer?: unknown }).dataLayer;
  if (Array.isArray(dataLayer)) {
    dataLayer.push({ event: name, ...dataLayerData });
  }
}

/** Compte un clic sur un bouton de RDV (emplacement et prestataire). */
export function trackBookingClick(placement: BookingPlacement, provider: Booking["provider"]) {
  trackEvent(BOOKING_CLICK_EVENT, { placement, provider }, { booking_placement: placement, booking_provider: provider });
}

/** Compte un appel : numéro composé (professionnel, au format E.164) et zone de la page. */
export function trackPhoneClick(number: string, zone: string) {
  trackEvent(PHONE_CLICK_EVENT, { number, zone }, { phone_number: number, phone_zone: zone });
}

/** Compte une demande d'itinéraire vers un cabinet (identifiant du cabinet). */
export function trackDirectionsClick(cabinet: string) {
  trackEvent(DIRECTIONS_CLICK_EVENT, { cabinet }, { directions_cabinet: cabinet });
}
