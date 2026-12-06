import { NOTION_SNAPSHOT } from "@/content/notion/snapshot";
import { toTestContent } from "./snapshot-file";
import type { SiteContent } from "./types";

/**
 * Contenu des tests unitaires et valeur de départ des champs obligatoires vides dans Notion (`fetchSiteContent`) :
 * l'instantané Notion commité (`src/content/notion/snapshot.ts`), sans URL des photos, identifiants de page ni pages
 * d'information. Le site, lui, est construit à partir de l'instantané complet (`getSiteContent`).
 */
export const FALLBACK_CONTENT: SiteContent = toTestContent(NOTION_SNAPSHOT);
