import type {
  BreadcrumbList, FAQPage, Graph, MedicalBusiness, MedicalWebPage, OpeningHoursSpecification, Person, WebPage, WebSite,
} from "schema-dts";
import { LOCALE_META, localePath, type Locale } from "@/config/i18n";
import { SITE_URL } from "@/config/site";
import { getCopy } from "@/content/ui-copy";
import { cityNames, googleBusinessUrls, locationBooking, placeNames } from "@/lib/content/locations";
import type { Motif, MotifPage, PracticeLocation, SiteContent } from "@/lib/content/types";
import { googleMapsSearchUrl } from "@/lib/maps";

export const ids = {
  website: `${SITE_URL}/#website`,
  organization: `${SITE_URL}/#organization`,
  person: `${SITE_URL}/#person`,
  /** Un nœud par cabinet : « https://…/#osteopathe-dudelange ». */
  location: (id: string) => `${SITE_URL}/#${id}`,
  webpage: (path = "/") => `${SITE_URL}${path}#webpage`,
  faq: (homePath = "/") => `${SITE_URL}${homePath}#faq`,
};

/** URL absolue d'une page dans une langue. */
const absolute = (locale: Locale, path: string) => `${SITE_URL}${localePath(locale, path)}`;

const DAY_URI = {
  Mo: "https://schema.org/Monday", Tu: "https://schema.org/Tuesday", We: "https://schema.org/Wednesday",
  Th: "https://schema.org/Thursday", Fr: "https://schema.org/Friday", Sa: "https://schema.org/Saturday",
  Su: "https://schema.org/Sunday",
} as const;

/** Horaires d'un cabinet au format schema.org ; undefined s'ils sont absents ou illisibles. */
const openingHoursSpecification = (l: PracticeLocation): OpeningHoursSpecification[] | undefined =>
  l.openingHours?.map((r) => ({
    "@type": "OpeningHoursSpecification",
    dayOfWeek: r.days.map((d) => DAY_URI[d]),
    opens: r.opens,
    closes: r.closes,
  }));

/**
 * Graphe global (layout) : WebSite + praticien (Person) + organisation (MedicalOrganization) + un MedicalBusiness par
 * cabinet (LocalBusiness : adresse, coordonnées, horaires, fiche Google). Plusieurs établissements : un nœud
 * LocalBusiness chacun, reliés à l'organisation (subOrganization / parentOrganization), voir DECISIONS 02/12/2026.
 */
