import type { Booking, Geo, OpeningHoursRange, Phone, WeroRecipient } from "./types";

/** "[Mettre le tarif ex: 90 €]" ou vide => valeur non renseignée. */
export function isPlaceholder(value: string | null | undefined): boolean {
  const v = (value ?? "").trim();
  return v === "" || /^\[.*\]$/.test(v) || /mettre le|à compléter|a completer|todo/i.test(v);
}

export function cleanOptional(value: string | null | undefined): string | null {
  return isPlaceholder(value) ? null : (value ?? "").trim();
}

/** "3440 Dudelange, Luxembourg" | "L-3440 Dudelange" -> { postalCode, locality, countryName } */
export function parsePostalLine(value: string) {
  const m = value.trim().match(/^(?:L-)?(\d{4})\s+([^,]+?)(?:,\s*(.+))?$/i);
  if (!m) return null;
  return { postalCode: m[1], locality: m[2].trim(), countryName: (m[3] ?? "Luxembourg").trim() };
}

/**
 * Numéro des liens tel: et du JSON-LD : "+352 51 92 92" -> "+352519292". Le préfixe « 00 » devient « + » et le « (0) »
 * de la notation « +33 (0)1 … » disparaît ; sans « + » ni « 00 », « + » est ajouté ("352 51 92 92" -> "+352519292").
 * Le résultat n'est pas garanti valide : voir `isE164`.
 */
export function toE164(value: string): string {
  const digits = value.replace(/\(0\)/g, "").replace(/[^\d+]/g, "").replace(/^00/, "+");
  return digits.startsWith("+") ? digits : `+${digits}`;
}

/** Forme E.164 : « + », indicatif sans 0 initial, 7 à 15 chiffres en tout. */
export const isE164 = (value: string) => /^\+[1-9]\d{6,14}$/.test(value);

/**
 * Numéro optionnel, indicatif international obligatoire : "+352 691 044 147" -> { display, e164: "+352691044147" }.
 * Sans « + » ou illisible -> null (sans indicatif, "691 044 147" deviendrait "+691…" : la Micronésie).
 */
export function parsePhone(value: string | null | undefined): Phone | null {
  if (isPlaceholder(value)) return null;
  const display = value!.trim();
  const e164 = toE164(display);
  return display.startsWith("+") && isE164(e164) ? { display, e164 } : null;
}

/** Hôtes Cal.com connus (UE et global) : seuls ceux-ci activent l'intégration embarquée. */
const CAL_HOSTS = new Set(["cal.eu", "app.cal.eu", "cal.com", "app.cal.com"]);

/**
 * Analyse l'URL de réservation (Notion : `Url_Booking`), pensée pour être générique et
 * configurable : n'importe quelle URL de prise de RDV est acceptée et devient un vrai lien
 * `<a href>` (règle 6). Seuls les hôtes Cal.com connus sont enrichis en popup / agenda inline
 * (§9) ; tout autre prestataire (Doctena, Calendly, un futur outil…) reste en lien simple —
 * changer de prestataire ne demande donc aucun changement de code, juste une nouvelle URL
 * dans Notion.
 */
export function parseBookingUrl(value: string): Booking | null {
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  const host = url.hostname.replace(/^www\./, "");
  const calLink = url.pathname.replace(/^\/+|\/+$/g, "");
  if (!CAL_HOSTS.has(host) || !calLink) {
    return { url: url.toString(), provider: "generic", calLink: null, calOrigin: null };
  }
  const calOrigin = host === "cal.eu" || host === "app.cal.eu" ? "https://app.cal.eu" : "https://app.cal.com";
  return { url: url.toString(), provider: "cal", calLink, calOrigin };
}

const PLUS_CODE_ALPHABET = "23456789CFGHJMPQRVWX";

/**
 * Plus Code complet (Open Location Code, ex. « 8FX8J44G+68 », tel que copié depuis Google Maps) -> centre de sa zone.
 * Seuls les codes complets sont acceptés : un code court (« J44G+68 Luxembourg ») dépend d'un lieu de référence.
 * Précision d'un code à 10 chiffres : environ 14 m. Algorithme : https://github.com/google/open-location-code
 */
