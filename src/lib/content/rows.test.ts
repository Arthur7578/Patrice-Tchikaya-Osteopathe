import { describe, expect, it } from "vitest";
import { ACCESS_ROW_IDS, DEFAULT_HERO_POINTS, HERO_POINT_IDS, INFO_ROW_IDS, resolveRowSelection } from "./rows";

describe("ordre des infos pratiques (fixé dans le code)", () => {
  it("adresse d'abord, horaires après durée et tarif, blocs repliés à la fin ; transports avant stationnement et PMR", () => {
    expect([...INFO_ROW_IDS]).toEqual(["acces", "telephone", "duree", "tarif", "horaires", "reglement", "remboursement", "langues"]);
    expect([...ACCESS_ROW_IDS]).toEqual(["adresse", "train", "bus", "parking", "pmr"]);
  });
});

describe("resolveRowSelection", () => {
  it("sans valeur, ou sans identifiant reconnu : sélection par défaut", () => {
    expect(resolveRowSelection(null, HERO_POINT_IDS, DEFAULT_HERO_POINTS)).toEqual([...DEFAULT_HERO_POINTS]);
    expect(resolveRowSelection("[À COMPLÉTER]", HERO_POINT_IDS, DEFAULT_HERO_POINTS)).toEqual([...DEFAULT_HERO_POINTS]);
    expect(resolveRowSelection("oups", HERO_POINT_IDS, DEFAULT_HERO_POINTS)).toEqual([...DEFAULT_HERO_POINTS]);
  });

  it("n'affiche que les points listés, dans l'ordre du code (jamais l'ordre saisi dans Notion)", () => {
    expect(resolveRowSelection("confirmation; ordonnance\nTarif, durée", HERO_POINT_IDS, DEFAULT_HERO_POINTS)).toEqual([
      "duree", "tarif", "ordonnance", "confirmation",
    ]);
    expect(HERO_POINT_IDS).toEqual(["duree", "tarif", "mutuelle", "ordonnance", "confirmation"]);
  });

  it("signale les identifiants inconnus et ignore les doublons", () => {
    const unknown: string[] = [];
    const points = resolveRowSelection("tarif, prix, TARIF", HERO_POINT_IDS, DEFAULT_HERO_POINTS, (u) => unknown.push(u));
    expect(unknown).toEqual(["prix"]);
    expect(points).toEqual(["tarif"]);
  });
});

describe("resolveRowSelection : cas limites", () => {
  it("doublons : un identifiant n'apparaît qu'une fois", () => {
    expect(resolveRowSelection("Durée;\nTARIF, duree, tarif", HERO_POINT_IDS, DEFAULT_HERO_POINTS)).toEqual(["duree", "tarif"]);
  });

  it("ponctuation autour d'un identifiant tolérée (« tarif. », « durée! »)", () => {
    const unknown: string[] = [];
    expect(resolveRowSelection("tarif., durée!", HERO_POINT_IDS, DEFAULT_HERO_POINTS, (u) => unknown.push(u))).toEqual(["duree", "tarif"]);
    expect(unknown).toEqual([]);
  });

  it("valeur absente ou texte d'attente entre crochets : rien n'est signalé", () => {
    const unknown: string[] = [];
    resolveRowSelection(null, HERO_POINT_IDS, DEFAULT_HERO_POINTS, (u) => unknown.push(u));
    resolveRowSelection(undefined, HERO_POINT_IDS, DEFAULT_HERO_POINTS, (u) => unknown.push(u));
    resolveRowSelection("[À COMPLÉTER : points du hero]", HERO_POINT_IDS, DEFAULT_HERO_POINTS, (u) => unknown.push(u));
    expect(unknown).toEqual([]);
  });

  it("crochets au milieu d'une valeur : ce n'est pas un texte d'attente, l'erreur est signalée", () => {
    const unknown: string[] = [];
    resolveRowSelection("tarif [x], [x] duree", HERO_POINT_IDS, DEFAULT_HERO_POINTS, (u) => unknown.push(u));
    expect(unknown).toEqual(["tarif [x]", "[x] duree"]);
  });

  it("identifiant inconnu sans fonction de signalement : ignoré sans erreur", () => {
    expect(() => resolveRowSelection("inconnu, tarif", HERO_POINT_IDS, DEFAULT_HERO_POINTS)).not.toThrow();
    expect(resolveRowSelection("inconnu, tarif", HERO_POINT_IDS, DEFAULT_HERO_POINTS)).toEqual(["tarif"]);
  });
});
