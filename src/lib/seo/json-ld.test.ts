import { describe, expect, it } from "vitest";
import { SITE_URL } from "@/config/site";
import { FALLBACK_CONTENT } from "@/lib/content/fallback";
import type { Motif, MotifPage, SiteContent } from "@/lib/content/types";
import { buildArticlesGraph, buildHomeGraph, buildMotifGraph, buildSiteGraph } from "./json-ld";

const META = { title: "Titre de test", description: "Description de test" };

type Node = Record<string, unknown>;
const nodesOf = (g: { "@graph"?: unknown }) => (g["@graph"] ?? []) as Node[];
const typesOf = (g: { "@graph"?: unknown }) => nodesOf(g).flatMap((n) => [n["@type"]].flat() as string[]);

function allGraphs(c: SiteContent = FALLBACK_CONTENT) {
  const motif = c.motifs[0] as Motif;
  const page: MotifPage = { lastEdited: "2026-09-01T10:00:00.000Z" } as MotifPage;
  return [
    buildSiteGraph(c),
    buildHomeGraph(c, META),
    buildMotifGraph(c, motif, page, { path: `/${motif.slug}`, ...META }),
  ];
}

describe("JSON-LD : règles non négociables (CLAUDE.md règle 7 et 10)", () => {
  it("n'émet jamais Physician, AggregateRating ni Review", () => {
    const json = JSON.stringify(allGraphs());
    const types = allGraphs().flatMap(typesOf);
    expect(types).not.toContain("Physician");
    expect(json).not.toMatch(/AggregateRating|"Review"|"Physician"/);
  });

  it("n'écrit jamais « médecin » ni « Dr » dans le JSON-LD", () => {
    const json = JSON.stringify(allGraphs());
    expect(json).not.toMatch(/médecin/i);
    expect(json).not.toMatch(/\bDr\b\.?/);
  });

  it("chaque cabinet est un MedicalBusiness, l'organisation une MedicalOrganization, le praticien une Person", () => {
    const types = typesOf(buildSiteGraph(FALLBACK_CONTENT));
    expect(types).toEqual(["WebSite", "MedicalOrganization", ...FALLBACK_CONTENT.locations.map(() => "MedicalBusiness"), "Person"]);
  });
});