export function buildSiteGraph(c: SiteContent): Graph {
  const copy = getCopy(c.locale);
  const images = [c.images.hero.src, c.images.cabinet.src, c.images.portrait.src].filter(
    (s): s is string => Boolean(s),
  );
  const paymentAccepted = ["Wero", c.payment.otherMethods].filter(Boolean).join(", "); // cf. page /paiement
  const single = c.locations.length === 1;

  // "Physician" = médecin au sens schema.org : titre protégé -> on ne l'affirme pas.
  // MedicalOrganization : autorise medicalSpecialty / isAcceptingNewPatients ; les lieux sont les MedicalBusiness.
  const organization = {
    "@type": "MedicalOrganization",
    "@id": ids.organization,
    name: `${c.practitioner.name} – ${c.practitioner.title}`,
    description: c.about.shortBio,
    url: SITE_URL,
    telephone: c.contact.phoneE164,
    image: images.length > 0 ? images : undefined,
    areaServed: [
      ...cityNames(c).map((name) => ({ "@type": "City", name })),
      { "@type": "Country", name: "Luxembourg" },
    ],
    medicalSpecialty: "https://schema.org/Musculoskeletal",
    isAcceptingNewPatients: true,
    sameAs: c.sameAs.length > 0 ? c.sameAs : undefined,
    subOrganization: c.locations.map((l) => ({ "@id": ids.location(l.id) })),
    potentialAction: {
      "@type": "ReserveAction",
      name: copy.cta.book,
      target: c.booking.url,
    },
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: copy.motifs.eyebrow,
      itemListElement: c.motifs.map((m) => ({
        "@type": "Offer",
        itemOffered: {
          "@type": "Service",
          name: m.title,
          description: m.description,
          url: m.page ? absolute(c.locale, `/${m.slug}`) : undefined, // page détaillée publiée (phase 9)
        },
      })),
    },
  } as unknown as MedicalBusiness; // schema-dts ne type pas MedicalOrganization avec ces propriétés

  const locations = c.locations.map((l) => {
    const booking = locationBooking(c, l);
    // Un cabinet sans numéro propre : le numéro principal s'il est seul (comme avant la base Cabinets), sinon aucun.
    const telephone = l.phone?.e164 ?? (single ? c.contact.phoneE164 : undefined);
    const image = l.image?.src ? [l.image.src] : single && images.length > 0 ? images : undefined;
    return {
      "@type": "MedicalBusiness",
      "@id": ids.location(l.id),
      name: `${c.practitioner.name} – ${c.practitioner.title}, ${l.name}`,
      url: SITE_URL,
      telephone,
      priceRange: "€€",
      currenciesAccepted: "EUR",
      paymentAccepted,
      image,
      address: {
        "@type": "PostalAddress",
        streetAddress: l.street,
        postalCode: l.postalCode,
        addressLocality: l.locality,
        addressCountry: l.countryCode,
      },
      geo: l.geo ? { "@type": "GeoCoordinates", latitude: l.geo.latitude, longitude: l.geo.longitude } : undefined,
      hasMap: l.googleBusinessUrl ?? googleMapsSearchUrl(c.practitioner.name, l),
      openingHoursSpecification: openingHoursSpecification(l),
      sameAs: l.googleBusinessUrl ? [l.googleBusinessUrl] : undefined,
      parentOrganization: { "@id": ids.organization },
      potentialAction: { "@type": "ReserveAction", name: copy.cta.book, target: booking.url },
    } as MedicalBusiness;
  });

  const person: Person = {
    "@type": "Person",
    "@id": ids.person,
    name: c.practitioner.name,
    jobTitle: c.practitioner.title,
    // Ligne directe (mobile) du praticien ; l'organisation garde le numéro principal du NAP.
    telephone: c.contact.mobilePhone?.e164,
    description: c.about.longBio,
    image: c.images.portrait.src ?? undefined,
    worksFor: { "@id": ids.organization },
    workLocation: c.locations.map((l) => ({ "@id": ids.location(l.id) })),
    knowsAbout: [copy.meta.knowsAbout.osteopathy, ...c.motifs.map((m) => m.title), copy.meta.knowsAbout.msd, copy.meta.knowsAbout.handball],
    knowsLanguage: c.languages.length > 0 ? c.languages : undefined,
    sameAs: c.sameAs.filter((u) => !googleBusinessUrls(c).includes(u)),
  };

  const website: WebSite = {
    "@type": "WebSite",
    "@id": ids.website,
    url: SITE_URL,
    name: copy.meta.websiteName(c.practitioner.name, placeNames(c)),
    inLanguage: LOCALE_META[c.locale].htmlLang,
    publisher: { "@id": ids.organization },
  };

  return { "@context": "https://schema.org", "@graph": [website, organization, ...locations, person] };
}

/** Graphe de la page d'accueil : WebPage + FAQPage (FAQ = contenu visible uniquement). */
export function buildHomeGraph(c: SiteContent, meta: { title: string; description: string }): Graph {
  const home = localePath(c.locale, "/");
  const webpage: WebPage = {
    "@type": "WebPage",
    "@id": ids.webpage(home),
    url: `${SITE_URL}${home}`,
    name: meta.title,
    description: meta.description,
    inLanguage: LOCALE_META[c.locale].htmlLang,
    isPartOf: { "@id": ids.website },
    about: { "@id": ids.organization },
    primaryImageOfPage: c.images.hero.src ? { "@type": "ImageObject", url: c.images.hero.src } : undefined,
  };
  const graph: Array<WebPage | FAQPage> = [webpage];
  if (c.faq.length > 0) {
    graph.push({
      "@type": "FAQPage",
      "@id": ids.faq(home),
      isPartOf: { "@id": ids.webpage(home) },
      mainEntity: c.faq.map((f) => ({
        "@type": "Question",
        name: f.question,
        acceptedAnswer: { "@type": "Answer", text: f.answer },
      })),
    });
  }
  return { "@context": "https://schema.org", "@graph": graph };
}

