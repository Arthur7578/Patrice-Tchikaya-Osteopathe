import { afterEach, describe, expect, it, vi } from "vitest";
import { COPY_FR as COPY, navLinks } from "@/content/ui-copy";

const NAV = navLinks("fr");
import { FALLBACK_CONTENT as C } from "@/lib/content/fallback";
import type { SiteContent } from "@/lib/content/types";
import { bookingAnchors, expectSiteRules, render, visibleText } from "@/test/render";
import { BackToHome } from "./back-to-home";
import { MobileActionBar } from "./mobile-action-bar";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";
import { SkipLink } from "./skip-link";

/** Contenu à un seul cabinet, et variante de ce cabinet. */
const ONE: SiteContent = { ...C, locations: [C.locations[0]!] };
const withLocation = (patch: Partial<SiteContent["locations"][number]>): SiteContent => ({ ...ONE, locations: [{ ...ONE.locations[0]!, ...patch }] });

vi.mock("./mobile-menu", () => ({ MobileMenu: () => <div data-testid="mobile-menu" /> }));
// <Link> marqué : permet de vérifier quels liens passent par le routeur de Next.js.
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} data-next-link="" {...rest}>
      {children}
    </a>
  ),
}));

describe("SiteHeader", () => {
  const root = render(<SiteHeader content={C} />);

  it("respecte les règles du site", () => expectSiteRules(root));

  it("n'a aucun <h1> (un seul par page, dans le contenu)", () => {
    expect(root.querySelectorAll("h1")).toHaveLength(0);
  });

  it("liste l'accueil et toute la navigation, et embarque le menu mobile", () => {
    const hrefs = root.querySelectorAll("a").map((a) => a.getAttribute("href"));
    expect(hrefs).toContain("/");
    for (const item of NAV) expect(hrefs).toContain(item.href);
    expect(root.querySelector('[data-testid="mobile-menu"]')).not.toBeNull();
  });

  it("propose un CTA de RDV en vrai <a href> (règle 6)", () => {
    expect(bookingAnchors(root, C.booking.url).length).toBeGreaterThanOrEqual(1);
  });

  it("les liens d'ancre sont des <a> natifs : <Link> ramène en haut de page quand l'ancre est déjà dans l'URL", () => {
    const anchors = root.querySelectorAll("a").filter((a) => a.getAttribute("href")?.includes("#"));
    expect(anchors.length).toBeGreaterThan(NAV.length); // la navigation et la pastille de la ville
    for (const a of anchors) expect(a.hasAttribute("data-next-link"), a.getAttribute("href")).toBe(false);
    expect(root.querySelector('a[href="/"][data-next-link]'), "« Accueil » reste un <Link>").not.toBeNull();
  });
});

describe("SiteFooter", () => {
  const root = render(<SiteFooter content={C} />);

  it("respecte les règles du site", () => expectSiteRules(root));

  it("lie les pages légales et le téléphone du cabinet", () => {
    const hrefs = root.querySelectorAll("a").map((a) => a.getAttribute("href"));
    expect(hrefs).toEqual(expect.arrayContaining(["/mentions-legales", "/confidentialite", `tel:${C.contact.phoneE164}`]));
  });

  it("ne répète pas le lien « Accueil » (réservé au header)", () => {
    expect(visibleText(root)).not.toMatch(/\bAccueil\b/);
  });

  it("affiche le numéro mobile seulement s'il est renseigné", () => {
    const mobile = { display: "+352 691 000 000", e164: "+352691000000" };
    const withMobile = { ...C, contact: { ...C.contact, mobilePhone: mobile } } as SiteContent;
    const without = { ...C, contact: { ...C.contact, mobilePhone: null } } as SiteContent;
    expect(render(<SiteFooter content={withMobile} />).querySelector(`a[href="tel:${mobile.e164}"]`)).not.toBeNull();
    expect(render(<SiteFooter content={without} />).querySelector(`a[href="tel:${mobile.e164}"]`)).toBeNull();
  });

  it("cabinet dont le numéro est le mobile (sans standard) : annoncé « Mobile : », pas « Cabinet : »", () => {
    const mobile = C.contact.mobilePhone!;
    const locations = C.locations.map((l, i) => (i === 1 ? { ...l, phone: mobile } : l));
    const text = visibleText(render(<SiteFooter content={{ ...C, locations }} />));
    expect(text).toContain(`${COPY.infos.labels.phoneMobile.replace(/\u00a0/g, " ")} ${mobile.display}`);
    expect(text).not.toContain(`${COPY.infos.labels.phoneOffice.replace(/\u00a0/g, " ")} ${mobile.display}`);
    expect(text).toContain(`${COPY.infos.labels.phoneOffice.replace(/\u00a0/g, " ")} ${C.locations[0]!.phone!.display}`);
  });
});

