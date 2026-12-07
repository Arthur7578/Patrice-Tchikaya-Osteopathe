import { describe, expect, it, vi } from "vitest";
import { COPY_FR as COPY } from "@/content/ui-copy";
import { FALLBACK_CONTENT as C } from "@/lib/content/fallback";
import { expectSiteRules, render, visibleText } from "@/test/render";
import { PracticalInfo } from "./practical-info";

const [dudelange, gare] = C.locations;

// Plan généré pour Dudelange seulement (manifeste de `npm run maps:build`).
vi.mock("@/content/street-maps.json", async () => {
  const { FALLBACK_CONTENT } = await import("@/lib/content/fallback");
  const { id, geo } = FALLBACK_CONTENT.locations[0]!;
  return { default: { [id]: { src: `/maps/${id}.webp`, width: 800, height: 400, geo } } };
});

describe("PracticalInfo : plan du quartier", () => {
  it("fiche du cabinet : plan (lien vers l'itinéraire), repère et crédit OpenStreetMap ; rien pour un cabinet sans plan", () => {
    const root = render(<PracticalInfo content={C} />);
    const figure = root.querySelector(`#${dudelange!.id} figure`)!;
    const link = figure.querySelector("a")!;
    expect(link.getAttribute("href")).toContain("google.com/maps/dir");
    const img = link.querySelector("img")!;
    expect(img.getAttribute("alt")).toBe(COPY.infos.streetMapAlt("Dudelange"));
    expect(img.getAttribute("src")).toBe(`/maps/${dudelange!.id}.webp`); // image déjà compressée, servie telle quelle
    expect(link.querySelectorAll("svg")).toHaveLength(1); // le repère, pas l'icône de navigation
    expect(visibleText(figure.querySelector("figcaption")!)).toBe(COPY.infos.mapCredit);
    expect(root.querySelector(`#${gare!.id} figure`)).toBeNull();
    expectSiteRules(root);
  });

  it("un seul cabinet : plan sous l'adresse, dans la ligne Adresse", () => {
    const root = render(<PracticalInfo content={{ ...C, locations: [dudelange!] }} />);
    expect(root.querySelector('[role="tablist"], nav[aria-label]')).toBeNull();
    const figure = root.querySelector("#acces + dd figure")!;
    expect(figure.querySelector("img")?.getAttribute("alt")).toBe(COPY.infos.streetMapAlt("Dudelange"));
    expectSiteRules(root);
  });
});
