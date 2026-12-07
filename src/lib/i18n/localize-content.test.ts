import { COPY_FR } from "@/content/ui-copy";
import { describe, expect, it } from "vitest";
import { FALLBACK_CONTENT as C } from "@/lib/content/fallback";
import type { Booking, SiteContent } from "@/lib/content/types";
import { applySlugs, applyTranslations, collectTranslatable, localizeBooking, type TranslationGroups } from "./localize-content";

/** « Traduction » repérable : chaque texte préfixé par [EN]. */
const fakeTranslate = (groups: TranslationGroups): TranslationGroups =>
  Object.fromEntries(Object.entries(groups).map(([g, batch]) => [g, Object.fromEntries(Object.entries(batch).map(([k, v]) => [k, `[EN]${v}`]))]));

const withPage = (): SiteContent => ({
  ...C,
  guides: [
    {
      title: "Guide",
      slug: "guide",
      description: "Desc.",
      icon: "Sparkles",
      notionPageId: null,
      page: {
        wordCount: 300,
        lastEdited: "2026-10-01T00:00:00.000Z",
        blocks: [
          { type: "paragraph", text: [{ text: "Voir " }, { text: "le dos", href: "/mal-de-dos" }, { text: " ou " }, { text: "ce site", href: "https://exemple.test" }] },
          { type: "list", ordered: false, items: [[{ text: "un", bold: true }], [{ text: "deux", href: "/#faq" }]] },
          { type: "image", src: "https://img.test/a.jpg", alt: "Texte alternatif" },
          { type: "divider" },
        ],
      },
    },
  ],
});

describe("collectTranslatable", () => {
  const groups = collectTranslatable(withPage());

  it("un lot par thème et un lot par page détaillée (modifier une page ne fait retraduire qu'elle)", () => {
    expect(Object.keys(groups).sort()).toEqual(
      ["about", "cards", "faq", "general", "page:guide", "payment", "reviews", ...C.motifs.filter((m) => m.page).map((m) => `page:${m.slug}`)].sort(),
    );
  });

  it("contient les textes éditoriaux et les avis, jamais les noms propres, coordonnées, URL ni slugs", () => {
    const all = Object.values(groups).flatMap((batch) => Object.values(batch)).join("\n");
    expect(groups.general!["seo.h1"]).toBe(C.seo.h1);
    expect(groups.faq!["faq.0.q"]).toBe(C.faq[0]!.question);
    expect(groups["page:guide"]!["0"]).toBe('Voir <a n="0">le dos</a> ou <a n="1">ce site</a>');
    expect(groups["page:guide"]!["2.alt"]).toBe("Texte alternatif");
    expect(Object.values(groups.reviews!)).toEqual(C.reviews.map((r) => r.text));
    // Noms des cabinets : modèle écrit à la main par langue (ui-copy), jamais envoyés à l'API.
    for (const value of [C.practitioner.name, C.contact.phoneDisplay, ...C.locations.map((l) => l.street), ...C.locations.map((l) => l.name), "Dudelange", C.booking.url, "/mal-de-dos", ...C.reviews.map((r) => r.author)]) {
      expect(all.split("\n"), value).not.toContain(value);
    }
  });

  it("ignore les textes vides", () => {
    const groupsEmpty = collectTranslatable({ ...C, seo: { ...C.seo, heroSubtitle: "  " } });
    expect(groupsEmpty.general).not.toHaveProperty("seo.heroSubtitle");
  });
});

