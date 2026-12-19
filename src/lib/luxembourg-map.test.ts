import { describe, expect, it } from "vitest";
import { distanceKm, LUXEMBOURG_OUTLINE, LUXEMBOURG_VIEWBOX, NEIGHBOUR_BORDERS, projectLuxembourg } from "./luxembourg-map";

const DUDELANGE = { latitude: 49.481194, longitude: 6.084361 };
const GARE = { latitude: 49.605563, longitude: 6.125813 };

describe("carte du Luxembourg", () => {
  it("projette un cabinet dans le contour : Dudelange au sud, la capitale plus au nord", () => {
    const [, , width, height] = LUXEMBOURG_VIEWBOX.split(" ").map(Number);
    for (const geo of [DUDELANGE, GARE]) {
      const { x, y } = projectLuxembourg(geo);
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(width!);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(height!);
    }
    expect(projectLuxembourg(DUDELANGE)).toEqual({ x: 62, y: 179.7 });
    expect(projectLuxembourg(GARE).y).toBeLessThan(projectLuxembourg(DUDELANGE).y);
  });

  it("contour : chemin SVG fermé", () => {
    expect(LUXEMBOURG_OUTLINE).toMatch(/^M[\d. ]+Z$/);
  });

  it("frontières des voisins : chemin SVG (une ou plusieurs lignes)", () => {
    expect(NEIGHBOUR_BORDERS).toMatch(/^M-?[\d.]+ -?[\d.]+( -?[\d.]+ -?[\d.]+| ?M-?[\d.]+ -?[\d.]+)+$/);
  });

  it("distance à vol d'oiseau (haversine) : Dudelange – Luxembourg-Gare ≈ 14,15 km, nulle sur place", () => {
    expect(distanceKm(DUDELANGE, GARE)).toBeCloseTo(14.15, 2); // rayon terrestre moyen 6 371 km
    expect(distanceKm(GARE, DUDELANGE)).toBeCloseTo(distanceKm(DUDELANGE, GARE), 10);
    expect(distanceKm(GARE, GARE)).toBe(0);
  });
});
