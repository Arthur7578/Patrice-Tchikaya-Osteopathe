import { describe, expect, it } from "vitest";
import { isExcluded } from "./measure-exclusion";

describe("isExcluded", () => {
  it("reconnaît le cookie, seul ou parmi d'autres", () => {
    expect(isExcluded("hors-mesure=1")).toBe(true);
    expect(isExcluded("locale=pt; hors-mesure=1; autre=x")).toBe(true);
  });
  it("un visiteur sans ce cookie exact reste compté", () => {
    for (const cookies of ["", "locale=fr", "hors-mesure=", "hors-mesure=10", "x-hors-mesure=1"]) expect(isExcluded(cookies), cookies).toBe(false);
  });
});
