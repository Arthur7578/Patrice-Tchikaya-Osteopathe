import { describe, expect, it, vi } from "vitest";
import { FALLBACK_CONTENT as C } from "@/lib/content/fallback";
import type { SiteContent } from "@/lib/content/types";
import { render, visibleText } from "@/test/render";

const enabled = vi.hoisted(() => ({ locales: ["fr", "de", "en", "lb", "pt"] }));
vi.mock("@/config/i18n", async (orig) => {
  const actual = await orig<typeof import("@/config/i18n")>();
  return { ...actual, get ENABLED_LOCALES() { return enabled.locales; } };
});
// Sélecteur remplacé par ses props : vérifie ce que l'en-tête lui transmet.
vi.mock("./language-switcher", () => ({
  LanguageSwitcher: ({ pages, variant }: { pages: unknown; variant?: string }) => (
    <div data-testid="switcher" data-variant={variant ?? "dropdown"} data-pages={JSON.stringify(pages)} />
  ),
}));
vi.mock("./mobile-menu", () => ({ MobileMenu: ({ children }: { children: React.ReactNode }) => <div data-testid="mobile-menu">{children}</div> }));
vi.mock("next/link", () => ({ default: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a> }));
const { SiteHeader } = await import("./site-header");

describe("SiteHeader : lieux et sélecteur de langue", () => {
  it("cabinets séparés par « · »", () => {
    expect(visibleText(render(<SiteHeader content={C} />))).toContain("Dudelange · Luxembourg-Gare");
  });

  it("slugs traduits des pages publiées transmis au sélecteur (en-tête et menu mobile)", () => {
    const slugs = { fr: "mal-de-dos", de: "rueckenschmerzen", en: "back-pain", lb: "mal-de-dos", pt: "dor-nas-costas" };
    const page = { lastEdited: "2026-10-01T00:00:00.000Z", wordCount: 300, blocks: [] };
    const content = { ...C, motifs: [{ ...C.motifs[0]!, page, slugs }, { ...C.motifs[1]!, page: null }] } as SiteContent;
    const switchers = render(<SiteHeader content={content} />).querySelectorAll('[data-testid="switcher"]');
    expect(switchers.map((s) => s.getAttribute("data-variant"))).toEqual(["dropdown", "inline"]);
    for (const s of switchers) expect(JSON.parse(s.getAttribute("data-pages")!)).toEqual([slugs]);
  });

  it("une seule langue publiée : aucun sélecteur", () => {
    enabled.locales = ["fr"];
    expect(render(<SiteHeader content={C} />).querySelectorAll('[data-testid="switcher"]')).toHaveLength(0);
    enabled.locales = ["fr", "de", "en", "lb", "pt"];
  });
});