describe("MobileActionBar : plusieurs cabinets", () => {
  it("le bouton d'appel ouvre le choix du cabinet (popover), sans lien tel: direct", () => {
    const root = render(
      <MobileActionBar booking={C.booking} phoneE164={C.contact.phoneE164} bookLabel={COPY.cta.bookMobile} callLabel={COPY.cta.callChoose} callChoiceId="choix-appel" />,
    );
    const button = root.querySelector("button[popovertarget]")!;
    expect(button.getAttribute("popovertarget")).toBe("choix-appel");
    expect(button.getAttribute("aria-label")).toBe(COPY.cta.callChoose);
    expect(root.querySelector('a[href^="tel:"]')).toBeNull();
  });
});

describe("MobileActionBar", () => {
  const root = render(<MobileActionBar booking={C.booking} phoneE164={C.contact.phoneE164} bookLabel={COPY.cta.bookMobile} callLabel={COPY.cta.callCabinet(C.contact.phoneDisplay)} />);

  it("contient un appel (tel:) et un RDV en vrais liens <a href>", () => {
    expect(root.querySelector(`a[href="tel:${C.contact.phoneE164}"]`)).not.toBeNull();
    expect(bookingAnchors(root, C.booking.url)).toHaveLength(1);
  });
});

describe("SkipLink et BackToHome", () => {
  it("le lien d'évitement pointe vers #contenu", () => {
    expect(render(<SkipLink locale="fr" />).querySelector("a")?.getAttribute("href")).toBe("#contenu");
  });

  it("BackToHome renvoie vers l'accueil", () => {
    expect(render(<BackToHome locale="fr" />).querySelector("a")?.getAttribute("href")).toBe("/");
  });
});

describe("SiteFooter : pages d'information", () => {
  const page = { blocks: [], wordCount: 300, lastEdited: "2026-10-01T00:00:00.000Z" };
  const guide = (slug: string, published: boolean) => ({
    title: `Guide ${slug}`, slug, description: "Description.", icon: "Sparkles", notionPageId: null, page: published ? page : null,
  });

  it("un seul lien « Tous les articles » (jamais un lien par page) quand des pages sont publiées", () => {
    const root = render(<SiteFooter content={{ ...C, guides: [guide("publie", true), guide("brouillon", false)] }} />);
    expect(root.querySelector('a[href="/articles"]')?.text).toBe("Tous les articles");
    expect(root.querySelector('a[href="/publie"]')).toBeNull();
    expect(root.querySelector('a[href="/brouillon"]')).toBeNull();
  });

  it("aucune page publiée : pas de lien vers /articles (la page n'existerait pas)", () => {
    const unpublished = { ...C, motifs: C.motifs.map((m) => ({ ...m, page: null })), guides: [guide("brouillon", false)] };
    expect(render(<SiteFooter content={unpublished} />).querySelector('a[href="/articles"]')).toBeNull();
  });
});

