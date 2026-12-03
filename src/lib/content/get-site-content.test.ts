import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FALLBACK_CONTENT } from "./fallback";

vi.mock("server-only", () => ({}));
// `cache` de React n'existe qu'en runtime Next : on le rend transparent pour tester chaque appel.
vi.mock("react", async (orig) => ({ ...(await orig<typeof import("react")>()), cache: <T>(fn: T) => fn }));

// `unstable_cache` n'existe qu'en runtime Next : on le rend transparent, en gardant ses arguments pour les vérifier.
const unstableCache = vi.fn(<T>(fn: T, ...args: unknown[]) => {
  void args;
  return fn;
});
vi.mock("next/cache", () => ({ unstable_cache: unstableCache }));

const localizeContent = vi.fn(async (content: object, locale: string) => ({ ...content, locale }));
const translateTexts = vi.fn();
vi.mock("@/lib/i18n/localize", () => ({ localizeContent, translateTexts }));
// Slugs traduits : pas de stockage par défaut (dev, CI) ; un test en fournit un.
const blobSlugStore = vi.fn((): unknown => null);
vi.mock("@/lib/i18n/slug-store", () => ({ blobSlugStore }));
const resolveSlugs = vi.fn();
vi.mock("@/lib/i18n/slugs", () => ({ resolveSlugs }));
// Langues publiées : fixées ici (elles dépendent de la clé API, lue à l'import de @/config/i18n).
vi.mock("@/config/i18n", async (orig) => ({ ...(await orig<typeof import("@/config/i18n")>()), ENABLED_LOCALES: ["fr", "en"] }));

const fetchSiteContent = vi.fn();
vi.mock("@/lib/notion/fetch-content", () => ({ fetchSiteContent }));
vi.mock("@/lib/notion/client", () => ({ createNotionClient: vi.fn(() => ({})) }));

const { getSiteContent } = await import("./get-site-content");
// Appel fait à l'import du module : relevé avant que les mocks soient réinitialisés entre les tests.
const cacheArgs = unstableCache.mock.calls[0]!.slice(1);
const slugCacheArgs = unstableCache.mock.calls.find((c) => (c[1] as string[] | undefined)?.[0] === "translated-slugs-v2")?.slice(1);

/**
 * Le contenu de secours en français, tel que le sert `getSiteContent` : seul le lien de RDV peut changer (page Doctena
 * forcée en français, même si Notion, donc le secours, garde l'URL d'une autre langue). Comparer le reste évite de
 * dépendre de la langue de l'URL saisie dans Notion.
 */
function expectFallbackContent(content: typeof FALLBACK_CONTENT) {
  const { booking, ...rest } = content;
  const { booking: fallbackBooking, ...fallbackRest } = FALLBACK_CONTENT;
  expect(rest).toEqual(fallbackRest);
  expect(booking.provider).toBe(fallbackBooking.provider);
}

