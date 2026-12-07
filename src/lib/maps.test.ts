import { describe, expect, it } from "vitest";
import { FALLBACK_CONTENT as C } from "@/lib/content/fallback";
import { appleMapsDirectionsUrl, geoDirectionsUri, googleMapsDirectionsUrl, googleMapsSearchUrl } from "./maps";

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

describe("itinéraire dans l'application du téléphone", () => {
  const l = C.locations[0]!;
  const address = `${l.street}, ${l.postalCode} ${l.locality}, ${l.countryName}`;

  it("Plans (Apple) : adresse complète en destination", () => {
    expect(new URL(appleMapsDirectionsUrl(l)).searchParams.get("daddr")).toBe(address);
    expect(appleMapsDirectionsUrl(l)).toMatch(/^https:\/\/maps\.apple\.com\/\?daddr=/);
  });

  it("Android (geo:) : coordonnées GPS et adresse en libellé ; sans GPS, l'adresse", () => {
    const { latitude, longitude } = { latitude: 49.6, longitude: 6.1 };
    expect(geoDirectionsUri({ ...l, geo: { latitude, longitude } })).toBe(`geo:49.6,6.1?q=49.6,6.1(${encodeURIComponent(address)})`);
    expect(geoDirectionsUri({ ...l, geo: null })).toBe(`geo:0,0?q=${encodeURIComponent(address)}`);
  });
});