describe("buildSiteGraph", () => {
  const businesses = (c: SiteContent) => nodesOf(buildSiteGraph(c)).filter((n) => n["@type"] === "MedicalBusiness");

  it("omet openingHoursSpecification, geo et sameAs d'un cabinet quand ils sont vides", () => {
    const [dudelange, gareLocation] = FALLBACK_CONTENT.locations;
    const noHours = { ...FALLBACK_CONTENT, locations: [dudelange!, { ...gareLocation!, openingHours: null, openingHoursLines: [], phone: null, googleBusinessUrl: null }] };
    const gare = businesses(noHours)[1]!; // Luxembourg-Gare sans horaires, ni téléphone, ni fiche Google
    expect(gare.openingHoursSpecification).toBeUndefined();
    expect(gare.sameAs).toBeUndefined();
    expect(gare.telephone).toBeUndefined(); // pas de numéro propre, et plusieurs cabinets : aucun numéro inventé
    const noGeo = { ...FALLBACK_CONTENT, locations: [{ ...FALLBACK_CONTENT.locations[0]!, geo: null }] };
    expect(businesses(noGeo)[0]!.geo).toBeUndefined();
    const org = nodesOf(buildSiteGraph({ ...FALLBACK_CONTENT, sameAs: [] })).find((n) => n["@type"] === "MedicalOrganization")!;
    expect(org.sameAs).toBeUndefined();
  });

  it("référence l'URL de RDV configurée dans le ReserveAction ; celle du cabinet s'il en a une", () => {
    const org = nodesOf(buildSiteGraph(FALLBACK_CONTENT)).find((n) => n["@type"] === "MedicalOrganization")!;
    expect((org.potentialAction as Node).target).toBe(FALLBACK_CONTENT.booking.url);
    expect(businesses(FALLBACK_CONTENT).map((b) => (b.potentialAction as Node).target)).toEqual([
      FALLBACK_CONTENT.booking.url,
      FALLBACK_CONTENT.booking.url,
    ]);
    const own = { url: "https://cal.eu/x/gare", provider: "cal" as const, calLink: "x/gare", calOrigin: "https://app.cal.eu" };
    const c = { ...FALLBACK_CONTENT, locations: [FALLBACK_CONTENT.locations[0]!, { ...FALLBACK_CONTENT.locations[1]!, booking: own }] };
    expect((businesses(c)[1]!.potentialAction as Node).target).toBe(own.url);
  });

  it("chaque cabinet : son adresse, ses coordonnées (Plus Code décodé), relié à l'organisation et au praticien", () => {
    const site = nodesOf(buildSiteGraph(FALLBACK_CONTENT));
    const [dudelange, gare] = businesses(FALLBACK_CONTENT);
    expect(dudelange).toMatchObject({
      "@id": `${SITE_URL}/#osteopathe-dudelange`,
      telephone: "+352519292",
      address: { streetAddress: "46 Avenue Grande-Duchesse Charlotte", postalCode: "3440", addressLocality: "Dudelange" },
      sameAs: ["https://g.page/r/CY0QxWkj7WfJEBM"],
      hasMap: "https://g.page/r/CY0QxWkj7WfJEBM",
    });
    expect(gare).toMatchObject({
      "@id": `${SITE_URL}/#osteopathe-luxembourg-gare`,
      address: { streetAddress: "5 Rue Caspar-Mathias Spoo", postalCode: "2546", addressLocality: "Luxembourg", addressCountry: "LU" },
      geo: { "@type": "GeoCoordinates", latitude: 49.605563, longitude: 6.125813 },
      parentOrganization: { "@id": `${SITE_URL}/#organization` },
    });
    expect(gare).toMatchObject({ sameAs: ["https://g.page/r/CWn2ZVSKzmjgEBM"], hasMap: "https://g.page/r/CWn2ZVSKzmjgEBM" });
    const [, gareLocation] = FALLBACK_CONTENT.locations;
    const noProfile = { ...FALLBACK_CONTENT, locations: [FALLBACK_CONTENT.locations[0]!, { ...gareLocation!, googleBusinessUrl: null }] };
    expect(String(businesses(noProfile)[1]!.hasMap)).toContain("google.com/maps/search"); // sans fiche : recherche Maps
    const org = site.find((n) => n["@type"] === "MedicalOrganization")!;
    expect(org.subOrganization).toEqual([{ "@id": dudelange!["@id"] }, { "@id": gare!["@id"] }]);
    expect(org.areaServed).toEqual([
      { "@type": "City", name: "Dudelange" },
      { "@type": "City", name: "Luxembourg" }, // la ville, pas le quartier « Luxembourg-Gare »
      { "@type": "Country", name: "Luxembourg" },
    ]);
    expect(site.find((n) => n["@type"] === "Person")!.workLocation).toEqual([{ "@id": dudelange!["@id"] }, { "@id": gare!["@id"] }]);
  });
});

describe("buildHomeGraph", () => {
  it("contient WebPage + FAQPage avec une question par entrée de FAQ", () => {
    const graph = buildHomeGraph(FALLBACK_CONTENT, META);
    const faq = nodesOf(graph).find((n) => n["@type"] === "FAQPage")!;
    expect(typesOf(graph)).toContain("WebPage");
    expect((faq.mainEntity as unknown[]).length).toBe(FALLBACK_CONTENT.faq.length);
  });

  it("n'émet pas de FAQPage si la FAQ est vide", () => {
    const graph = buildHomeGraph({ ...FALLBACK_CONTENT, faq: [] }, META);
    expect(typesOf(graph)).not.toContain("FAQPage");
  });
});

describe("buildMotifGraph", () => {
  it("produit MedicalWebPage + BreadcrumbList relus par le praticien", () => {
    const motif = FALLBACK_CONTENT.motifs[0]!;
    const graph = buildMotifGraph(FALLBACK_CONTENT, motif, { lastEdited: "2026-09-01T10:00:00.000Z" } as MotifPage, {
      path: `/${motif.slug}`,
      ...META,
    });
    const page = nodesOf(graph).find((n) => n["@type"] === "MedicalWebPage")!;
    expect(typesOf(graph)).toEqual(["MedicalWebPage", "BreadcrumbList"]);
    expect(page.lastReviewed).toBe("2026-09-01");
    expect(page.reviewedBy).toEqual({ "@id": expect.stringContaining("#person") });
  });
});