describe("getSiteContent", () => {
  beforeEach(() => {
    fetchSiteContent.mockReset();
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubEnv("NOTION_TOKEN", "");
    vi.stubEnv("VERCEL_ENV", "");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("sans NOTION_TOKEN (dev/CI) : renvoie le contenu de secours", async () => {
    expectFallbackContent(await getSiteContent());
    expect(fetchSiteContent).not.toHaveBeenCalled();
    expect(console.warn).toHaveBeenCalledWith("[content] NOTION_TOKEN absent → contenu de secours (src/lib/content/fallback.ts)");
  });

  it("sans NOTION_TOKEN en production Vercel : lève au lieu de servir le snapshot", async () => {
    vi.stubEnv("VERCEL_ENV", "production");
    await expect(getSiteContent()).rejects.toThrow(/NOTION_TOKEN manquant/);
  });

  it("avec NOTION_TOKEN : renvoie le contenu Notion et journalise les avertissements", async () => {
    vi.stubEnv("NOTION_TOKEN", "tok");
    fetchSiteContent.mockResolvedValue({ content: { ...FALLBACK_CONTENT, faq: [] }, warnings: ["colonne absente"] });
    expect((await getSiteContent()).faq).toEqual([]);
    expect(console.warn).toHaveBeenCalledWith("[notion] colonne absente");
  });

  it("la lecture Notion est mise en cache (étiquette purgée par /api/revalidate, 60 s) sans jeton dans la clé", () => {
    expect(cacheArgs).toEqual([["site-content"], { revalidate: 60, tags: ["site-content"] }]);
  });

  it("erreur API Notion : propage l'erreur (jamais de repli silencieux)", async () => {
    vi.stubEnv("NOTION_TOKEN", "tok");
    fetchSiteContent.mockRejectedValue(new Error("Notion 500"));
    await expect(getSiteContent()).rejects.toThrow("Notion 500");
  });

  it("autre langue publiée : contenu français traduit (src/lib/i18n)", async () => {
    const content = await getSiteContent("en");
    expect(localizeContent).toHaveBeenCalledWith(FALLBACK_CONTENT, "en");
    expect(content.locale).toBe("en");
  });

  it("langue non publiée (traduction non configurée) : erreur, jamais de français sous une autre langue", async () => {
    await expect(getSiteContent("pt")).rejects.toThrow(/non publiée/);
  });

  it("français : page de réservation Doctena en français, même si l'URL collée dans Notion est en anglais", async () => {
    vi.stubEnv("NOTION_TOKEN", "tok");
    const booking = { url: "https://www.doctena.lu/en/booking-form/calendar/abc", provider: "generic" as const, calLink: null, calOrigin: null };
    fetchSiteContent.mockResolvedValue({ content: { ...FALLBACK_CONTENT, booking }, warnings: [] });
    expect((await getSiteContent()).booking.url).toBe("https://www.doctena.lu/fr/booking-form/calendar/abc");
  });

  it("slugs traduits : avec un stockage, chaque langue reçoit les slugs figés (français compris, pour le hreflang)", async () => {
    const store = { list: vi.fn(async () => []), create: vi.fn() };
    blobSlugStore.mockReturnValue(store);
    const published = FALLBACK_CONTENT.motifs.find((m) => m.page)!;
    const slugs = { fr: published.slug, de: "de-slug", en: "en-slug", lb: published.slug, pt: published.slug };
    resolveSlugs.mockResolvedValue(new Map([[published.slug, { slugs, aliases: { fr: [], de: [], en: [published.slug], lb: [], pt: [] } }]]));
    const en = await getSiteContent("en");
    expect(en.motifs.find((m) => m.slugs)).toMatchObject({ slug: "en-slug", aliases: [published.slug] });
    const fr = await getSiteContent();
    expect(fr.motifs.find((m) => m.slugs)).toMatchObject({ slug: published.slug, slugs });
    const options = resolveSlugs.mock.calls[0]![0];
    expect(options.locales).toEqual(["fr", "en"]);
    expect(options.translate).toBe(translateTexts);
    expect(options.pages).toContainEqual({ pageKey: `slug-${published.slug}`, frSlug: published.slug }); // pas d'id Notion dans le contenu de secours
    expect(options.store).toBe(store); // lectures directes : c'est la table entière qui est en cache
    blobSlugStore.mockReturnValue(null);
  });

  it("table des slugs : un seul calcul pour les pages rendues en même temps (unstable_cache ne regroupe pas)", async () => {
    blobSlugStore.mockReturnValue({ list: vi.fn(async () => []), create: vi.fn() });
    resolveSlugs.mockReset();
    let release!: () => void;
    resolveSlugs.mockImplementation(() => new Promise((resolve) => (release = () => resolve(new Map()))));
    const pages = Promise.all([getSiteContent("en"), getSiteContent(), getSiteContent("en")]);
    await vi.waitFor(() => expect(resolveSlugs).toHaveBeenCalled());
    release();
    await pages;
    expect(resolveSlugs).toHaveBeenCalledTimes(1);
    blobSlugStore.mockReturnValue(null);
  });

  it("table des slugs en cache sans expiration, sous la liste des pages (store relu seulement quand elle change)", () => {
    expect(slugCacheArgs).toBeDefined();
    expect(slugCacheArgs![1]).toEqual({ revalidate: false, tags: ["translated-slugs"] });
    // Pages = argument de la fonction (clé de cache) ; langues publiées dans la clé (fermeture de la fonction).
    expect(slugCacheArgs![0]).toContain("fr,en");
  });

  it("sans stockage : aucun slug traduit (contenu de secours renvoyé tel quel)", async () => {
    resolveSlugs.mockClear();
    expectFallbackContent(await getSiteContent());
    expect(resolveSlugs).not.toHaveBeenCalled();
  });
});
