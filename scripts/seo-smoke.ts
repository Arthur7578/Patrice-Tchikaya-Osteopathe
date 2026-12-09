/**
 * Vérifications SEO/accessibilité de base sur le HTML réellement servi.
 * Usage : npm run build && npm start   puis   npm run seo:smoke [-- http://localhost:3000]
 */
import { parse } from "node-html-parser";
import { LOCALE_META, isLocale, splitLocalePath } from "@/config/i18n";
import { NOTION_SNAPSHOT } from "@/content/notion/snapshot";
import { placeName, placeNames } from "@/lib/content/locations";
import { localizeBooking, localizeBookings } from "@/lib/i18n/localize-content";

const base = (process.argv[2] ?? process.env.SMOKE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const failures: string[] = [];
const check = (ok: boolean, label: string) => {
  console.log(`${ok ? "✓" : "✗"} ${label}`);
  if (!ok) failures.push(label);
};

/**
 * Contenu attendu : l'instantané Notion commité, source unique du build (comme getSiteContent, sans "server-only",
 * interdit hors runtime Next), lien de réservation dans la langue de la page (Doctena « /fr/… »).
 */
async function loadFrenchContent() {
  return localizeBookings(NOTION_SNAPSHOT, "fr");
}

/**
 * Le lien de RDV répond-il chez le prestataire (évènement renommé ou supprimé, faute dans Url_Booking, langue absente
 * chez Doctena) ? Seulement avec SMOKE_CHECK_BOOKING (contrôle quotidien de la production) : la CI ne dépend d'aucun
 * service tiers. 404 ou 410 : échec. Autre réponse inattendue (blocage anti-robots, panne, réseau) : simple
 * avertissement, car elle ne prouve pas que le lien est cassé.
 */
async function checkBookingUrl(url: string) {
  const status = await fetch(url, { signal: AbortSignal.timeout(20_000) }).then(
    async (r) => {
      await r.body?.cancel();
      return r.status;
    },
    () => 0,
  );
  const label = `lien RDV ${url} chez le prestataire → ${status || "aucune réponse"}`;
  if (status === 404 || status === 410) check(false, label);
  else if (status >= 200 && status < 300) check(true, label);
  else {
    console.log(`⚠ ${label} : à vérifier à la main`);
    if (process.env.GITHUB_ACTIONS) console.log(`::warning title=Lien de rendez-vous::${label} : à vérifier à la main`);
  }
}

async function main() {
  const content = await loadFrenchContent();

  const res = await fetch(`${base}/`);
  check(res.status === 200, `GET / → ${res.status}`);
  const html = await res.text();
  // Bouton « cabinet le plus proche » : la page doit pouvoir demander la position (geolocation=(self)), sans l'ouvrir
  // aux contenus tiers.
  const permissions = res.headers.get("permissions-policy") ?? "";
  if (content.locations.length > 1) check(/geolocation=\(self\)/.test(permissions), `Permissions-Policy : geolocation=(self) (${permissions})`);
  const root = parse(html);

  check(root.querySelector("html")?.getAttribute("lang") === "fr-LU", `<html lang="fr-LU">`);
  const h1s = root.querySelectorAll("h1");
  check(h1s.length === 1, `un seul <h1> (trouvé : ${h1s.length})`);
  // Le <h1> vient de Notion (Titre_SEO_H1) : il doit au moins citer le cabinet principal.
  const mainPlace = placeName(content.locations[0]!);
  check(new RegExp(mainPlace, "i").test(h1s[0]?.text ?? ""), `le <h1> contient « ${mainPlace} »`);

  const title = root.querySelector("title")?.text ?? "";
  check(title.length >= 30 && title.length <= 65, `<title> 30–65 car. (${title.length}) : ${title}`);
  const desc = root.querySelector('meta[name="description"]')?.getAttribute("content") ?? "";
  check(desc.length >= 70 && desc.length <= 160, `meta description 70–160 car. (${desc.length})`);
  const canonical = root.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? "";
  check(/^https:\/\//.test(canonical), `canonical absolue : ${canonical}`);
  check(Boolean(root.querySelector('meta[property="og:image"]')), "og:image présent");

  const imgs = root.querySelectorAll("img");
  check(imgs.every((i) => (i.getAttribute("alt") ?? "").trim().length > 0), `toutes les <img> ont un alt (${imgs.length})`);

  const graphs = root
    .querySelectorAll('script[type="application/ld+json"]')
    .map((s) => JSON.parse(s.textContent) as { "@graph"?: Array<Record<string, unknown>> });
  const types = graphs.flatMap((g) => g["@graph"] ?? []).flatMap((n) => [n["@type"]].flat() as string[]);
  for (const t of ["WebSite", "MedicalBusiness", "Person", "WebPage", "FAQPage"]) check(types.includes(t), `JSON-LD contient ${t}`);
  check(!types.includes("Physician") && !html.includes("AggregateRating"), "pas de Physician ni d'AggregateRating");
  // Un LocalBusiness (MedicalBusiness) par cabinet, avec l'adresse affichée sur la page (NAP identique).
  const businesses = graphs.flatMap((g) => g["@graph"] ?? []).filter((n) => [n["@type"]].flat().includes("MedicalBusiness"));
  check(businesses.length === content.locations.length, `JSON-LD : un MedicalBusiness par cabinet (${businesses.length}/${content.locations.length})`);
  for (const location of content.locations) {
    const node = businesses.find((n) => (n.address as { streetAddress?: string } | undefined)?.streetAddress === location.street);
    check(Boolean(node), `JSON-LD : adresse « ${location.street} »`);
    check(html.includes(location.street), `accueil : adresse « ${location.street} » affichée`);
    const own = location.booking?.url;
    if (own && own !== content.booking.url) {
      check(root.querySelectorAll(`a[href="${own}"]`).length >= 1, `accueil : lien RDV du cabinet « ${location.name} »`);
      if (process.env.SMOKE_CHECK_BOOKING) await checkBookingUrl(own);
    }
  }
  const faq = graphs.flatMap((g) => g["@graph"] ?? []).find((n) => n["@type"] === "FAQPage") as
    | { mainEntity: Array<{ acceptedAnswer: { text: string } }> }
    | undefined;
  const visibleText = root.querySelector("main")?.text ?? "";
  check(Boolean(faq) && faq!.mainEntity.every((q) => visibleText.includes(q.acceptedAnswer.text.slice(0, 40))), "réponses FAQ visibles dans le HTML");

  // Générique et configurable : on vérifie que les CTA pointent vers l'URL de RDV réellement
  // configurée dans Notion (Url_Booking), quel que soit le prestataire (Cal.com, Doctena…).
  const bookingLinks = root.querySelectorAll("a").filter((a) => a.getAttribute("href") === content.booking.url);
  check(bookingLinks.length >= 2, `liens RDV vers ${content.booking.url} présents dans le HTML (${bookingLinks.length})`);
  if (process.env.SMOKE_CHECK_BOOKING) await checkBookingUrl(content.booking.url);
  check(root.querySelectorAll(`a[href^="tel:${content.contact.phoneE164}"]`).length >= 1, `lien tel:${content.contact.phoneE164} présent`);
  const mobile = content.contact.mobilePhone;
  if (mobile) check(root.querySelectorAll(`a[href="tel:${mobile.e164}"]`).length >= 1, `lien tel:${mobile.e164} (mobile) présent`);

  // Page /paiement (guide Wero) : liée depuis l'accueil, un seul <h1>, canonical propre.
  check(root.querySelectorAll('a[href="/paiement"]').length >= 1, "lien vers /paiement présent sur l'accueil");
  const payRes = await fetch(`${base}/paiement`);
  check(payRes.status === 200, `GET /paiement → ${payRes.status}`);
  const payRoot = parse(await payRes.text());
  check(payRoot.querySelectorAll("h1").length === 1, "un seul <h1> sur /paiement");
  const payCanonical = payRoot.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? "";
  check(payCanonical.endsWith("/paiement"), `canonical de /paiement : ${payCanonical}`);

  // Pages motifs (phase 9) : une page par motif publié (Page_Validée + seuil de mots), liée depuis
  // l'accueil (motifs) ou /articles (tous) et le sitemap, avec ses propres métadonnées et son JSON-LD (MedicalWebPage + fil d'Ariane).
  // Les guides (Type = Page d'information : kiné, ordonnance, région frontalière…) suivent les mêmes contrôles, avec
  // une WebPage au lieu d'une MedicalWebPage et sans « à {ville} » imposé dans le <h1>.
  const published = [
    ...content.motifs.filter((m) => m.page).map((entry) => ({ entry, kind: "motif" as const })),
    ...content.guides.filter((g) => g.page).map((entry) => ({ entry, kind: "guide" as const })),
  ];
  console.log(`ℹ pages motifs et guides publiées : ${published.length}`);
  const sitemap = await (await fetch(`${base}/sitemap.xml`)).text();
  for (const { entry: m, kind } of published) {
    const path = `/${m.slug}`;
    // Seuls les motifs ont une carte sur l'accueil ; les pages d'information sont atteintes par /articles
    // (lien du pied de page, contrôlé plus bas, avec un lien par page publiée).
    if (kind === "motif") check(root.querySelectorAll(`a[href="${path}"]`).length >= 1, `accueil : lien vers ${path}`);
    check(sitemap.includes(`${path}</loc>`), `sitemap : ${path}`);
    const r = await fetch(`${base}${path}`);
    check(r.status === 200, `GET ${path} → ${r.status}`);
    const page = parse(await r.text());
    const pageH1 = page.querySelectorAll("h1");
    check(
      pageH1.length === 1 && (kind === "guide" || placeNames(content).every((place) => pageH1[0].text.includes(place))),
      `${path} : un seul <h1>${kind === "motif" ? `, avec « ${placeNames(content).join(" », « ")} »` : ""}`,
    );
    const pageTitle = page.querySelector("title")?.text ?? "";
    check(pageTitle.length >= 30 && pageTitle.length <= 65, `${path} : <title> 30–65 car. (${pageTitle.length}) : ${pageTitle}`);
    const pageDesc = page.querySelector('meta[name="description"]')?.getAttribute("content") ?? "";
    check(pageDesc.length >= 70 && pageDesc.length <= 160, `${path} : meta description 70–160 car. (${pageDesc.length})`);
    const pageCanonical = page.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? "";
    check(/^https:\/\//.test(pageCanonical) && pageCanonical.endsWith(path), `${path} : canonical ${pageCanonical}`);
    check(Boolean(page.querySelector('meta[property="og:image"]')), `${path} : og:image présent`);
    const pageTypes = page
      .querySelectorAll('script[type="application/ld+json"]')
      .flatMap((s) => (JSON.parse(s.textContent) as { "@graph"?: Array<Record<string, unknown>> })["@graph"] ?? [])
      .flatMap((n) => [n["@type"]].flat() as string[]);
    const pageType = kind === "motif" ? "MedicalWebPage" : "WebPage";
    check(pageTypes.includes(pageType) && pageTypes.includes("BreadcrumbList"), `${path} : JSON-LD ${pageType} + BreadcrumbList`);
    check(!pageTypes.includes("Physician"), `${path} : pas de Physician`);
    const pageBooking = page.querySelectorAll("a").filter((a) => a.getAttribute("href") === content.booking.url);
    check(pageBooking.length >= 2, `${path} : liens RDV (${pageBooking.length})`);
    // Versions dans les autres langues (slugs traduits) : chaque lien hreflang répond directement (200, sans redirection).
    for (const link of page.querySelectorAll('link[rel="alternate"]')) {
      if (link.getAttribute("hreflang") === "x-default") continue;
      const other = new URL(link.getAttribute("href") ?? "").pathname;
      if (other === path) continue;
      const res = await fetch(`${base}${other}`, { redirect: "manual" });
      check(res.status === 200, `${path} : version ${link.getAttribute("hreflang")} ${other} → ${res.status}`);
    }
  }
  // Textes d'attente encore visibles (« [À COMPLÉTER …] ») sur chaque page du sitemap : critère de mise en ligne
  // du plan (§J). Signalés sans faire échouer : seules des données du cabinet peuvent les remplacer.
  // Pages françaises seulement : les textes d'attente sont les mêmes (en français) dans toutes les langues.
  const sitemapPaths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map((m) => new URL(m[1]).pathname)
    .filter((path) => splitLocalePath(path).locale === "fr");
  for (const path of sitemapPaths) {
    const text = parse(await (await fetch(`${base}${path}`)).text()).querySelector("main")?.text ?? "";
    for (const placeholder of text.match(/\[[^\]]*(?:à compléter|à valider|mettre le)[^\]]*\]/gi) ?? []) {
      console.log(`⚠ ${path} : texte d'attente visible « ${placeholder} »`);
      if (process.env.GITHUB_ACTIONS) console.log(`::warning title=Texte d'attente visible (${path})::${placeholder}`);
    }
  }

  // Toutes les pages du sitemap, dans toutes les langues : longueurs du <title> et de la meta description (au-delà,
  // Google coupe), titres et descriptions uniques par langue, Open Graph complet (partage WhatsApp, Facebook…).
  const seen = new Map<string, string>();
  for (const loc of [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1])) {
    const path = new URL(loc).pathname;
    const { locale } = splitLocalePath(path);
    const page = parse(await (await fetch(`${base}${path}`)).text());
    const pageTitle = page.querySelector("title")?.text ?? "";
    check(pageTitle.length >= 30 && pageTitle.length <= 65, `${path} : <title> 30–65 car. (${pageTitle.length}) : ${pageTitle}`);
    const pageDesc = page.querySelector('meta[name="description"]')?.getAttribute("content") ?? "";
    check(pageDesc.length >= 70 && pageDesc.length <= 160, `${path} : meta description 70–160 car. (${pageDesc.length})`);
    for (const [kind, value] of [["<title>", pageTitle], ["meta description", pageDesc]] as const) {
      const other = seen.get(`${locale} ${kind} ${value}`);
      check(!other, `${path} : ${kind} unique${other ? ` (identique à ${other})` : ""}`);
      seen.set(`${locale} ${kind} ${value}`, path);
    }
    const og = (property: string) => page.querySelector(`meta[property="og:${property}"]`)?.getAttribute("content") ?? "";
    const pageCanonical = page.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? "";
    check(og("url") === pageCanonical, `${path} : og:url = canonical (${og("url")})`);
    check(og("locale") === LOCALE_META[locale].ogLocale, `${path} : og:locale ${LOCALE_META[locale].ogLocale} (${og("locale")})`);
    check(Boolean(og("site_name")) && /\/opengraph-image\?v=\w+$/.test(og("image")), `${path} : og:site_name et og:image versionnée (${og("image")})`);
  }

  // /articles : liste de toutes les pages publiées, liée depuis le pied de page (donc depuis l'accueil).
  if (published.length > 0) {
    check(root.querySelectorAll('a[href="/articles"]').length >= 1, "lien vers /articles présent sur l'accueil (pied de page)");
    check(sitemap.includes("/articles</loc>"), "sitemap : /articles");
    const listRes = await fetch(`${base}/articles`);
    check(listRes.status === 200, `GET /articles → ${listRes.status}`);
    const list = parse(await listRes.text());
    check(list.querySelectorAll("h1").length === 1, "un seul <h1> sur /articles");
    check((list.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? "").endsWith("/articles"), "canonical de /articles");
    for (const { entry } of published) {
      check(list.querySelectorAll(`main a[href="/${entry.slug}"]`).length === 1, `/articles : lien vers /${entry.slug}`);
    }
  }
  // Langues traduites, annoncées par hreflang sur l'accueil : chaque version répond, dans sa langue, avec sa propre
  // canonical et un contenu réellement traduit (le <h1> diffère du français).
  const alternates = root
    .querySelectorAll('link[rel="alternate"]')
    .map((l) => ({ lang: l.getAttribute("hreflang") ?? "", href: l.getAttribute("href") ?? "" }))
    .filter((a) => isLocale(a.lang) && a.lang !== "fr");
  console.log(`ℹ langues traduites annoncées : ${alternates.map((a) => a.lang).join(", ") || "aucune"}`);
  for (const { lang, href } of alternates) {
    const path = new URL(href).pathname;
    const r = await fetch(`${base}${path}`);
    check(r.status === 200, `GET ${path} → ${r.status}`);
    const page = parse(await r.text());
    check(page.querySelector("html")?.getAttribute("lang") === LOCALE_META[lang as keyof typeof LOCALE_META].htmlLang, `${path} : <html lang> de la langue`);
    const pageH1 = page.querySelectorAll("h1");
    check(pageH1.length === 1, `${path} : un seul <h1>`);
    check(pageH1[0]?.text.trim() !== h1s[0]?.text.trim(), `${path} : <h1> traduit (« ${pageH1[0]?.text.trim()} »)`);
    check((page.querySelector('link[rel="canonical"]')?.getAttribute("href") ?? "").endsWith(path), `${path} : canonical propre`);
    check(page.querySelectorAll('link[rel="alternate"]').length === alternates.length + 2, `${path} : hreflang vers toutes les langues (+ x-default)`);
    check(sitemap.includes(`${path}</loc>`), `sitemap : ${path}`);
    // Lien de RDV dans la langue de la page (Doctena « /de/… », « /pt/… ») : présent, et existant chez le prestataire.
    const localBooking = localizeBooking(content.booking, lang as keyof typeof LOCALE_META).url;
    check(page.querySelectorAll("a").some((a) => a.getAttribute("href") === localBooking), `${path} : liens RDV vers ${localBooking}`);
    if (process.env.SMOKE_CHECK_BOOKING && localBooking !== content.booking.url) await checkBookingUrl(localBooking);
  }

  const unknown = await fetch(`${base}/page-qui-n-existe-pas`);
  check(unknown.status === 404, `slug inconnu → ${unknown.status} (404 attendu)`);

  for (const path of ["/robots.txt", "/sitemap.xml"]) {
    const r = await fetch(`${base}${path}`);
    check(r.status === 200, `GET ${path} → ${r.status}`);
  }
  const llms = await fetch(`${base}/llms.txt`);
  console.log(`ℹ GET /llms.txt → ${llms.status} (404 attendu hors production)`);
  const robotsMeta =root.querySelector('meta[name="robots"]')?.getAttribute("content") ?? "(absente)";
  console.log(`ℹ meta robots : ${robotsMeta} (noindex attendu hors production)`);

  if (failures.length > 0) {
    console.error(`\n${failures.length} échec(s).`);
    process.exit(1);
  }
  console.log("\nTout est vert.");
}

void main();