describe("JSON-LD : structure exacte (contrat des données structurées)", () => {
  const S = SITE_URL;
  const img = (src: string | null, alt: string) => ({ src, alt, width: 800, height: 600 });
  const c: SiteContent = {
    ...FALLBACK_CONTENT,
    practitioner: { name: "Jeanne Test", title: "Ostéopathe D.O." },
    contact: { ...FALLBACK_CONTENT.contact, phoneE164: "+3521", mobilePhone: { display: "+352 691 1", e164: "+3526911" } },
    locations: [
      {
        ...FALLBACK_CONTENT.locations[0]!,
        id: "cabinet-ville",
        name: "Cabinet de Ville",
        street: "1 rue A",
        postalCode: "1000",
        locality: "Ville",
        district: null,
        countryName: "Luxembourg",
        phone: null,
        geo: { latitude: 49.5, longitude: 6.1 },
        openingHours: [
          { days: ["Mo", "Tu"], opens: "08:00", closes: "19:00" },
          { days: ["Sa"], opens: "09:00", closes: "12:00" },
        ],
        googleBusinessUrl: "https://g.page/r/ABC",
      },
    ],
    about: { ...FALLBACK_CONTENT.about, shortBio: "Bio courte", longBio: "Bio longue" },
    images: { hero: img("https://exemple.test/hero.jpg", "Hero"), portrait: img("https://exemple.test/p.jpg", "Portrait"), cabinet: img(null, "Cabinet") },
    sameAs: ["https://g.page/r/ABC", "https://www.linkedin.com/in/test"],
    languages: ["fr", "en"],
    booking: { ...FALLBACK_CONTENT.booking, url: "https://cal.eu/x" },
    payment: { ...FALLBACK_CONTENT.payment, otherMethods: null },
    motifs: [
      { ...FALLBACK_CONTENT.motifs[0]!, title: "Dos", slug: "dos", description: "Lombalgies" },
      { ...FALLBACK_CONTENT.motifs[1]!, title: "Sport", slug: "sport", description: "Entorses", page: null },
    ],
    faq: [{ question: "Q1 ?", answer: "R1." }],
  };
  const org = (graph: { "@graph"?: unknown }) => nodesOf(graph).find((n) => n["@type"] === "MedicalOrganization")!;
  const business = (graph: { "@graph"?: unknown }) => nodesOf(graph).find((n) => n["@type"] === "MedicalBusiness")!;
  const person = (graph: { "@graph"?: unknown }) => nodesOf(graph).find((n) => n["@type"] === "Person")!;

  it("graphe du site : WebSite + organisation (MedicalOrganization) + cabinet (MedicalBusiness) + praticien (Person)", () => {
    expect(buildSiteGraph(c)).toEqual({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "WebSite",
          "@id": `${S}/#website`,
          url: S,
          name: "Jeanne Test – Ostéopathe à Ville",
          inLanguage: "fr-LU",
          publisher: { "@id": `${S}/#organization` },
        },
        {
          "@type": "MedicalOrganization",
          "@id": `${S}/#organization`,
          name: "Jeanne Test – Ostéopathe D.O.",
          description: "Bio courte",
          url: S,
          telephone: "+3521",
          image: ["https://exemple.test/hero.jpg", "https://exemple.test/p.jpg"],
          areaServed: [
            { "@type": "City", name: "Ville" },
            { "@type": "Country", name: "Luxembourg" },
          ],
          medicalSpecialty: "https://schema.org/Musculoskeletal",
          isAcceptingNewPatients: true,
          sameAs: ["https://g.page/r/ABC", "https://www.linkedin.com/in/test"],
          subOrganization: [{ "@id": `${S}/#cabinet-ville` }],
          potentialAction: { "@type": "ReserveAction", name: "Prendre rendez-vous en ligne", target: "https://cal.eu/x" },
          hasOfferCatalog: {
            "@type": "OfferCatalog",
            name: "Motifs de consultation",
            itemListElement: [
              { "@type": "Offer", itemOffered: { "@type": "Service", name: "Dos", description: "Lombalgies", url: `${S}/dos` } },
              { "@type": "Offer", itemOffered: { "@type": "Service", name: "Sport", description: "Entorses", url: undefined } },
            ],
          },
        },
        {
          "@type": "MedicalBusiness",
          "@id": `${S}/#cabinet-ville`,
          name: "Jeanne Test – Ostéopathe D.O., Cabinet de Ville",
          url: S,
          telephone: "+3521", // cabinet unique sans numéro propre : numéro principal
          priceRange: "€€",
          currenciesAccepted: "EUR",
          paymentAccepted: "Wero",
          image: ["https://exemple.test/hero.jpg", "https://exemple.test/p.jpg"],
          address: { "@type": "PostalAddress", streetAddress: "1 rue A", postalCode: "1000", addressLocality: "Ville", addressCountry: "LU" },
          geo: { "@type": "GeoCoordinates", latitude: 49.5, longitude: 6.1 },
          hasMap: "https://g.page/r/ABC",
          openingHoursSpecification: [
            {
              "@type": "OpeningHoursSpecification",
              dayOfWeek: ["https://schema.org/Monday", "https://schema.org/Tuesday"],
              opens: "08:00",
              closes: "19:00",
            },
            { "@type": "OpeningHoursSpecification", dayOfWeek: ["https://schema.org/Saturday"], opens: "09:00", closes: "12:00" },
          ],
          sameAs: ["https://g.page/r/ABC"],
          parentOrganization: { "@id": `${S}/#organization` },
          potentialAction: { "@type": "ReserveAction", name: "Prendre rendez-vous en ligne", target: "https://cal.eu/x" },
        },
        {
          "@type": "Person",
          "@id": `${S}/#person`,
          name: "Jeanne Test",
          jobTitle: "Ostéopathe D.O.",
          telephone: "+3526911",
          description: "Bio longue",
          image: "https://exemple.test/p.jpg",
          worksFor: { "@id": `${S}/#organization` },
          workLocation: [{ "@id": `${S}/#cabinet-ville` }],
          knowsAbout: ["Ostéopathie", "Dos", "Sport", "Troubles musculo-squelettiques", "Handball"],
          knowsLanguage: ["fr", "en"],
          sameAs: ["https://www.linkedin.com/in/test"],
        },
      ],
    });
  });

  it("carte : recherche Google Maps quand le cabinet n'a pas de fiche Google", () => {
    const noProfile = { ...c, locations: [{ ...c.locations[0]!, googleBusinessUrl: null }] };
    expect(business(buildSiteGraph(noProfile)).hasMap).toBe(
      "https://www.google.com/maps/search/?api=1&query=Jeanne%20Test%20ost%C3%A9opathe%2C%201%20rue%20A%2C%201000%20Ville%2C%20Luxembourg",
    );
  });

  it("tous les jours de la semaine sont traduits en URI schema.org", () => {
    const week = { days: ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"] as const, opens: "08:00", closes: "18:00" };
    const withWeek = { ...c, locations: [{ ...c.locations[0]!, openingHours: [{ ...week, days: [...week.days] }] }] };
    const spec = business(buildSiteGraph(withWeek)).openingHoursSpecification as Array<{ dayOfWeek: string[] }>;
    expect(spec[0]!.dayOfWeek).toEqual(
      ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map((d) => `https://schema.org/${d}`),
    );
  });

  it("autres moyens de paiement : ajoutés après Wero", () => {
    expect(business(buildSiteGraph({ ...c, payment: { ...c.payment, otherMethods: "Espèces" } })).paymentAccepted).toBe("Wero, Espèces");
  });

  it("champs facultatifs vides : propriétés absentes (jamais de valeur vide ou fausse)", () => {
    const bare: SiteContent = {
      ...c,
      images: { hero: img(null, "Hero"), portrait: img(null, "Portrait"), cabinet: img(null, "Cabinet") },
      contact: { ...c.contact, mobilePhone: null },
      locations: [{ ...c.locations[0]!, openingHours: null, googleBusinessUrl: null, geo: null }],
      sameAs: [],
      languages: [],
    };
    const site = buildSiteGraph(bare);
    expect(org(site).image).toBeUndefined();
    expect(business(site).image).toBeUndefined();
    expect(business(site).openingHoursSpecification).toBeUndefined();
    expect(business(site).sameAs).toBeUndefined();
    expect(business(site).geo).toBeUndefined();
    expect(org(site).sameAs).toBeUndefined();
    expect(person(site).image).toBeUndefined();
    expect(person(site).telephone).toBeUndefined();
    expect(person(site).knowsLanguage).toBeUndefined();
    expect(person(site).sameAs).toEqual([]);
    const home = nodesOf(buildHomeGraph(bare, { title: "T", description: "D" })).find((n) => n["@type"] === "WebPage")!;
    expect(home.primaryImageOfPage).toBeUndefined();
  });

  it("image du cabinet seule : utilisée pour le cabinet, pas pour le praticien ; photo propre du cabinet en priorité", () => {
    const cabinetOnly = { ...c, images: { hero: img(null, "Hero"), portrait: img(null, "Portrait"), cabinet: img("https://exemple.test/c.jpg", "Cabinet") } };
    expect(business(buildSiteGraph(cabinetOnly)).image).toEqual(["https://exemple.test/c.jpg"]);
    expect(person(buildSiteGraph(cabinetOnly)).image).toBeUndefined();
    const own = { ...c, locations: [{ ...c.locations[0]!, image: img("https://exemple.test/ville.jpg", "Ville") }] };
    expect(business(buildSiteGraph(own)).image).toEqual(["https://exemple.test/ville.jpg"]);
  });

  it("plusieurs cabinets : les photos générales ne sont attribuées à aucun cabinet en particulier", () => {
    const two = { ...c, locations: [c.locations[0]!, { ...c.locations[0]!, id: "autre", name: "Autre" }] };
    expect(nodesOf(buildSiteGraph(two)).filter((n) => n["@type"] === "MedicalBusiness").map((b) => b.image)).toEqual([undefined, undefined]);
  });

  it("graphe de l'accueil : WebPage + FAQPage (réponses du contenu)", () => {
    expect(buildHomeGraph(c, { title: "T", description: "D" })).toEqual({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "WebPage",
          "@id": `${S}/#webpage`,
          url: `${S}/`,
          name: "T",
          description: "D",
          inLanguage: "fr-LU",
          isPartOf: { "@id": `${S}/#website` },
          about: { "@id": `${S}/#organization` },
          primaryImageOfPage: { "@type": "ImageObject", url: "https://exemple.test/hero.jpg" },
        },
        {
          "@type": "FAQPage",
          "@id": `${S}/#faq`,
          isPartOf: { "@id": `${S}/#webpage` },
          mainEntity: [{ "@type": "Question", name: "Q1 ?", acceptedAnswer: { "@type": "Answer", text: "R1." } }],
        },
      ],
    });
  });

  it("graphe d'une page motif : MedicalWebPage relue par le praticien + fil d'Ariane identique à celui affiché", () => {
    const page = { ...FALLBACK_CONTENT.motifs[0]!.page!, lastEdited: "2026-09-01T10:00:00.000Z" } as MotifPage;
    expect(buildMotifGraph(c, c.motifs[0]!, page, { path: "/dos", title: "Dos à Ville", description: "Desc" })).toEqual({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "MedicalWebPage",
          "@id": `${S}/dos#webpage`,
          url: `${S}/dos`,
          name: "Dos à Ville",
          description: "Desc",
          inLanguage: "fr-LU",
          isPartOf: { "@id": `${S}/#website` },
          publisher: { "@id": `${S}/#organization` },
          reviewedBy: { "@id": `${S}/#person` },
          lastReviewed: "2026-09-01",
          breadcrumb: { "@id": `${S}/dos#breadcrumb` },
        },
        {
          "@type": "BreadcrumbList",
          "@id": `${S}/dos#breadcrumb`,
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Accueil", item: `${S}/` },
            { "@type": "ListItem", position: 2, name: "Dos", item: `${S}/dos` },
          ],
        },
      ],
    });
  });
});

