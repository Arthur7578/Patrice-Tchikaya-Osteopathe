import { describe, expect, it } from "vitest";
import { FALLBACK_CONTENT as C } from "@/lib/content/fallback";
import type { Motif } from "@/lib/content/types";
import { guideMeta, homeMeta, motifMeta, ogImageText, siteOgImage, siteOpenGraph } from "./metadata";

const motif = (description: string): Motif => ({ ...C.motifs[0]!, description });
/** Contenu de secours réduit au cabinet principal (forme du site avant le second cabinet). */
const one = { ...C, locations: [C.locations[0]!] };

describe("homeMeta", () => {
  it("utilise les valeurs Notion quand elles existent", () => {
    const meta = homeMeta({ ...C, seo: { ...C.seo, metaTitle: "Titre Notion", metaDescription: "Description Notion" } });
    expect(meta).toEqual({ title: "Titre Notion", description: "Description Notion" });
  });

  it("sinon construit titre et description avec la ville, sans « médecin » ni « Dr »", () => {
    const meta = homeMeta({ ...C, seo: { ...C.seo, metaTitle: null, metaDescription: null } });
    expect(meta.title).toBe(`Ostéopathe à Dudelange et Luxembourg-Gare | ${C.practitioner.name}`);
    expect(meta.description).toContain("Cabinets d'ostéopathie à Dudelange et Luxembourg-Gare");
    expect(meta.description).toContain(C.consultation.durationLabel);
    expect(homeMeta({ ...one, seo: { ...C.seo, metaTitle: null, metaDescription: null } }).title).toBe(
      `Ostéopathe à Dudelange – ${C.practitioner.name}, D.O.`,
    );
    expect(`${meta.title} ${meta.description}`).not.toMatch(/médecin|\bDr\b/i);
  });
});

describe("motifMeta", () => {
  it("chemin = /slug ; titre « {Motif} à {ville} | {praticien} » (un cabinet)", () => {
    const m = C.motifs[0]!;
    const meta = motifMeta(one, m);
    expect(meta.path).toBe(`/${m.slug}`);
    expect(meta.title).toBe(`${m.title} à Dudelange | ${C.practitioner.name}`);
  });

  it("plusieurs cabinets : tous cités ; sans le praticien au-delà de 65 caractères, avec en deçà", () => {
    const long = C.motifs[0]!; // « Ostéopathie du Sport à Dudelange et Luxembourg-Gare | Patrice Tchikaya » : 70 caractères
    expect(motifMeta(C, long).title).toBe(`${long.title} à Dudelange et Luxembourg-Gare`);
    const short = { ...long, title: "Dos" };
    expect(motifMeta(C, short).title).toBe(`Dos à Dudelange et Luxembourg-Gare | ${C.practitioner.name}`);
    const limit = { ...long, title: "x".repeat(65 - ` à Dudelange et Luxembourg-Gare | ${C.practitioner.name}`.length) };
    expect(motifMeta(C, limit).title).toHaveLength(65);
    expect(motifMeta(C, { ...limit, title: `${limit.title}y` }).title).not.toContain(C.practitioner.name);
  });

  it("ajoute le rappel local quand la description reste ≤ 160 caractères", () => {
    const meta = motifMeta(C, motif("Courte description."));
    expect(meta.description).toBe(`Courte description. Ostéopathe à Dudelange et Luxembourg-Gare, sans ordonnance.`);
  });

  it("description rognée avant d'ajouter le rappel local", () => {
    expect(motifMeta(C, motif("  Courte description.  ")).description).toBe(
      `Courte description. Ostéopathe à Dudelange et Luxembourg-Gare, sans ordonnance.`,
    );
  });

  it("rappel local gardé à 160 caractères pile, retiré au-delà", () => {
    const suffix = ` Ostéopathe à Dudelange et Luxembourg-Gare, sans ordonnance.`;
    const exact = "x".repeat(160 - suffix.length);
    expect(motifMeta(C, motif(exact)).description).toBe(`${exact}${suffix}`);
    expect(motifMeta(C, motif(`${exact}y`)).description).toBe(`${exact}y`);
  });

  it("garde la description seule si le rappel local dépasserait 160 caractères", () => {
    const long = "x".repeat(150);
    expect(motifMeta(C, motif(long)).description).toBe(long);
  });
});

describe("métadonnées dans une autre langue", () => {
  it("titre et description par défaut traduits, chemins préfixés", () => {
    const pt = { ...C, locale: "pt" as const, seo: { ...C.seo, metaTitle: null, metaDescription: null } };
    expect(homeMeta(pt).title).toBe(`Osteopata em Dudelange e Luxembourg-Gare | ${pt.practitioner.name}`);
    const motif = pt.motifs[0]!;
    expect(motifMeta(pt, motif).path).toBe(`/pt/${motif.slug}`);
    expect(motifMeta(pt, motif).title).toBe(`${motif.title} em Dudelange e Luxembourg-Gare`);
  });
});

describe("guideMeta", () => {
  it("« {titre} | {praticien} » ; sans le praticien au-delà de 65 caractères", () => {
    const base = { ...C.motifs[0]!, slug: "guide", description: "  Description du guide.  " };
    const suffix = ` | ${C.practitioner.name}`;
    const short = guideMeta(C, { ...base, title: "Court" });
    expect(short).toEqual({ path: "/guide", title: `Court${suffix}`, description: "Description du guide." });
    const limit = "x".repeat(65 - suffix.length);
    expect(guideMeta(C, { ...base, title: limit }).title).toBe(`${limit}${suffix}`);
    expect(guideMeta(C, { ...base, title: `${limit}y` }).title).toBe(`${limit}y`);
  });
});

describe("siteOpenGraph", () => {
  it("locale de la page, autres langues en alternateLocale, nom du site", () => {
    const og = siteOpenGraph({ ...C, locale: "de" });
    expect(og).toMatchObject({ type: "website", locale: "de_LU", siteName: `${C.practitioner.name} – ${C.practitioner.title}` });
    expect(og.alternateLocale).toContain("fr_LU");
    expect(og.alternateLocale).not.toContain("de_LU");
  });
});

describe("siteOgImage", () => {
  it("URL versionnée par les textes de l'image : change quand ils changent, stable sinon", () => {
    const url = siteOgImage(C).url;
    expect(url).toMatch(/^\/opengraph-image\?v=[0-9a-f]{12}$/);
    expect(siteOgImage({ ...C }).url).toBe(url);
    expect(siteOgImage({ ...C, practitioner: { ...C.practitioner, name: "Autre Nom" } }).url).not.toBe(url);
    expect(siteOgImage({ ...C, locale: "de" }).url).toMatch(/^\/de\/opengraph-image\?v=/);
  });
});

describe("ogImageText", () => {
  it("bandeau de l'image de partage : titre, cabinets séparés par « • », pays", () => {
    expect(ogImageText(C).kicker).toBe(`${C.practitioner.title} • Dudelange • Luxembourg-Gare, ${C.locations[0]!.countryName}`);
  });
});
