import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("react", async (orig) => ({ ...(await orig<typeof import("react")>()), cache: <T>(fn: T) => fn }));
const fetchPlaceRating = vi.fn();
vi.mock("./places", () => ({ fetchPlaceRating }));

const { combineRatings, getGoogleRating } = await import("./get-google-rating");

describe("getGoogleRating", () => {
  beforeEach(() => {
    fetchPlaceRating.mockReset();
    vi.spyOn(console, "info").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubEnv("GOOGLE_PLACES_API_KEY", "clé");
    vi.stubEnv("GOOGLE_PLACE_ID", "place");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it.each([
    ["clé absente", { GOOGLE_PLACES_API_KEY: "" }],
    ["Place ID absent", { GOOGLE_PLACE_ID: "" }],
  ])("désactivé (%s) : null, sans appel à Google", async (_l, env) => {
    for (const [k, v] of Object.entries(env)) vi.stubEnv(k, v);
    expect(await getGoogleRating()).toBeNull();
    expect(fetchPlaceRating).not.toHaveBeenCalled();
  });

  it("GOOGLE_PLACE_ID non définie (ni vide) : null, sans appel à Google", async () => {
    vi.stubEnv("GOOGLE_PLACE_ID", undefined);
    expect(process.env.GOOGLE_PLACE_ID).toBeUndefined();
    expect(await getGoogleRating()).toBeNull();
    expect(fetchPlaceRating).not.toHaveBeenCalled();
  });

  it("renvoie la note et la garde 1 h (revalidate 3600)", async () => {
    const rating = { value: 4.9, count: 30 };
    fetchPlaceRating.mockResolvedValue({ name: "Cabinet", rating });
    expect(await getGoogleRating()).toBe(rating);
    expect(fetchPlaceRating).toHaveBeenCalledWith({ apiKey: "clé", placeId: "place", revalidate: 3600 });
    expect(console.info).toHaveBeenCalledWith("[google] note de « Cabinet » : 4.9 (30 avis)");
  });

  it("journal : identifiant de la fiche si Google ne renvoie pas son nom, « ? » si le nombre d'avis est inconnu", async () => {
    fetchPlaceRating.mockResolvedValue({ name: null, rating: { value: 5, count: null } });
    await getGoogleRating();
    expect(console.info).toHaveBeenCalledWith("[google] note de « place » : 5 (? avis)");
  });

  it("aucune note renvoyée : null + avertissement (repli sur Notion)", async () => {
    fetchPlaceRating.mockResolvedValue({ name: null, rating: null });
    expect(await getGoogleRating()).toBeNull();
    expect(console.warn).toHaveBeenCalledWith("[google] « place » : aucune note renvoyée → Note_Google (Notion)");
    fetchPlaceRating.mockResolvedValue({ name: "Cabinet", rating: null });
    await getGoogleRating();
    expect(console.warn).toHaveBeenCalledWith("[google] « Cabinet » : aucune note renvoyée → Note_Google (Notion)");
  });

  it("erreur API : jamais bloquant, null + avertissement", async () => {
    fetchPlaceRating.mockRejectedValue(new Error("timeout"));
    expect(await getGoogleRating()).toBeNull();
    expect(console.warn).toHaveBeenCalledWith("[google] note indisponible (timeout) → Note_Google (Notion)");
  });

  it("erreur qui n'est pas une Error : convertie en texte", async () => {
    fetchPlaceRating.mockRejectedValue("réseau coupé");
    expect(await getGoogleRating()).toBeNull();
    expect(console.warn).toHaveBeenCalledWith("[google] note indisponible (réseau coupé) → Note_Google (Notion)");
  });
});

describe("combineRatings : une fiche Google par cabinet, notes additionnées", () => {
  it("nombres d'avis additionnés, note pondérée par le nombre d'avis", () => {
    expect(combineRatings([{ value: 5, count: 30 }, { value: 4, count: 10 }])).toEqual({ value: 4.75, count: 40 });
  });

  it("une seule note : renvoyée telle quelle ; aucune : null ; fiche sans note ignorée", () => {
    const one = { value: 4.9, count: 12 };
    expect(combineRatings([one])).toBe(one);
    expect(combineRatings([null, one])).toBe(one);
    expect(combineRatings([])).toBeNull();
    expect(combineRatings([null, null])).toBeNull();
  });

  it("nombre d'avis inconnu sur une fiche : moyenne simple, nombre inconnu (jamais un total faux)", () => {
    expect(combineRatings([{ value: 5, count: 30 }, { value: 4, count: null }])).toEqual({ value: 4.5, count: null });
  });
});

describe("getGoogleRating : plusieurs Place ID", () => {
  beforeEach(() => {
    fetchPlaceRating.mockReset();
    vi.spyOn(console, "info").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubEnv("GOOGLE_PLACES_API_KEY", "clé");
    vi.stubEnv("GOOGLE_PLACE_ID", " a , b,a,, ");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("liste séparée par des virgules (espaces et doublons ignorés) : une requête par fiche, notes additionnées", async () => {
    fetchPlaceRating.mockImplementation(async ({ placeId }: { placeId: string }) =>
      placeId === "a" ? { name: "Dudelange", rating: { value: 5, count: 30 } } : { name: "Gare", rating: { value: 4, count: 10 } },
    );
    expect(await getGoogleRating()).toEqual({ value: 4.75, count: 40 });
    expect(fetchPlaceRating.mock.calls.map(([arg]) => arg.placeId)).toEqual(["a", "b"]);
  });

  it("une fiche sans note : avertissement sans repli annoncé, la note de l'autre est gardée", async () => {
    fetchPlaceRating.mockImplementation(async ({ placeId }: { placeId: string }) =>
      placeId === "a" ? { name: "Dudelange", rating: { value: 5, count: 30 } } : { name: "Gare", rating: null },
    );
    expect(await getGoogleRating()).toEqual({ value: 5, count: 30 });
    expect(console.warn).toHaveBeenCalledWith("[google] « Gare » : aucune note renvoyée");
  });

  it("une fiche en erreur : null (un total partiel serait faux)", async () => {
    fetchPlaceRating.mockImplementation(async ({ placeId }: { placeId: string }) => {
      if (placeId === "b") throw new Error("quota");
      return { name: "Dudelange", rating: { value: 5, count: 30 } };
    });
    expect(await getGoogleRating()).toBeNull();
  });
});
