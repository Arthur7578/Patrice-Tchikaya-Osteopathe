import { describe, expect, it } from "vitest";
import { FALLBACK_CONTENT as C } from "@/lib/content/fallback";
import { NOTION_SNAPSHOT } from "@/content/notion/snapshot";
import { localizeContent, translatableTexts } from "./localize";
import { TRANSLATIONS } from "./repo";

/** Traductions factices : « [pt]texte » pour chaque texte à traduire du contenu. */
const fake = (locale: string) => Object.fromEntries([...translatableTexts(C).keys()].map((t) => [t, `[${locale}]${t}`]));

describe("localizeContent (traductions du dépôt)", () => {
  it("applique la traduction de chaque texte, rangée par texte français", () => {
    const out = localizeContent(C, "pt", fake("pt"));
    expect(out.locale).toBe("pt");
    expect(out.seo.h1).toBe(`[pt]${C.seo.h1}`);
    expect(out.faq[0]!.answer).toBe(`[pt]${C.faq[0]!.answer}`);
  });

  it("texte sans traduction : reste en français, jamais vide", () => {
    const translations = fake("en");
    delete translations[C.seo.h1];
    const out = localizeContent(C, "en", translations);
    expect(out.seo.h1).toBe(C.seo.h1);
    expect(out.seo.heroSubtitle).toBe(`[en]${C.seo.heroSubtitle}`);
  });

  it("réordonner la FAQ dans Notion ne mélange pas les traductions (clé = texte français)", () => {
    const reordered = { ...C, faq: [...C.faq].reverse() };
    const out = localizeContent(reordered, "de", fake("de"));
    expect(out.faq.map((f) => f.question)).toEqual(reordered.faq.map((f) => `[de]${f.question}`));
  });

  it("champs jamais traduits : nom du praticien, téléphone, fiche Google", () => {
    const out = localizeContent(C, "lb", fake("lb"));
    expect(out.practitioner.name).toBe(C.practitioner.name);
    expect(out.contact.phoneDisplay).toBe(C.contact.phoneDisplay);
    expect(out.locations.map((l) => l.googleBusinessUrl)).toEqual(C.locations.map((l) => l.googleBusinessUrl));
  });

  it("traductions par défaut : celles du dépôt", () => {
    expect(localizeContent(C, "en").seo.h1).toBe(TRANSLATIONS.en[C.seo.h1] ?? C.seo.h1);
  });
});

describe("translatableTexts", () => {
  it("dédoublonne et donne le premier champ de chaque texte, préfixé du lot pour les pages détaillées", () => {
    const texts = translatableTexts(NOTION_SNAPSHOT);
    expect(texts.get(NOTION_SNAPSHOT.seo.h1)).toBe("seo.h1");
    const page = NOTION_SNAPSHOT.motifs.find((m) => m.page)!;
    expect([...texts.values()].some((key) => key.startsWith(`page:${page.slug}.`))).toBe(true);
  });
});

describe("traductions commitées", () => {
  it.each(["de", "en", "lb", "pt"] as const)("%s : chaque texte de l'instantané est traduit", (locale) => {
    const missing = [...translatableTexts(NOTION_SNAPSHOT).keys()].filter((t) => TRANSLATIONS[locale][t] === undefined);
    expect(missing).toEqual([]);
  });
});

describe("translatableTexts : texte répété", () => {
  it("garde le premier champ où il apparaît", () => {
    const twice = { ...C, seo: { ...C.seo, heroSubtitle: C.seo.h1 } };
    expect(translatableTexts(twice).get(C.seo.h1)).toBe("seo.h1");
  });
});
