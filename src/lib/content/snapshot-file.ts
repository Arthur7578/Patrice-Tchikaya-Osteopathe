/**
 * Instantané Notion commité dans le dépôt (`src/content/notion/snapshot.ts`) : seule source du contenu du site
 * (DECISIONS 03/12, issue #52). `npm run content:pull` le réécrit d'après Notion ; ce module ne contient que la logique
 * pure (sérialisation), le script lit Notion et écrit le fichier.
 */
import type { ImageSlot, SiteContent, SiteImage } from "./types";

/** Chemin de l'instantané. */
export const SNAPSHOT_FILE = "src/content/notion/snapshot.ts";

/**
 * Contenu des tests unitaires (`FALLBACK_CONTENT`) : l'instantané sans les URL des photos (les tests vérifient les
 * placeholders, photos des cabinets comprises), sans identifiants de page Notion ni pages d'information (tests indépendants de ces pages).
 */
export function toTestContent(content: SiteContent): SiteContent {
  const images = Object.fromEntries(
    Object.entries(content.images).map(([slot, image]) => [slot, { ...image, src: null }]),
  ) as Record<ImageSlot, SiteImage>;
  return {
    ...content,
    images,
    guides: [],
    motifs: content.motifs.map((motif) => ({ ...motif, notionPageId: null })),
    locations: content.locations.map((location) => (location.image ? { ...location, image: { ...location.image, src: null } } : location)),
  };
}

const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;

function emit(value: unknown, indent: string): string {
  if (value === null) return "null";
  if (typeof value === "string") return JSON.stringify(value);
  if (typeof value === "boolean") return String(value);
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error(`Nombre non sérialisable : ${value}`);
    return String(value);
  }
  const inner = `${indent}  `;
  if (Array.isArray(value)) {
    if (value.length === 0) return "[]";
    return `[\n${value.map((item) => `${inner}${emit(item, inner)},`).join("\n")}\n${indent}]`;
  }
  if (typeof value === "object") {
    // Clés triées : le fichier ne dépend pas de l'ordre de construction du contenu, deux synchronisations
    // identiques donnent exactement le même texte.
    const entries = Object.entries(value)
      .filter(([, item]) => item !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    if (entries.length === 0) return "{}";
    const lines = entries.map(([key, item]) => `${inner}${IDENTIFIER.test(key) ? key : JSON.stringify(key)}: ${emit(item, inner)},`);
    return `{\n${lines.join("\n")}\n${indent}}`;
  }
  throw new Error(`Valeur non sérialisable : ${typeof value}`);
}

const HEADER = `// FICHIER GÉNÉRÉ par \`npm run content:pull\` (commande /publier-notion). Ne pas modifier à la main : la prochaine
// récupération écraserait la modification. Pour changer un texte, le modifier dans Notion, puis lancer /publier-notion.
//
// Contenu français du site, tel que Notion le donnait à la récupération : seule source du build (issue #52).
import type { SiteContent } from "@/lib/content/types";

`;

/** Texte complet de l'instantané pour ce contenu. */
export function serializeSnapshot(content: SiteContent): string {
  return `${HEADER}export const NOTION_SNAPSHOT: SiteContent = ${emit(content, "")};\n`;
}
