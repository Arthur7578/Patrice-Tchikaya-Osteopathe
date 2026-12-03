import { countDoctorMentions, doctorMentions, hasTitleBeforeName } from "./rules";

/** Lot de textes : clé → texte. */
export type TextBatch = Record<string, string>;

/** Problème d'une traduction : clé concernée (null = réponse entière), type, et explication. */
export type Problem = { key: string | null; code: "json" | "missing" | "tags" | "doctor" | "title"; reason: string };

/** Balises d'une chaîne, dans l'ordre (pour vérifier que la traduction les conserve). */
const tagsOf = (text: string) => (text.match(/<\/?(?:a|b|i|code)(?: n="\d+")?>/g) ?? []).sort();

/**
 * Vérifie une traduction (`npm run i18n:check`, lancé par la CI et par /publier-notion) : mêmes clés, aucun texte vide,
 * balises conservées, et règle 10. Parler d'un médecin reste permis (« consultez un médecin en cas d'urgence » se
 * traduit fidèlement) ; ce qui est refusé : une traduction qui mentionne un médecin plus souvent que le français
 * (l'ostéopathe présenté comme médecin), ou un titre de docteur accolé au nom du praticien que le français n'a pas.
 * Renvoie la liste des problèmes (vide = traduction acceptée).
 */
export function validateTranslation(source: TextBatch, translated: unknown, names: string[] = []): Problem[] {
  if (!translated || typeof translated !== "object") return [{ key: null, code: "json", reason: "the reply was not a JSON object" }];
  const out = translated as Record<string, unknown>;
  const problems: Problem[] = [];
  for (const [key, text] of Object.entries(source)) {
    const value = out[key];
    if (typeof value !== "string" || !value.trim()) {
      problems.push({ key, code: "missing", reason: "the translation is missing or empty" });
      continue;
    }
    if (tagsOf(value).join() !== tagsOf(text).join()) {
      problems.push({ key, code: "tags", reason: "the inline tags differ from the French text; keep exactly the same tags" });
    }
    const added = doctorMentions(value).slice(countDoctorMentions(text));
    if (added.length > 0) {
      problems.push({
        key,
        code: "doctor",
        reason: `it mentions a doctor (${added.map((w) => `"${w}"`).join(", ")}) more often than the French text does; the osteopath must never be presented as a doctor, so translate without that mention`,
      });
    }
    if (hasTitleBeforeName(value, names) && !hasTitleBeforeName(text, names)) {
      problems.push({ key, code: "title", reason: "it gives the practitioner a doctor title; remove it" });
    }
  }
  return problems;
}
