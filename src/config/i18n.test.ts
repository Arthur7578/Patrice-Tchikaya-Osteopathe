import { afterEach, describe, expect, it, vi } from "vitest";
import { LOCALE_META, localeAlternates, localePath, LOCALES, splitLocalePath } from "./i18n";

describe("localePath / splitLocalePath", () => {
  it.each([
    ["fr", "/", "/"],
    ["fr", "/paiement", "/paiement"],
    ["fr", "/#infos", "/#infos"],
    ["en", "/", "/en"],
    ["en", "/paiement", "/en/paiement"],
    ["pt", "/#infos", "/pt#infos"],
    ["lb", "/mal-de-dos#faq", "/lb/mal-de-dos#faq"],
  ] as const)("%s + %s → %s", (locale, path, expected) => {
    expect(localePath(locale, path)).toBe(expected);
  });

  it.each([
    ["/", "fr", "/"],
    ["/paiement", "fr", "/paiement"],
    ["/en", "en", "/"],
    ["/en/paiement", "en", "/paiement"],
    ["/lb/a/b", "lb", "/a/b"],
    ["/fr/paiement", "fr", "/fr/paiement"], // « /fr » n'est pas un préfixe public (redirigé par le proxy)
    ["/english", "fr", "/english"],
    ["", "fr", "/"],
  ] as const)("%s → %s %s", (pathname, locale, path) => {
    expect(splitLocalePath(pathname)).toEqual({ locale, path });
  });

  it("aller-retour pour chaque langue", () => {
    for (const locale of LOCALES) expect(splitLocalePath(localePath(locale, "/paiement"))).toEqual({ locale, path: "/paiement" });
  });
});

describe("langues publiées et hreflang", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  const load = async () => import("./i18n");

  it("5 langues publiées (traductions dans le dépôt), hreflang vers chacune + x-default (le français)", async () => {
    const m = await load();
    expect(m.ENABLED_LOCALES).toEqual(["fr", "de", "en", "lb", "pt"]);
    expect(m.localeAlternates("en", "/paiement")).toEqual({
      canonical: "/en/paiement",
      languages: { fr: "/paiement", de: "/de/paiement", en: "/en/paiement", lb: "/lb/paiement", pt: "/pt/paiement", "x-default": "/paiement" },
    });
  });

  it("chemin propre à chaque langue (slugs traduits) : canonical et hreflang suivent chaque slug", async () => {
    const m = await load();
    const paths = m.pagePaths({ slug: "mal-de-dos", slugs: { fr: "mal-de-dos", de: "ruckenschmerzen", en: "back-pain", lb: "mal-de-dos", pt: "dor-nas-costas" } });
    expect(m.localeAlternates("de", paths)).toEqual({
      canonical: "/de/ruckenschmerzen",
      languages: { fr: "/mal-de-dos", de: "/de/ruckenschmerzen", en: "/en/back-pain", lb: "/lb/mal-de-dos", pt: "/pt/dor-nas-costas", "x-default": "/mal-de-dos" },
    });
    // Sans slugs traduits : le même slug partout.
    expect(m.pagePaths({ slug: "mal-de-dos" })).toEqual({ fr: "/mal-de-dos", de: "/mal-de-dos", en: "/mal-de-dos", lb: "/mal-de-dos", pt: "/mal-de-dos" });
  });
});

describe("LOCALE_META", () => {
  it("valeurs de chaque langue : lang HTML, hreflang, og:locale, format des dates et nombres, nom, langue Doctena", () => {
    // Lus par : <html lang> et hreflang (layout, sitemap), og:locale (metadata.ts, seo:smoke), Intl (format.ts),
    // sélecteur de langue (label), traduction (englishName), lien Doctena (bookingLang ; pas de luxembourgeois chez Doctena).
    expect(LOCALE_META).toEqual({
      fr: { htmlLang: "fr-LU", hreflang: "fr", ogLocale: "fr_LU", intl: "fr-LU", label: "Français", englishName: "French", bookingLang: "fr" },
      de: { htmlLang: "de", hreflang: "de", ogLocale: "de_LU", intl: "de-LU", label: "Deutsch", englishName: "German", bookingLang: "de" },
      en: { htmlLang: "en", hreflang: "en", ogLocale: "en_GB", intl: "en-GB", label: "English", englishName: "British English", bookingLang: "en" },
      lb: { htmlLang: "lb", hreflang: "lb", ogLocale: "lb_LU", intl: "lb", label: "Lëtzebuergesch", englishName: "Luxembourgish", bookingLang: "fr" },
      pt: { htmlLang: "pt-PT", hreflang: "pt", ogLocale: "pt_PT", intl: "pt-PT", label: "Português", englishName: "European Portuguese", bookingLang: "pt" },
    });
  });
});

describe("localeAlternates : chemin absent pour une langue", () => {
  it("ni la langue ni le français : accueil", () => {
    expect(localeAlternates("de", { en: "/back-pain" }).canonical).toBe("/de");
    // En français, l'accueil garde sa barre : « / », jamais une adresse vide.
    expect(localeAlternates("fr", { en: "/back-pain" }).canonical).toBe("/");
    expect(localeAlternates("de", { en: "/back-pain" }).languages?.["x-default"]).toBe("/");
  });
});
