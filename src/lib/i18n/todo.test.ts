import { describe, expect, it } from "vitest";
import { FALLBACK_CONTENT as C } from "@/lib/content/fallback";
import type { SiteContent } from "@/lib/content/types";
import { translatableTexts } from "./localize";
import type { Translations } from "./repo";
import { fieldTexts, pruneTranslations, slugTodo, translationProblems, translationTodo, unusedTranslations } from "./todo";

/** Toutes les langues traduites « [xx]texte » pour chaque texte de `content`. */
const full = (content: SiteContent) => {
  const make = (l: string): Translations => Object.fromEntries([...translatableTexts(content).keys()].map((t) => [t, `[${l}]${t}`]));
  return { de: make("de"), en: make("en"), lb: make("lb"), pt: make("pt") };
};

describe("translationTodo", () => {
  it("tout traduit : rien à faire", () => {
    expect(translationTodo(C, full(C))).toEqual([]);
  });

  it("texte modifié : langues manquantes, avec l'ancien texte du champ et ses traductions", () => {
    const next = structuredClone(C) as SiteContent;
    next.faq[0]!.answer = "Nouvelle réponse.";
    const translations = full(C);
    delete translations.pt[C.faq[0]!.answer];
    const [item, ...rest] = translationTodo(next, translations, C);
    expect(rest).toEqual([]);
    expect(item).toEqual({
      field: "faq.0.a",
      fr: "Nouvelle réponse.",
      missing: ["de", "en", "lb", "pt"],
      previous: { fr: C.faq[0]!.answer, translations: { de: `[de]${C.faq[0]!.answer}`, en: `[en]${C.faq[0]!.answer}`, lb: `[lb]${C.faq[0]!.answer}` } },
    });
  });

  it("texte traduit sauf dans une langue : signalé pour cette langue seulement", () => {
    const translations = full(C);
    delete translations.lb[C.seo.h1];
    expect(translationTodo(C, translations)).toEqual([{ field: "seo.h1", fr: C.seo.h1, missing: ["lb"] }]);
  });

  it("texte nouveau (champ absent avant) : pas de contexte", () => {
    const next = structuredClone(C) as SiteContent;
    next.faq.push({ question: "Nouvelle question ?", answer: "Oui." });
    const items = translationTodo(next, full(C), C);
    expect(items.map((i) => [i.field, i.previous])).toEqual([
      [`faq.${C.faq.length}.q`, undefined],
      [`faq.${C.faq.length}.a`, undefined],
    ]);
  });
});

describe("traductions inutilisées", () => {
  it("listées par langue, retirées par pruneTranslations (clés triées)", () => {
    const translations = full(C);
    translations.en["Ancien texte"] = "Old text";
    expect(unusedTranslations(C, translations).en).toEqual(["Ancien texte"]);
    expect(unusedTranslations(C, translations).de).toEqual([]);
    const pruned = pruneTranslations(C, translations.en);
    expect(pruned["Ancien texte"]).toBeUndefined();
    expect(Object.keys(pruned)).toEqual([...Object.keys(pruned)].sort());
  });
});

describe("translationProblems", () => {
  it("balise perdue ou médecin ajouté : signalés avec la langue", () => {
    const translations = full(C);
    const tagged = [...translatableTexts(C).keys()].find((t) => t.includes("<b>"));
    if (tagged) translations.de[tagged] = tagged.replace(/<\/?b>/g, "");
    translations.en[C.seo.h1] = "Doctor in Dudelange";
    const problems = translationProblems(C, translations);
    expect(problems.some((p) => p.startsWith("en ") && p.includes("doctor"))).toBe(true);
    if (tagged) expect(problems.some((p) => p.startsWith("de ") && p.includes("tags"))).toBe(true);
  });

  it("traductions correctes : aucun problème", () => {
    expect(translationProblems(C, full(C))).toEqual([]);
  });
});

describe("slugTodo", () => {
  it("page publiée sans slug enregistré : langues manquantes ; enregistrée : rien", () => {
    const motif = C.motifs.find((m) => m.page) ?? { ...C.motifs[0]!, page: { lastEdited: "2026-01-01T00:00:00.000Z", blocks: [], wordCount: 300 } };
    const content = { ...C, motifs: [motif], guides: [] } as SiteContent;
    expect(slugTodo(content, [])).toEqual([{ pageKey: `slug-${motif.slug}`, frSlug: motif.slug, title: motif.title, missing: ["de", "en", "lb", "pt"] }]);
    const records = (["de", "en", "lb", "pt"] as const).map((locale) => ({ pageKey: `slug-${motif.slug}`, frSlug: motif.slug, locale, slug: `x-${locale}`, createdAt: 1 }));
    expect(slugTodo(content, records)).toEqual([]);
  });
});

describe("fieldTexts", () => {
  it("champ → texte, préfixé du lot pour les pages détaillées", () => {
    expect(fieldTexts(C).get("seo.h1")).toBe(C.seo.h1);
  });
});

describe("todo : cas limites", () => {
  it("champ inchangé mais pas encore traduit : pas d'ancien texte ; ancien texte sans traduction dans une langue : langue omise", () => {
    const translations = full(C);
    delete translations.de[C.seo.h1];
    expect(translationTodo(C, translations, C)).toEqual([{ field: "seo.h1", fr: C.seo.h1, missing: ["de"] }]);
  });

  it("ancien texte traduit dans certaines langues seulement : contexte limité à ces langues (aucune entrée vide)", () => {
    const next = structuredClone(C) as SiteContent;
    next.seo.h1 = "Nouveau titre";
    const translations = full(C);
    delete translations.pt[C.seo.h1];
    const item = translationTodo(next, translations, C).find((i) => i.field === "seo.h1")!;
    expect(Object.keys(item.previous!.translations)).toEqual(["de", "en", "lb"]);
  });

  it("pruneTranslations garde les traductions utilisées", () => {
    const translations = full(C);
    expect(pruneTranslations(C, translations.en)).toEqual(translations.en);
  });

  it("titre de docteur devant le nom du praticien : signalé ; texte pas encore traduit : pas un problème ; texte long tronqué à 80 caractères", () => {
    const translations = full(C);
    const name = C.practitioner.name.split(" ").at(-1)!;
    translations.en[C.seo.h1] = `Dr ${name}, Dudelange`;
    delete translations.de[C.seo.heroSubtitle];
    const long = [...translatableTexts(C).keys()].find((t) => t.length > 100)!;
    translations.pt[long] = "";
    expect(translationProblems(C, translations)).toEqual([
      expect.stringMatching(/^en « .* » : doctor /),
      expect.stringMatching(/^en « .* » : title /),
      `pt « ${long.slice(0, 80)} » : missing (the translation is missing or empty)`,
    ]);
  });
});

describe("fieldTexts : pages détaillées", () => {
  it("clé préfixée du lot de la page (« page:<slug>.<bloc> »)", () => {
    const page = { lastEdited: "2026-01-01T00:00:00.000Z", wordCount: 300, blocks: [{ type: "paragraph" as const, text: [{ text: "Corps de la page" }] }] };
    const content = { ...C, motifs: [{ ...C.motifs[0]!, page }] } as SiteContent;
    expect(fieldTexts(content).get(`page:${C.motifs[0]!.slug}.0`)).toBe("Corps de la page");
  });
});