describe("applyTranslations", () => {
  const source = withPage();
  const out = applyTranslations(source, "en", fakeTranslate(collectTranslatable(source)));

  it("remplace les textes, garde le reste tel quel et marque la langue", () => {
    expect(out.locale).toBe("en");
    expect(out.seo.h1).toBe(`[EN]${C.seo.h1}`);
    expect(out.faq[0]!.answer).toBe(`[EN]${C.faq[0]!.answer}`);
    expect(out.about.expertises[0]!.title).toBe(`[EN]${C.about.expertises[0]!.title}`);
    expect(out.images.hero.alt).toBe(`[EN]${C.images.hero.alt}`);
    expect(out.practitioner.name).toBe(C.practitioner.name);
    expect(out.contact).toEqual(C.contact);
    const [dudelange] = out.locations;
    expect(dudelange).toEqual({
      ...C.locations[0]!,
      name: "Dudelange practice",
      hint: `[EN]${C.locations[0]!.hint}`,
      countryName: `[EN]${C.locations[0]!.countryName}`,
      openingHoursLines: C.locations[0]!.openingHoursLines.map((l) => `[EN]${l}`),
      access: Object.fromEntries(Object.entries(C.locations[0]!.access).map(([k, v]) => [k, `[EN]${v}`])),
    });
    // Adresse, ville et quartier jamais traduits.
    expect(out.locations[1]).toMatchObject({ name: "Luxembourg-Gare practice", street: C.locations[1]!.street, locality: "Luxembourg", district: "Gare" });
    expect(out.reviews).toEqual(C.reviews.map((r) => ({ ...r, text: `[EN]${r.text}`, translated: true })));
    expect(out.motifs.map((m) => m.slug)).toEqual(C.motifs.map((m) => m.slug));
  });

  it("nom des cabinets : modèle de chaque langue, sans élision manquée en français", () => {
    const names = (locale: "de" | "lb" | "pt") => applyTranslations(source, locale, {}).locations.map((l) => l.name);
    expect(names("de")).toEqual(["Praxis Dudelange", "Praxis Luxembourg-Gare"]);
    expect(names("lb")).toEqual(["Cabinet zu Dudelange", "Cabinet zu Luxembourg-Gare"]);
    expect(names("pt")).toEqual(["Consultório de Dudelange", "Consultório de Luxembourg-Gare"]);
    expect(COPY_FR.locationName("Esch-sur-Alzette")).toBe("Cabinet d'Esch-sur-Alzette");
    expect(COPY_FR.locationName("Luxembourg-Gare")).toBe("Cabinet de Luxembourg-Gare");
  });

  it("corps des pages : texte traduit, gras conservé, liens internes vers la même langue, liens externes inchangés", () => {
    const [paragraph, list, image, divider] = out.guides[0]!.page!.blocks;
    expect(paragraph).toEqual({
      type: "paragraph",
      text: [{ text: "[EN]Voir " }, { text: "le dos", href: "/en/mal-de-dos" }, { text: " ou " }, { text: "ce site", href: "https://exemple.test" }],
    });
    expect(list).toEqual({ type: "list", ordered: false, items: [[{ text: "[EN]" }, { text: "un", bold: true }], [{ text: "[EN]" }, { text: "deux", href: "/en#faq" }]] });
    expect(image).toEqual({ type: "image", src: "https://img.test/a.jpg", alt: "[EN]Texte alternatif" });
    expect(divider).toEqual({ type: "divider" });
  });

  it("traduction absente : le français reste (jamais de texte vide)", () => {
    expect(applyTranslations(source, "en", {}).seo.h1).toBe(C.seo.h1);
  });

  it("avis déjà dans la langue de la page (texte rendu inchangé) : pas de mention « traduit »", () => {
    const translations = fakeTranslate(collectTranslatable(source));
    translations.reviews!["reviews.0"] = C.reviews[0]!.text;
    const out = applyTranslations(source, "en", translations);
    expect(out.reviews[0]).toEqual(C.reviews[0]);
    expect(out.reviews[1]!.translated).toBe(true);
  });

  it("balisage abîmé par la traduction : texte brut sans balises plutôt que rien", () => {
    const broken = fakeTranslate(collectTranslatable(source));
    broken["page:guide"]!["0"] = "See <b>the back";
    expect(applyTranslations(source, "en", broken).guides[0]!.page!.blocks[0]).toEqual({ type: "paragraph", text: [{ text: "See the back" }] });
  });
});

