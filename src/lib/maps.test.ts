import { describe, expect, it } from "vitest";
import { FALLBACK_CONTENT as C } from "@/lib/content/fallback";
import { googleMapsDirectionsUrl, googleMapsSearchUrl } from "./maps";

describe("liens Google Maps", () => {
  it.each(C.locations.map((l) => [l.name, l]))("%s : l'itinéraire cible l'adresse complète du cabinet, encodée", (_name, l) => {
    const url = new URL(googleMapsDirectionsUrl(l));
    expect(url.origin + url.pathname).toBe("https://www.google.com/maps/dir/");
    expect(url.searchParams.get("api")).toBe("1");
    expect(url.searchParams.get("destination")).toBe(`${l.street}, ${l.postalCode} ${l.locality}, ${l.countryName}`);
  });

  it.each(C.locations.map((l) => [l.name, l]))("%s : la recherche contient le praticien, « ostéopathe » et l'adresse", (_name, l) => {
    const query = new URL(googleMapsSearchUrl(C.practitioner.name, l)).searchParams.get("query")!;
    expect(query).toContain(C.practitioner.name);
    expect(query).toContain("ostéopathe");
    expect(query).toContain(l.street);
    expect(query).toContain(l.locality);
  });

  it("n'utilise aucune clé d'API", () => {
    const l = C.locations[0]!;
    expect(googleMapsSearchUrl(C.practitioner.name, l)).not.toMatch(/key=/);
    expect(googleMapsDirectionsUrl(l)).not.toMatch(/key=/);
  });
});
