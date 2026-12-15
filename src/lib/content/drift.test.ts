import { describe, expect, it } from "vitest";
import { contentDrift } from "./drift";
import { FALLBACK_CONTENT } from "./fallback";
import type { SiteContent } from "./types";

const clone = () => structuredClone(FALLBACK_CONTENT) as SiteContent;

describe("contentDrift", () => {
  it("contenu identique : aucun écart", () => {
    expect(contentDrift(FALLBACK_CONTENT, clone())).toEqual([]);
  });

  it("signale un texte modifié, avec son chemin et les deux valeurs", () => {
    const live = clone();
    live.languages = ["Français", "Portugais"];
    live.locations[0]!.access.bus = "Arrêt déplacé.";
    const drift = contentDrift(FALLBACK_CONTENT, live);
    expect(drift).toHaveLength(5);
    expect(drift).toContain(`languages.1 : publié "Anglais" ≠ Notion "Portugais"`);
    expect(drift).toContain(`languages.2 : publié "Italien" ≠ Notion absent`);
    expect(drift).toContain(`languages.4 : publié ${JSON.stringify(FALLBACK_CONTENT.languages[4])} ≠ Notion absent`);
    expect(drift.find((line) => line.startsWith("locations.0.access.bus"))).toContain(`≠ Notion "Arrêt déplacé."`);
  });

  it("signale un élément ajouté dans Notion (absent du secours) et un champ passé à vide", () => {
    const live = clone();
    live.faq.push({ question: "Nouvelle ?", answer: "Oui." });
    live.consultation.price = null;
    const drift = contentDrift(FALLBACK_CONTENT, live);
    expect(drift).toContain(`faq.${FALLBACK_CONTENT.faq.length} : publié absent ≠ Notion {"question":"Nouvelle ?","answer":"Oui."}`);
    expect(drift).toContain(`consultation.price : publié ${JSON.stringify(FALLBACK_CONTENT.consultation.price)} ≠ Notion null`);
  });

  it("compare aussi l'identifiant de page Notion, les URL des photos et les pages d'information", () => {
    const live = clone();
    live.images.hero.src = "https://exemple.public.blob.vercel-storage.com/hero.jpeg";
    live.guides = [{ title: "Guide", slug: "guide", description: "Description.", icon: "Sparkles", notionPageId: "abc", page: null }];
    expect(contentDrift(FALLBACK_CONTENT, live).map((line) => line.split(" : ")[0])).toEqual(["guides.0", "images.hero.src"]);
  });

  it("l'alt d'une photo, lui, est comparé", () => {
    const live = clone();
    live.images.hero.alt = "Autre description";
    expect(contentDrift(FALLBACK_CONTENT, live)).toEqual([
      expect.stringMatching(/^images\.hero\.alt : publié "Cabinet d'ostéopathie/),
    ]);
  });

  it("tronque les valeurs longues", () => {
    const live = clone();
    live.about.longBio = "x".repeat(300);
    const [line] = contentDrift(FALLBACK_CONTENT, live);
    expect(line.startsWith("about.longBio : publié ")).toBe(true);
    expect(line).toContain("…");
    expect(line.length).toBeLessThan(260);
  });

  it("tronque au-delà de 90 caractères, pas à 90 exactement", () => {
    const exact = "x".repeat(88); // 90 caractères avec les guillemets JSON
    expect(contentDrift({ a: exact }, { a: "y" })).toEqual([`a : publié ${JSON.stringify(exact)} ≠ Notion "y"`]);
  });

  it("liste remplacée par un objet (ou l'inverse) : écart signalé, même vides", () => {
    expect(contentDrift({ a: [] }, { a: {} })).toEqual(["a : publié [] ≠ Notion {}"]);
    expect(contentDrift({ a: {} }, { a: [] })).toEqual(["a : publié {} ≠ Notion []"]);
  });
});
