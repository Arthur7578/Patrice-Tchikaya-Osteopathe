import { describe, expect, it } from "vitest";
import { contentDrift, criticalDrift } from "./drift";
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
    expect(drift).toContain(`languages.1 : secours "Anglais" ≠ Notion "Portugais"`);
    expect(drift).toContain(`languages.2 : secours "Italien" ≠ Notion absent`);
    expect(drift).toContain(`languages.4 : secours ${JSON.stringify(FALLBACK_CONTENT.languages[4])} ≠ Notion absent`);
    expect(drift.find((line) => line.startsWith("locations.0.access.bus"))).toContain(`≠ Notion "Arrêt déplacé."`);
  });

  it("signale un élément ajouté dans Notion (absent du secours) et un champ passé à vide", () => {
    const live = clone();
    live.faq.push({ question: "Nouvelle ?", answer: "Oui." });
    live.consultation.price = null;
    const drift = contentDrift(FALLBACK_CONTENT, live);
    expect(drift).toContain(`faq.${FALLBACK_CONTENT.faq.length} : secours absent ≠ Notion {"question":"Nouvelle ?","answer":"Oui."}`);
    expect(drift).toContain(`consultation.price : secours ${JSON.stringify(FALLBACK_CONTENT.consultation.price)} ≠ Notion null`);
  });

  it("ignore l'identifiant de page Notion et les URL des photos", () => {
    const live = clone();
    live.motifs[0].notionPageId = "3e84bf3fc72880e581b0ed699e9db9eb";
    live.images.hero.src = "https://exemple.public.blob.vercel-storage.com/hero.jpeg";
    expect(contentDrift(FALLBACK_CONTENT, live)).toEqual([]);
  });

  it("ignore les pages d'information (guides), absentes du secours par choix", () => {
    const live = clone();
    live.guides = [{ title: "Guide", slug: "guide", description: "Description.", icon: "Sparkles", notionPageId: "abc", page: null }];
    expect(contentDrift(FALLBACK_CONTENT, live)).toEqual([]);
  });

  it("l'alt d'une photo, lui, est comparé", () => {
    const live = clone();
    live.images.hero.alt = "Autre description";
    expect(contentDrift(FALLBACK_CONTENT, live)).toEqual([
      expect.stringMatching(/^images\.hero\.alt : secours "Cabinet d'ostéopathie/),
    ]);
  });

  it("tronque les valeurs longues", () => {
    const live = clone();
    live.about.longBio = "x".repeat(300);
    const [line] = contentDrift(FALLBACK_CONTENT, live);
    expect(line.startsWith("about.longBio : secours ")).toBe(true);
    expect(line).toContain("…");
    expect(line.length).toBeLessThan(260);
  });
});

describe("criticalDrift", () => {
  it("garde le lien de RDV et les coordonnées, pas les textes", () => {
    const live = clone();
    live.booking = { url: "https://cal.eu/exemple/consultation", provider: "cal", calLink: "exemple/consultation", calOrigin: "https://app.cal.eu" };
    live.contact.phoneDisplay = "+352 00 00 00";
    live.locations[0]!.access.bus = "Arrêt déplacé.";
    live.seo.h1 = "Autre titre";
    const critical = criticalDrift(contentDrift(FALLBACK_CONTENT, live));
    expect(critical.map((line) => line.split(" : ")[0]).sort()).toEqual([
      "booking.calLink",
      "booking.calOrigin",
      "booking.provider",
      "booking.url",
      "contact.phoneDisplay",
    ]);
  });

  it("cabinets : adresse, téléphone, GPS, lien de RDV propre et nombre de cabinets sont critiques ; horaires et accès non", () => {
    const live = clone();
    live.locations[1]!.street = "7 Rue Caspar-Mathias Spoo";
    live.locations[1]!.phone = { display: "+352 20 00 00", e164: "+35220000" };
    live.locations[0]!.geo = { latitude: 49.5, longitude: 6.1 };
    live.locations[1]!.booking = { url: "https://cal.eu/exemple/gare", provider: "cal", calLink: "exemple/gare", calOrigin: "https://app.cal.eu" };
    live.locations[0]!.openingHoursLines = ["Lundi : 09:00–12:00"];
    live.locations[1]!.access.parking = "Parking de la gare.";
    const paths = criticalDrift(contentDrift(FALLBACK_CONTENT, live)).map((line) => line.split(" : ")[0]);
    expect(paths).toEqual(expect.arrayContaining(["locations.1.street", "locations.1.phone", "locations.0.geo.latitude", "locations.1.booking"]));
    expect(paths.some((p) => /openingHours|access/.test(p!))).toBe(false);
    const third = clone();
    third.locations.push({ ...third.locations[1]!, id: "troisieme" });
    expect(criticalDrift(contentDrift(FALLBACK_CONTENT, third))).toEqual([expect.stringMatching(/^locations\.2 : secours absent/)]);
  });

  it("ignore la photo d'un cabinet (absente du secours par choix)", () => {
    const live = clone();
    live.locations[0]!.image = { src: "https://exemple.public.blob.vercel-storage.com/cabinet.jpeg", alt: "Cabinet", width: 1200, height: 800 };
    expect(contentDrift(FALLBACK_CONTENT, live)).toEqual([]);
  });

  it("aucun écart critique : liste vide", () => {
    const live = clone();
    live.locations[0]!.access.bus = "Arrêt déplacé.";
    expect(criticalDrift(contentDrift(FALLBACK_CONTENT, live))).toEqual([]);
  });
});
