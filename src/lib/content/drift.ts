/**
 * Écarts entre le contenu lu dans Notion et le contenu de secours (fallback.ts), pour savoir quand ce dernier
 * est en retard. Sert à `notion:check` (contrôle quotidien de la production) : un avertissement, jamais un échec.
 */

/**
 * Chemins non comparés : l'identifiant de page Notion, les URL des photos et les photos des cabinets (volontairement
 * absentes du secours),
 * et les pages d'information (`guides`), non recopiées dans le secours : texte de santé relu par Patrice dans
 * Notion seulement.
 */
const IGNORED = [/^motifs\.\d+\.notionPageId$/, /^images\.\w+\.src$/, /^locations\.\d+\.image(\.|$)/, /^guides(\.|$)/];

const show = (value: unknown) => {
  const text = JSON.stringify(value) ?? "absent";
  return text.length > 90 ? `${text.slice(0, 87)}…` : text;
};

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

/** Une ligne par valeur différente, avec son chemin (« access.bus », « faq.2.answer »). */
export function contentDrift(fallback: unknown, live: unknown, path = ""): string[] {
  if (IGNORED.some((pattern) => pattern.test(path))) return [];
  if (isRecord(fallback) && isRecord(live) && Array.isArray(fallback) === Array.isArray(live)) {
    const keys = new Set([...Object.keys(fallback), ...Object.keys(live)]);
    return [...keys].flatMap((key) => contentDrift(fallback[key], live[key], path ? `${path}.${key}` : key));
  }
  return JSON.stringify(fallback) === JSON.stringify(live) ? [] : [`${path} : secours ${show(fallback)} ≠ Notion ${show(live)}`];
}

/**
 * Écarts qui changent le parcours testé par la CI (lien de RDV et son prestataire, coordonnées des cabinets : nombre
 * de cabinets, adresse, téléphone, GPS, lien de RDV propre) : signalés dans une issue à part par le contrôle quotidien,
 * sans le faire échouer (docs/DECISIONS.md, 24/10/2026 et 02/12/2026). Horaires et accès n'en font pas partie.
 */
const CRITICAL =
  /^(booking|contact)(\.|$)|^locations(\.\d+(\.(id|street|postalCode|locality|district|countryCode|phone|geo|booking)(\.|$)|$)|$)/;

export const criticalDrift = (drift: string[]) => drift.filter((line) => CRITICAL.test(line.split(" : ")[0]!));