export function decodePlusCode(value: string): Geo | null {
  const code = value.trim().toUpperCase();
  const m = code.match(/^([2-9CFGHJMPQRVWX]{8})\+([2-9CFGHJMPQRVWX]{2,3})?$/);
  if (!m) return null;
  const digits = m[1] + (m[2] ?? "");
  // Premier chiffre de latitude ≤ 8 (180° / 20°), premier chiffre de longitude ≤ 17 (360° / 20°).
  if (PLUS_CODE_ALPHABET.indexOf(digits[0]!) > 8 || PLUS_CODE_ALPHABET.indexOf(digits[1]!) > 17) return null;
  let south = -90;
  let west = -180;
  let size = 20; // degrés couverts par une paire de chiffres
  const pairs = Math.min(digits.length, 10);
  for (let i = 0; i < pairs; i += 2) {
    south += PLUS_CODE_ALPHABET.indexOf(digits[i]!) * size;
    west += PLUS_CODE_ALPHABET.indexOf(digits[i + 1]!) * size;
    if (i + 2 < pairs) size /= 20;
  }
  let latSize = size;
  let lngSize = size;
  if (digits.length === 11) {
    // 11e chiffre : grille de 4 lignes × 5 colonnes dans la dernière case.
    const n = PLUS_CODE_ALPHABET.indexOf(digits[10]!);
    latSize = size / 5;
    lngSize = size / 4;
    south += Math.floor(n / 4) * latSize;
    west += (n % 4) * lngSize;
  }
  const round = (x: number) => Math.round(x * 1e6) / 1e6;
  return { latitude: round(south + latSize / 2), longitude: round(west + lngSize / 2) };
}

/**
 * "49.481194, 6.084361" ou Plus Code complet "8FX8J44G+68" -> { latitude, longitude } ; hors bornes ou illisible -> null
 */
export function parseGeo(value: string | null | undefined): Geo | null {
  if (isPlaceholder(value)) return null;
  const plus = decodePlusCode(value!);
  if (plus) return plus;
  const m = value!.trim().match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
  if (!m) return null;
  const latitude = Number(m[1]);
  const longitude = Number(m[2]);
  if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) return null;
  return { latitude, longitude };
}

/**
 * Coordonnées Wero (Notion : `Wero_Numero_Ou_Email`) : Wero accepte un numéro de mobile ou une
 * adresse e-mail. La saisie de Notion est gardée telle quelle pour l'affichage ("+352 691 123 456").
 * Illisible ou placeholder -> null (rien n'est publié plutôt qu'une coordonnée fausse).
 */
export function parseWeroRecipient(value: string | null | undefined): WeroRecipient | null {
  if (isPlaceholder(value)) return null;
  const v = value!.trim();
  if (v.includes("@")) return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? { value: v, kind: "email" } : null;
  const digits = v.replace(/\D/g, "");
  const phoneLike = /^\+?[\d\s().-]+$/.test(v);
  return phoneLike && digits.length >= 8 && digits.length <= 15 ? { value: v, kind: "phone" } : null;
}

/** "5 / 5" | "4,5" | "5" -> 5 | 4.5 ; hors [0,5] ou illisible -> null */
export function parseRating(value: string | null | undefined): number | null {
  if (isPlaceholder(value)) return null; // « [À COMPLÉTER : ex. 5,0] » ne doit jamais devenir une note
  const m = value!.replace(",", ".").match(/\d+(?:\.\d+)?/);
  if (!m) return null;
  const n = Number(m[0]);
  return n >= 0 && n <= 5 ? n : null;
}

export function parseInteger(value: string | null | undefined): number | null {
  if (isPlaceholder(value)) return null;
  const m = value!.match(/\d+/);
  return m ? Number(m[0]) : null;
}

/**
 * Liste saisie dans une cellule Notion : un élément par ligne (Maj+Entrée) ou séparé par « ; ».
 * Puces tapées à la main (« - », « • », « * ») retirées ; éléments vides ignorés.
 * Une cellule qui contient encore un texte d'attente (« à compléter »…) donne une liste vide, en entier :
 * ce texte contient lui-même des « ; » et ne doit jamais être publié par morceaux (consigne Notion :
 * « remplacer tout ce texte »).
 */
export function parseList(value: string | null | undefined): string[] {
  if (isPlaceholder(value)) return [];
  return value!
    .split(/[\n;]+/)
    .map((item) => item.replace(/^\s*[-•*]\s*/, "").trim())
    .filter((item) => !isPlaceholder(item));
}

/** "Yves Schweicher" -> "Yves S." ; "Michelle" -> "Michelle" (minimisation des données patient) */
export function formatReviewAuthor(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return parts[0] ?? "Patient";
  return `${parts[0]} ${parts[parts.length - 1].charAt(0).toUpperCase()}.`;
}

export function normalizeSlug(value: string): string | null {
  const slug = value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug.length > 0 ? slug : null;
}

const DAY_ORDER = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"] as const;
type Day = (typeof DAY_ORDER)[number];