describe("localizeBooking", () => {
  const doctena = (path: string): Booking => ({ url: `https://www.doctena.lu${path}`, provider: "generic", calLink: null, calOrigin: null });
  const id = "/booking-form/calendar/05c69bbb-4a62-480a-8dfd-dcc963c0b3f1";

  it.each([
    ["fr", `/fr${id}`],
    ["en", `/en${id}`],
    ["pt", `/pt${id}`],
    ["lb", `/fr${id}`], // pas de luxembourgeois chez Doctena : version française
  ] as const)("Doctena en %s → %s, quelle que soit la langue collée dans Notion", (locale, path) => {
    expect(localizeBooking(doctena(`/en${id}`), locale).url).toBe(`https://www.doctena.lu${path}`);
  });

  it("déjà dans la bonne langue, autre prestataire, ou URL sans langue : objet inchangé", () => {
    const fr = doctena(`/fr${id}`);
    expect(localizeBooking(fr, "fr")).toBe(fr);
    const cal: Booking = { url: "https://cal.eu/cabinet/consultation", provider: "cal", calLink: "cabinet/consultation", calOrigin: "https://app.cal.eu" };
    expect(localizeBooking(cal, "en")).toBe(cal);
    const noLang = doctena("/rdv");
    expect(localizeBooking(noLang, "en")).toBe(noLang);
    const bad: Booking = { ...cal, url: "pas une url" };
    expect(localizeBooking(bad, "en")).toBe(bad);
  });

  it("profil du praticien (« /en/practitioner/… », choix du cabinet) : même chemin, langue du visiteur", () => {
    const profile = doctena("/en/practitioner/patrice-tchikaya");
    expect(localizeBooking(profile, "fr").url).toBe("https://www.doctena.lu/fr/practitioner/patrice-tchikaya");
    expect(localizeBooking(profile, "de").url).toBe("https://www.doctena.lu/de/practitioner/patrice-tchikaya");
    expect(localizeBooking(profile, "pt").url).toBe("https://www.doctena.lu/pt/practitioner/patrice-tchikaya");
    expect(localizeBooking(profile, "lb").url).toBe("https://www.doctena.lu/fr/practitioner/patrice-tchikaya");
  });

  it("garde la requête et l'ancre de l'URL", () => {
    expect(localizeBooking(doctena(`/en${id}?ref=site#top`), "pt").url).toBe(`https://www.doctena.lu/pt${id}?ref=site#top`);
  });

  it("autres domaines Doctena (doctena.be…) aussi ; un domaine qui contient « doctena » sans l'être, non", () => {
    expect(localizeBooking({ ...doctena(""), url: `https://doctena.be/en${id}` }, "fr").url).toBe(`https://doctena.be/fr${id}`);
    const lookalike = { ...doctena(""), url: `https://notdoctena.lu.evil.test/en${id}` };
    expect(localizeBooking(lookalike, "fr")).toBe(lookalike);
  });
});

describe("applySlugs (slugs traduits figés)", () => {
  const source = withPage();
  const map = new Map([
    ["guide", { slugs: { fr: "guide", de: "ratgeber", en: "guide-en", lb: "guide", pt: "guia" }, aliases: { fr: ["ancien-guide"], de: ["guide"], en: ["guide"], lb: [], pt: ["guide"] } }],
    ["mal-de-dos", { slugs: { fr: "mal-de-dos", de: "ruckenschmerzen", en: "back-pain", lb: "mal-de-dos", pt: "dor-nas-costas" }, aliases: { fr: [], de: ["mal-de-dos"], en: ["mal-de-dos"], lb: [], pt: ["mal-de-dos"] } }],
  ]);

  it("contenu traduit : slug de la langue, liste des slugs, anciennes adresses ; page non publiée inchangée", () => {
    const draft = { ...source.guides[0]!, slug: "brouillon", page: null };
    const en = applySlugs(applyTranslations({ ...source, guides: [...source.guides, draft] }, "en", {}), map, "en");
    expect(en.guides[0]).toMatchObject({ slug: "guide-en", slugs: map.get("guide")!.slugs, aliases: ["guide"] });
    expect(en.guides[1]!.slug).toBe("brouillon");
    expect(en.guides[1]!.slugs).toBeUndefined();
  });

  it("liens internes du corps des pages : vers le slug traduit de la page visée (ancre conservée)", () => {
    const withAnchor = {
      ...source,
      guides: [{ ...source.guides[0]!, page: { ...source.guides[0]!.page!, blocks: [{ type: "paragraph" as const, text: [{ text: "x", href: "/mal-de-dos#faq" }, { text: "y", href: "/paiement" }] }] } }],
    };
    const de = applySlugs(applyTranslations(withAnchor, "de", {}), map, "de");
    expect(de.guides[0]!.page!.blocks[0]).toEqual({ type: "paragraph", text: [{ text: "x", href: "/de/ruckenschmerzen#faq" }, { text: "y", href: "/de/paiement" }] });
  });

  it("français : slug français, liste des slugs (hreflang) et anciens slugs français", () => {
    const fr = applySlugs(source, map, "fr");
    expect(fr.guides[0]).toMatchObject({ slug: "guide", slugs: map.get("guide")!.slugs, aliases: ["ancien-guide"] });
  });
});
