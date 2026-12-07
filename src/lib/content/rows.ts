/**
 * Lignes de la section « Infos pratiques » (dont « acces », la ligne Adresse avec les liens de carte), dans l'ordre
 * d'affichage. Ordre fixé ici, plus dans Notion (DECISIONS 06/12/2026) : un déplacement involontaire dans Notion ne
 * doit pas désorganiser la section. Du plus court au plus long, l'adresse d'abord : adresse, téléphone, durée, tarif,
 * horaires (liste de 7 lignes, en dernier pour ne pas repousser le reste), puis les blocs repliés « Bon à savoir ».
 * `reglement` : la ligne « Règlement » (phrase `Info_Paiement` + lien vers /paiement).
 */
export const INFO_ROW_IDS = ["acces", "telephone", "duree", "tarif", "horaires", "reglement", "remboursement", "langues"] as const;
/** Lignes du bloc Accès d'un cabinet, dans l'ordre d'affichage (fixé ici) : transports en commun, puis voiture, puis PMR. */
export const ACCESS_ROW_IDS = ["adresse", "train", "bus", "parking", "pmr"] as const;

/**
 * Points rassurants sous les boutons du hero, dans l'ordre d'affichage. Patrice **choisit** les points affichés (clé
 * `Hero_Points` de `Informations_generales`) : seuls ceux listés apparaissent ; leur ordre est fixé ici, comme celui des
 * infos pratiques (DECISIONS 06/12/2026) : ce qu'on vit (durée), ce que ça coûte (tarif, remboursement), puis les
 * formalités. `duree` et `tarif` viennent de `Duree_Consultation` / `Tarif_Consultation` ; `tarif` est masqué tant que
 * le tarif n'est pas renseigné.
 */
export const HERO_POINT_IDS = ["duree", "tarif", "mutuelle", "ordonnance", "confirmation"] as const;
/** Sans clé `Hero_Points` (ou sans identifiant reconnu) : la sélection saisie dans Notion au 02/10/2026. */
export const DEFAULT_HERO_POINTS = ["duree", "tarif", "ordonnance", "confirmation"] as const;

export type InfoRowId = (typeof INFO_ROW_IDS)[number];
export type AccessRowId = (typeof ACCESS_ROW_IDS)[number];
export type HeroPointId = (typeof HERO_POINT_IDS)[number];

const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");

/** Identifiants reconnus dans la liste saisie, dans l'ordre et sans doublon ; les inconnus sont signalés puis ignorés. */
function parseIds<T extends string>(
  value: string | null | undefined,
  allowed: readonly T[],
  onUnknown?: (unknown: string) => void,
): T[] {
  const byName = new Map(allowed.map((id) => [normalize(id), id]));
  const chosen: T[] = [];
  for (const raw of (value ?? "").split(/[,;\n]+/)) {
    const name = raw.trim();
    if (!name || /^\[.*\]$/.test(name)) continue; // vide ou texte d'attente « [À COMPLÉTER …] »
    const id = byName.get(normalize(name));
    if (!id) onUnknown?.(name);
    else if (!chosen.includes(id)) chosen.push(id);
  }
  return chosen;
}

/**
 * Sélection saisie dans Notion -> uniquement les éléments listés, dans l'ordre de `allowed` (jamais l'ordre saisi) :
 * identifiants insensibles à la casse et aux accents ;
 * séparateurs : virgule, point-virgule, retour à la ligne ; inconnus signalés puis ignorés.
 * Liste vide ou sans identifiant reconnu : `defaults`.
 */
export function resolveRowSelection<T extends string>(
  value: string | null | undefined,
  allowed: readonly T[],
  defaults: readonly T[],
  onUnknown?: (unknown: string) => void,
): T[] {
  const chosen = parseIds(value, allowed, onUnknown);
  return allowed.filter((id) => (chosen.length > 0 ? chosen : defaults).includes(id));
}