const DAY_TOKEN = /\b(?:(lun|mar|mer|jeu|ven|sam|dim)[a-z]*|(mo|tu|we|th|fr|sa|su))\b/g;
const DAY_BY_PREFIX: Record<string, Day> = {
  lun: "Mo", mar: "Tu", mer: "We", jeu: "Th", ven: "Fr", sam: "Sa", dim: "Su",
  mo: "Mo", tu: "Tu", we: "We", th: "Th", fr: "Fr", sa: "Sa", su: "Su",
};
/** Ce qui peut séparer deux jours d'une plage : « au », « à », « - », « jusqu'au »… */
const RANGE_CONNECTOR = /^\s*(?:-|–|—|a|au|jusqu'?a|jusqu'?au|to)\s*$/;
const TIME_TOKEN = /\b(\d{1,2})\s*(?::|h)\s*(\d{2})?\b/g;

const normalize = (value: string) =>
  value.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[’‘`]/g, "'");

/** Mention d'un jour fermé, après `normalize` (sans accents) : « fermé », « fermée(s) », « closed ». */
const CLOSED = /\b(?:fermee?s?|closed)\b/;

/**
 * Ligne d'un jour fermé, sans horaire : « Dimanche : fermé », « samedi et dimanche fermés ». Aucune plage n'en
 * sort : en JSON-LD, un jour absent est un jour fermé (schema.org).
 */
export function isClosedDayLine(line: string): boolean {
  const text = normalize(line);
  return CLOSED.test(text) && !/\d/.test(text) && parseDays(text.replace(CLOSED, "")) !== null;
}

/** Lignes brutes d'un champ horaires (séparées par « ; » ou un retour à la ligne). */
export function splitOpeningLines(value: string | null | undefined): string[] {
  if (isPlaceholder(value)) return [];
  return value!.split(/[;\n]+/).map((c) => c.trim()).filter(Boolean);
}

/** « lundi au vendredi » -> Mo..Fr ; « lundi, mercredi » -> Mo, We ; null si aucun jour reconnu. */
function parseDays(text: string): Day[] | null {
  const tokens = [...text.matchAll(DAY_TOKEN)];
  if (tokens.length === 0) return null;
  const days: Day[] = [];
  let rangeFromPrevious = false;
  tokens.forEach((token, i) => {
    const day = DAY_BY_PREFIX[token[1] ?? token[2]];
    if (rangeFromPrevious) {
      const from = DAY_ORDER.indexOf(days[days.length - 1]);
      days.push(...DAY_ORDER.slice(from + 1, DAY_ORDER.indexOf(day) + 1));
    } else {
      days.push(day);
    }
    const next = tokens[i + 1];
    rangeFromPrevious = next !== undefined && RANGE_CONNECTOR.test(text.slice(token.index + token[0].length, next.index));
  });
  return [...new Set(days)];
}

/**
 * Lecture tolérante des horaires saisis dans Notion (clé Horaires). Accepte notamment :
 * « Mo-Fr 08:30-19:00; Sa 08:30-12:30 », « Lundi au Vendredi, de 08:30-19:00 ; Samedi de 8h30 à 12h30 »,
 * plusieurs plages par ligne (pause déjeuner), jours fermés (« Dimanche : fermé », ignorés). Retourne null si une
 * ligne est incompréhensible : l'affichage utilise alors le texte brut (`splitOpeningLines`) et seul le JSON-LD est omis.
 */
export function parseOpeningHours(value: string | null | undefined): OpeningHoursRange[] | null {
  const ranges: OpeningHoursRange[] = [];
  for (const line of splitOpeningLines(value)) {
    if (isClosedDayLine(line)) continue;
    const text = normalize(line);
    const times = [...text.matchAll(TIME_TOKEN)];
    if (times.length < 2 || times.length % 2 !== 0) return null;
    const days = parseDays(text.slice(0, times[0].index));
    if (!days) return null;
    const hhmm = (m: RegExpMatchArray) => {
      const h = Number(m[1]);
      const min = Number(m[2] ?? "0");
      return h > 24 || min > 59 ? null : `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
    };
    for (let i = 0; i < times.length; i += 2) {
      const opens = hhmm(times[i]);
      const closes = hhmm(times[i + 1]);
      if (!opens || !closes || closes <= opens) return null;
      ranges.push({ days, opens, closes });
    }
  }
  return ranges.length > 0 ? ranges : null;
}

export type PageKind = "motif" | "guide";

/**
 * Colonne « Type » de Motifs_Consultation : « Motif » (ou vide, comme avant l'ajout de la colonne) =
 * motif de consultation ; « Page d'information » = page sans carte sur l'accueil. Sans accents ni
 * casse. Valeur inconnue : motif (`known: false`, pour avertir) plutôt que de masquer une ligne.
 */
export function parsePageKind(value: string | null | undefined): { kind: PageKind; known: boolean } {
  const v = (value ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  if (v === "" || v === "motif") return { kind: "motif", known: true };
  if (/^(page d.?information|guide|information)$/.test(v)) return { kind: "guide", known: true };
  return { kind: "motif", known: false };
}
