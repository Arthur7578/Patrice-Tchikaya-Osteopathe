/**
 * Écarts entre Notion et l'instantané commité (src/content/notion/snapshot.ts) : modifications de Notion pas encore
 * publiées (commande /publier-notion). Sert à `notion:check`, lancé chaque matin par le contrôle de la production :
 * une issue « Modifications Notion non publiées », jamais un échec.
 */

const show = (value: unknown) => {
  const text = JSON.stringify(value) ?? "absent";
  return text.length > 90 ? `${text.slice(0, 87)}…` : text;
};

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

/** Une ligne par valeur différente, avec son chemin (« access.bus », « faq.2.answer »). */
export function contentDrift(snapshot: unknown, live: unknown, path = ""): string[] {
  if (isRecord(snapshot) && isRecord(live) && Array.isArray(snapshot) === Array.isArray(live)) {
    const keys = new Set([...Object.keys(snapshot), ...Object.keys(live)]);
    return [...keys].flatMap((key) => contentDrift(snapshot[key], live[key], path ? `${path}.${key}` : key));
  }
  return JSON.stringify(snapshot) === JSON.stringify(live) ? [] : [`${path} : publié ${show(snapshot)} ≠ Notion ${show(live)}`];
}
