import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));
const { routeLocale } = await import("./route-locale");

describe("routeLocale", () => {
  it("langue du site : renvoyée", async () => {
    await expect(routeLocale(Promise.resolve({ locale: "de" }))).resolves.toBe("de");
  });

  it("langue inconnue : page 404", async () => {
    await expect(routeLocale(Promise.resolve({ locale: "xx" }))).rejects.toThrow("NEXT_NOT_FOUND");
  });
});