describe("SiteFooter : horaires", () => {
  it("liste les horaires seulement s'ils existent", () => {
    const withHours = withLocation({ openingHoursLines: ["Lundi : 8h – 19h"] });
    expect(visibleText(render(<SiteFooter content={withHours} />))).toContain("Lundi : 8h – 19h");
    expect(visibleText(render(<SiteFooter content={withLocation({ openingHoursLines: [] })} />))).not.toContain("Lundi");
  });
});

describe("SiteFooter : lien « Gérer les cookies »", () => {
  afterEach(() => vi.unstubAllEnvs());

  it.each([
    ["absent sans identifiant GTM", "", false],
    ["absent avec un identifiant invalide", "GTM-abc", false],
    ["absent si l'identifiant est précédé d'autre chose", "xGTM-ABC123", false],
    ["absent si l'identifiant est suivi d'autre chose", "GTM-ABC123'", false],
    ["présent (rouvre la bannière) avec un identifiant valide", "GTM-ABC123", true],
  ])("%s", (_label, id, expected) => {
    vi.stubEnv("NEXT_PUBLIC_GTM_ID", id);
    expect(Boolean(render(<SiteFooter content={C} />).querySelector('a[href="#cookies"]'))).toBe(expected);
  });
});

describe("SiteFooter : contenu", () => {
  it("téléphones précédés de leur libellé ; navigation complète ; fiche Google seulement si elle existe", () => {
    const mobile = { display: "+352 691 044 147", e164: "+352691044147" };
    const root = render(<SiteFooter content={{ ...withLocation({ phone: null, googleBusinessUrl: "https://g.page/r/ABC" }), contact: { ...C.contact, mobilePhone: mobile } }} />);
    const text = visibleText(root);
    expect(text).toContain(`Cabinet : ${C.contact.phoneDisplay}`);
    expect(text).toContain(`${COPY.infos.mobileFallback.replace(/\u00a0/g, " ")} ${mobile.display}`);
    for (const item of NAV) expect(root.querySelector(`footer a[href="${item.href}"]`)?.text, item.href).toBe(item.label);
    const google = root.querySelector('a[href="https://g.page/r/ABC"]');
    expect(google?.getAttribute("target")).toBe("_blank");
    expect(google?.text).toContain("Fiche Google");
    expect(render(<SiteFooter content={withLocation({ googleBusinessUrl: null })} />).querySelector('a[target="_blank"]')).toBeNull();
  });

  it("sans horaires : pas de liste vide sous l'adresse", () => {
    const lists = (lines: string[]) => render(<SiteFooter content={withLocation({ openingHoursLines: lines })} />).querySelectorAll("footer ul").length;
    expect(lists(["Lundi : 8h – 19h"])).toBe(lists([]) + 1);
  });

  it("plusieurs cabinets : titre au pluriel, nom, adresse et téléphone propre de chacun (aucun pour un cabinet sans ligne) ; fiches Google nommées par lieu", () => {
    const [dudelange, gare] = C.locations;
    const content = { ...C, locations: [dudelange!, { ...gare!, phone: null, googleBusinessUrl: "https://g.page/r/GARE" }] };
    const root = render(<SiteFooter content={content} />);
    const text = visibleText(root);
    expect(text).toContain(COPY.footer.cabinets);
    const addresses = root.querySelectorAll("footer address");
    // Du nord au sud, comme la carte des infos pratiques.
    expect(addresses.map((a) => a.querySelector("span")?.text)).toEqual([gare!.name, dudelange!.name]);
    expect(visibleText(addresses[0]!)).toContain(gare!.street);
    expect(addresses[0]!.querySelector('a[href^="tel:"]')).toBeNull(); // pas de numéro propre : jamais celui d'un autre cabinet
    expect(addresses[1]!.querySelector(`a[href="tel:${dudelange!.phone!.e164}"]`)).not.toBeNull();
    expect(root.querySelector('a[href="https://g.page/r/GARE"]')?.text).toContain("(Luxembourg-Gare)");
    expect(root.querySelector(`a[href="${dudelange!.googleBusinessUrl}"]`)?.text).toContain("(Dudelange)");
    expectSiteRules(root);
  });
});