/**
 * Graphe d'une page détaillée (phase 9) : relue par le praticien (reviewedBy → Person ; la case Notion
 * « Page_Validée » en est la condition) + fil d'Ariane identique à celui affiché. Un motif est une
 * MedicalWebPage ; un guide (kiné, ordonnance, région frontalière…) une WebPage ordinaire.
 */
function buildPageGraph(
  c: SiteContent,
  entry: Motif,
  page: MotifPage,
  meta: { path: string; title: string; description: string },
  type: "MedicalWebPage" | "WebPage",
): Graph {
  const url = `${SITE_URL}${meta.path}`;
  const breadcrumbId = `${url}#breadcrumb`;
  const webpage = {
    "@type": type,
    "@id": ids.webpage(meta.path),
    url,
    name: meta.title,
    description: meta.description,
    inLanguage: LOCALE_META[c.locale].htmlLang,
    isPartOf: { "@id": ids.website },
    publisher: { "@id": ids.organization },
    reviewedBy: { "@id": ids.person },
    lastReviewed: page.lastEdited.slice(0, 10),
    breadcrumb: { "@id": breadcrumbId },
  } as MedicalWebPage | WebPage;
  const breadcrumb: BreadcrumbList = {
    "@type": "BreadcrumbList",
    "@id": breadcrumbId,
    itemListElement: [
      { "@type": "ListItem", position: 1, name: getCopy(c.locale).motifPage.home, item: absolute(c.locale, "/") },
      { "@type": "ListItem", position: 2, name: entry.title, item: url },
    ],
  };
  return { "@context": "https://schema.org", "@graph": [webpage, breadcrumb] };
}

type PageMeta = { path: string; title: string; description: string };

export const buildMotifGraph = (c: SiteContent, motif: Motif, page: MotifPage, meta: PageMeta): Graph =>
  buildPageGraph(c, motif, page, meta, "MedicalWebPage");

export const buildGuideGraph = (c: SiteContent, guide: Motif, page: MotifPage, meta: PageMeta): Graph =>
  buildPageGraph(c, guide, page, meta, "WebPage");

/** Graphe de /articles : CollectionPage (liste des pages publiées) + fil d'Ariane identique à l'affichage. */
export function buildArticlesGraph(
  locale: Locale,
  pages: Motif[],
  meta: { title: string; description: string },
): Graph {
  const path = localePath(locale, "/articles");
  const url = `${SITE_URL}${path}`;
  const breadcrumbId = `${url}#breadcrumb`;
  const collection = {
    "@type": "CollectionPage",
    "@id": ids.webpage(path),
    url,
    name: meta.title,
    description: meta.description,
    inLanguage: LOCALE_META[locale].htmlLang,
    isPartOf: { "@id": ids.website },
    publisher: { "@id": ids.organization },
    breadcrumb: { "@id": breadcrumbId },
    mainEntity: {
      "@type": "ItemList",
      itemListElement: pages.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.title, url: absolute(locale, `/${p.slug}`) })),
    },
  } as unknown as WebPage;
  const breadcrumb: BreadcrumbList = {
    "@type": "BreadcrumbList",
    "@id": breadcrumbId,
    itemListElement: [
      { "@type": "ListItem", position: 1, name: getCopy(locale).motifPage.home, item: absolute(locale, "/") },
      { "@type": "ListItem", position: 2, name: meta.title, item: url },
    ],
  };
  return { "@context": "https://schema.org", "@graph": [collection, breadcrumb] };
}
