import { describe, expect, it } from "vitest";
import { RESERVED_SLUGS } from "@/config/site";
import { buildSlugMap, currentSlug, slugPageKey, slugProblems, type SlugRecord } from "./slugs";
import { SLUG_RECORDS } from "./repo";

const SPORT = { pageKey: "page-sport", frSlug: "osteopathie-du-sport-dudelange" };
const DOS = { pageKey: "page-dos", frSlug: "mal-de-dos" };
const LOCALES = ["fr", "de", "en"] as const;
const rec = (page: typeof SPORT, locale: "de" | "en", slug: string, createdAt = 1, frSlug = page.frSlug): SlugRecord => ({
  pageKey: page.pageKey,
  frSlug,
  locale,
  slug,
  createdAt,
});

describe("buildSlugMap", () => {
  it("slug enregistré dans chaque langue ; le français garde son slug", () => {
    const map = buildSlugMap([SPORT], LOCALES, [rec(SPORT, "de", "sportosteopathie-dudelange"), rec(SPORT, "en", "sports-osteopathy-dudelange")]);
    expect(map.get(SPORT.frSlug)!.slugs).toEqual({ fr: SPORT.frSlug, de: "sportosteopathie-dudelange", en: "sports-osteopathy-dudelange" });
  });

  it("page sans enregistrement (nouvelle) : slug français dans toutes les langues, sans alias", () => {
    const map = buildSlugMap([DOS], LOCALES, []);
    expect(map.get(DOS.frSlug)).toEqual({ slugs: { fr: "mal-de-dos", de: "mal-de-dos", en: "mal-de-dos" }, aliases: { fr: [], de: [], en: [] } });
  });

  it("deux enregistrements pour la même langue : le plus ancien gagne, l'autre devient une ancienne adresse", () => {
    const map = buildSlugMap([SPORT], LOCALES, [rec(SPORT, "en", "sport-b", 2), rec(SPORT, "en", "sport-a", 1)]);
    expect(map.get(SPORT.frSlug)!.slugs.en).toBe("sport-a");
    expect(map.get(SPORT.frSlug)!.aliases.en).toEqual(["osteopathie-du-sport-dudelange", "sport-b"]);
  });

  it("slug français renommé : anciennes adresses françaises et traduites redirigées", () => {
    const renamed = { ...SPORT, frSlug: "osteopathe-du-sport" };
    const records = [rec(SPORT, "en", "sports-osteopathy-dudelange"), rec(renamed, "en", "sports-osteopath", 2)];
    const entry = buildSlugMap([renamed], LOCALES, records).get(renamed.frSlug)!;
    expect(entry.slugs).toEqual({ fr: "osteopathe-du-sport", de: "osteopathe-du-sport", en: "sports-osteopath" });
    expect(entry.aliases.fr).toEqual(["osteopathie-du-sport-dudelange"]);
    expect(entry.aliases.en).toEqual(["osteopathie-du-sport-dudelange", "osteopathe-du-sport", "sports-osteopathy-dudelange"]);
  });

  it("slugPageKey : identifiant Notion, sinon le slug", () => {
    expect(slugPageKey({ notionPageId: "abc", slug: "x" })).toBe("abc");
    expect(slugPageKey({ notionPageId: null, slug: "x" })).toBe("slug-x");
  });

  it("currentSlug : aucun enregistrement → undefined", () => {
    expect(currentSlug([], SPORT, "de")).toBeUndefined();
  });
});

describe("slugProblems", () => {
  const reserved = new Set(["articles"]);
  it("enregistrements valides : aucun problème", () => {
    expect(slugProblems([rec(SPORT, "de", "sport"), rec(DOS, "de", "ruecken")], [SPORT, DOS], reserved)).toEqual([]);
  });
  it("format, réservé, doublon dans la langue, slug français d'une autre page, date invalide", () => {
    const problems = slugProblems(
      [rec(SPORT, "de", "Sport_Dudelange"), rec(SPORT, "en", "articles"), rec(SPORT, "de", "dos"), rec(DOS, "de", "dos"), rec(SPORT, "en", "mal-de-dos"), rec(DOS, "en", "back", Number.NaN)],
      [SPORT, DOS],
      reserved,
    );
    expect(problems.map((p) => p.split(" : ")[1])).toEqual([
      "format invalide (minuscules, chiffres et tirets)",
      "slug réservé à une route du site",
      "déjà pris par une autre page dans cette langue",
      "slug français d'une autre page",
      "createdAt invalide",
    ]);
  });
  it("slugs commités : aucun problème", () => {
    const pages = [...new Map(SLUG_RECORDS.map((r) => [r.pageKey, { pageKey: r.pageKey, frSlug: r.frSlug }])).values()];
    expect(slugProblems(SLUG_RECORDS, pages, RESERVED_SLUGS)).toEqual([]);
  });
});

describe("slugs : cas limites", () => {
  it("même date : le slug le premier dans l'ordre alphabétique", () => {
    expect(currentSlug([rec(SPORT, "de", "b-sport"), rec(SPORT, "de", "a-sport")], SPORT, "de")?.slug).toBe("a-sport");
  });

  it("anciennes adresses : jamais celles d'une autre page", () => {
    const map = buildSlugMap([SPORT, DOS], LOCALES, [rec(SPORT, "de", "sport"), rec(DOS, "de", "ruecken")]);
    expect(map.get(SPORT.frSlug)!.aliases.de).toEqual([SPORT.frSlug]);
    expect(map.get(SPORT.frSlug)!.aliases.en).toEqual([]);
  });

  it("message : langue, slug et slug français ; tiret final refusé", () => {
    expect(slugProblems([rec(SPORT, "de", "sport-")], [SPORT], new Set())).toEqual([
      `de/sport- (${SPORT.frSlug}) : format invalide (minuscules, chiffres et tirets)`,
    ]);
  });

  it("même page : un slug répété dans la langue, ou égal à son propre slug français, n'est pas un problème", () => {
    expect(slugProblems([rec(SPORT, "de", "sport"), rec(SPORT, "de", "sport", 2, "ancien-slug")], [SPORT], new Set())).toEqual([]);
    expect(slugProblems([rec(SPORT, "en", SPORT.frSlug)], [SPORT, DOS], new Set())).toEqual([]);
  });
});