describe("JSON-LD dans une autre langue", () => {
  const EN: SiteContent = { ...FALLBACK_CONTENT, locale: "en" };

  it("mêmes entités (@id) qu'en français, libellés et langue de la page, URL des pages préfixées", () => {
    const [site, home] = [buildSiteGraph(EN), buildHomeGraph(EN, META)];
    const website = nodesOf(site).find((n) => n["@type"] === "WebSite")!;
    expect(website["@id"]).toBe(`${SITE_URL}/#website`);
    expect(website.inLanguage).toBe("en");
    expect(website.name).toBe(`${EN.practitioner.name} – Osteopath in Dudelange and Luxembourg-Gare`);
    const org = nodesOf(site).find((n) => n["@type"] === "MedicalOrganization")!;
    expect(org["@id"]).toBe(`${SITE_URL}/#organization`);
    expect((org.potentialAction as Node).name).toBe("Book an appointment online");
    const offers = ((org.hasOfferCatalog as Node).itemListElement as Node[]).map((o) => (o.itemOffered as Node).url).filter(Boolean);
    expect(offers.every((url) => String(url).startsWith(`${SITE_URL}/en/`))).toBe(true);
    const webpage = nodesOf(home).find((n) => n["@type"] === "WebPage")!;
    expect(webpage).toMatchObject({ "@id": `${SITE_URL}/en#webpage`, url: `${SITE_URL}/en`, inLanguage: "en" });
    expect(nodesOf(home).find((n) => n["@type"] === "FAQPage")!["@id"]).toBe(`${SITE_URL}/en#faq`);
  });

  it("fil d'Ariane d'une page motif : accueil de la langue", () => {
    const motif = EN.motifs[0]!;
    const graph = buildMotifGraph(EN, motif, { lastEdited: "2026-09-01T10:00:00.000Z" } as MotifPage, { path: `/en/${motif.slug}`, ...META });
    const crumbs = (nodesOf(graph).find((n) => n["@type"] === "BreadcrumbList")!.itemListElement as Node[]);
    expect(crumbs[0]).toMatchObject({ name: "Home", item: `${SITE_URL}/en` });
    expect(crumbs[1]).toMatchObject({ item: `${SITE_URL}/en/${motif.slug}` });
  });
});

