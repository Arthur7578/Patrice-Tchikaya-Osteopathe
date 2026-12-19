import { describe, expect, it } from "vitest";
import { distanceKm } from "./distance";

const DUDELANGE = { latitude: 49.481194, longitude: 6.084361 };
const GARE = { latitude: 49.605563, longitude: 6.125813 };

describe("distanceKm", () => {
  it("distance à vol d'oiseau (haversine) : Dudelange – Luxembourg-Gare ≈ 14,15 km, nulle sur place", () => {
    expect(distanceKm(DUDELANGE, GARE)).toBeCloseTo(14.15, 2); // rayon terrestre moyen 6 371 km
    expect(distanceKm(GARE, DUDELANGE)).toBeCloseTo(distanceKm(DUDELANGE, GARE), 10);
    expect(distanceKm(GARE, GARE)).toBe(0);
  });
});
