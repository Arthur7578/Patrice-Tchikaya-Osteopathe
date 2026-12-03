import { describe, expect, it, vi } from "vitest";
import { NOTION_SNAPSHOT } from "@/content/notion/snapshot";
import { SLUG_RECORDS, TRANSLATIONS } from "@/lib/i18n/repo";
import { FALLBACK_CONTENT as C } from "./fallback";
import { publishedPages } from "./published";

vi.mock("server-only", () => ({}));

const { contentIn, getSiteContent, slugMapOf } = await import("./get-site-content");

describe("getSiteContent : instantané Notion et traductions du dépôt", () => {
  it("français : l'instantané commité, page de réservation en français", async () => {
    const fr = await getSiteContent();
    expect(fr.seo.h1).toBe(NOTION_SNAPSHOT.seo.h1);
    expect(fr.faq).toEqual(NOTION_SNAPSHOT.faq);
    expect(fr.booking.provider).toBe(NOTION_SNAPSHOT.booking.provider);
  });

  it("autre langue : textes traduits depuis src/content/i18n", async () => {
    const de = await getSiteContent("de");
    expect(de.locale).toBe("de");
    expect(de.seo.h1).toBe(TRANSLATIONS.de[NOTION_SNAPSHOT.seo.h1]);
  });

  it("slugs figés appliqués : chaque page publiée prend son slug enregistré dans la langue", async () => {
    const en = await getSiteContent("en");
    for (const page of publishedPages(en)) {
      const record = SLUG_RECORDS.find((r) => r.locale === "en" && r.slug === page.slug);
      expect(record, page.slug).toBeDefined();
      expect(page.slugs?.fr).toBe(record!.frSlug);
    }
  });
});

describe("contentIn", () => {
  it("page sans slug enregistré : slug français dans toutes les langues", () => {
    const content = { ...C, motifs: C.motifs.map((m, i) => (i === 0 ? { ...m, page: m.page ?? { lastEdited: "2026-01-01T00:00:00.000Z", blocks: [] } } : m)) };
    const first = contentIn(content as typeof C, "pt").motifs[0]!;
    expect(first.slug).toBe(C.motifs[0]!.slug);
  });

  it("page de réservation Doctena : forcée en français sous /fr", () => {
    const booking = { ...C.booking, url: "https://www.doctena.lu/en/booking-form/123" };
    expect(contentIn({ ...C, booking }, "fr").booking.url).toBe("https://www.doctena.lu/fr/booking-form/123");
  });

  it("slugMapOf : une entrée par page publiée", () => {
    expect([...slugMapOf(NOTION_SNAPSHOT).keys()]).toEqual(publishedPages(NOTION_SNAPSHOT).map((m) => m.slug));
  });
});