describe("buildArticlesGraph (/articles)", () => {
  it("en français : l'accueil du fil d'Ariane est la racine du site, barre finale comprise", () => {
    const graph = buildArticlesGraph("fr", [], { title: "Articles", description: "Pages." });
    const crumbs = (nodesOf(graph).find((n) => n["@type"] === "BreadcrumbList")!.itemListElement as Node[]);
    expect(crumbs[0]).toMatchObject({ position: 1, item: `${SITE_URL}/` });
    expect(crumbs[1]).toMatchObject({ item: `${SITE_URL}/articles` });
  });

  it("CollectionPage qui liste les pages publiées, et fil d'Ariane Accueil › Articles, dans la langue de la page", () => {
    const pages = FALLBACK_CONTENT.motifs.slice(0, 2);
    const graph = buildArticlesGraph("en", pages, { title: "Articles", description: "Pages." });
    const url = `${SITE_URL}/en/articles`;
    expect(graph).toEqual({
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "CollectionPage",
          "@id": `${SITE_URL}/en/articles#webpage`,
          url,
          name: "Articles",
          description: "Pages.",
          inLanguage: "en",
          isPartOf: { "@id": `${SITE_URL}/#website` },
          publisher: { "@id": `${SITE_URL}/#organization` },
          breadcrumb: { "@id": `${url}#breadcrumb` },
          mainEntity: {
            "@type": "ItemList",
            itemListElement: pages.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.title, url: `${SITE_URL}/en/${p.slug}` })),
          },
        },
        {
          "@type": "BreadcrumbList",
          "@id": `${url}#breadcrumb`,
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/en` },
            { "@type": "ListItem", position: 2, name: "Articles", item: url },
          ],
        },
      ],
    });
  });
});
