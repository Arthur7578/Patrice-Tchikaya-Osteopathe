/**
 * Appareils de l'équipe (Arthur, Patrice) : leurs visites ne doivent pas entrer dans la mesure d'audience.
 * Le cookie n'est posé qu'en ouvrant /api/hors-mesure, jamais pour un visiteur. Il est posé par le serveur : Safari
 * efface au bout de 7 jours ce qu'un script enregistre, pas un cookie de la réponse HTTP.
 */
export const EXCLUSION_PATH = "/api/hors-mesure";
export const EXCLUSION_COOKIE = "hors-mesure";
/** 400 jours : durée maximale acceptée par Chrome. Rouvrir le lien repart de zéro. */
export const EXCLUSION_MAX_AGE = 60 * 60 * 24 * 400;

/** `cookies` : valeur de `document.cookie`. */
export const isExcluded = (cookies: string): boolean => cookies.split("; ").includes(`${EXCLUSION_COOKIE}=1`);
