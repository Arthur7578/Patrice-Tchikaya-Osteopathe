import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { FALLBACK_CONTENT } from "./fallback";
import { NOTION_SNAPSHOT } from "@/content/notion/snapshot";
import { serializeSnapshot, SNAPSHOT_FILE, toTestContent } from "./snapshot-file";
import type { SiteContent } from "./types";

describe("toTestContent : contenu des tests", () => {
  const live = structuredClone(FALLBACK_CONTENT) as SiteContent;
  live.images.hero.src = "https://exemple.test/hero.jpg";
  live.motifs[0].notionPageId = "page-id";
  live.guides = structuredClone(live.motifs.slice(0, 1));
  live.locations[0]!.image = { src: "https://exemple.test/cabinet.jpg", alt: "Salle de soin", width: 1200, height: 800 };

  it("retire les URL des photos, les identifiants de page et les pages d'information", () => {
    const snapshot = toTestContent(live);
    expect(Object.values(snapshot.images).every((image) => image.src === null)).toBe(true);
    expect(snapshot.motifs.every((motif) => motif.notionPageId === null)).toBe(true);
    expect(snapshot.guides).toEqual([]);
    expect(snapshot.locations[0]!.image).toEqual({ src: null, alt: "Salle de soin", width: 1200, height: 800 }); // photo d'un cabinet
    expect(snapshot.locations.slice(1)).toEqual(live.locations.slice(1)); // cabinet sans photo : inchangé
  });

  it("garde le reste, dont les textes alternatifs et les pages motifs, sans modifier l'original", () => {
    const snapshot = toTestContent(live);
    expect(snapshot.images.hero.alt).toBe(live.images.hero.alt);
    expect(snapshot.motifs.map((m) => m.page)).toEqual(live.motifs.map((m) => m.page));
    expect(live.images.hero.src).toBe("https://exemple.test/hero.jpg");
    expect(live.motifs[0].notionPageId).toBe("page-id");
  });
});

describe("serializeSnapshot", () => {
  const body = (text: string) => text.slice(text.indexOf("= ") + 2).replace(/;\n$/, "");

  it("l'instantané commité est exactement la sortie du générateur (aucune modification à la main)", () => {
    expect(readFileSync(SNAPSHOT_FILE, "utf8")).toBe(serializeSnapshot(NOTION_SNAPSHOT));
  });

  it("le texte généré se relit à l'identique (aller-retour)", () => {
    const parsed = new Function(`return ${body(serializeSnapshot(NOTION_SNAPSHOT))}`)();
    expect(parsed).toEqual(NOTION_SNAPSHOT);
  });

  it("deux contenus qui ne diffèrent que par l'ordre des clés donnent le même fichier", () => {
    const shuffled = Object.fromEntries(Object.entries(FALLBACK_CONTENT).reverse()) as SiteContent;
    expect(serializeSnapshot(shuffled)).toBe(serializeSnapshot(FALLBACK_CONTENT));
  });

  it("signale l'en-tête « fichier généré » et le type SiteContent", () => {
    const text = serializeSnapshot(FALLBACK_CONTENT);
    expect(text.startsWith("// FICHIER GÉNÉRÉ")).toBe(true);
    expect(text).toContain("export const NOTION_SNAPSHOT: SiteContent = {");
  });

  it("clés non identifiantes entre guillemets, valeurs `undefined` omises, caractères spéciaux échappés", () => {
    const odd = { ...structuredClone(FALLBACK_CONTENT), extra: { "a-b": 1, ok: undefined, text: 'guillemet " et \\ et \n' } };
    const text = serializeSnapshot(odd as unknown as SiteContent);
    expect(text).toContain('"a-b": 1,');
    expect(text).not.toContain("ok:");
    const parsed = new Function(`return ${body(text)}`)();
    expect(parsed.extra).toEqual({ "a-b": 1, text: 'guillemet " et \\ et \n' });
  });

  it("objet vide : « {} » ; fonction ou valeur inconnue : refusée avec son type", () => {
    const empty = { ...structuredClone(FALLBACK_CONTENT), extra: { nested: {}, gone: { a: undefined } } };
    expect(serializeSnapshot(empty as unknown as SiteContent)).toContain("extra: {\n    gone: {},\n    nested: {},\n  },");
    const fn = { ...structuredClone(FALLBACK_CONTENT), extra: () => 1 };
    expect(() => serializeSnapshot(fn as unknown as SiteContent)).toThrow("Valeur non sérialisable : function");
  });

  it("refuse un nombre non fini plutôt que d'écrire du code faux", () => {
    const bad = { ...structuredClone(FALLBACK_CONTENT), rating: { value: Number.NaN } };
    expect(() => serializeSnapshot(bad as unknown as SiteContent)).toThrow(/non sérialisable/);
  });
});
