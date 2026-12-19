import { describe, expect, it } from "vitest";
import { FALLBACK_CONTENT as F } from "@/lib/content/fallback";
import { formatOpeningHours } from "@/lib/content/format";
import { fakeNotion, kv, prop, row } from "@/test/notion-fixtures";
import { fetchSiteContent } from "./fetch-content";

/** Informations_generales telles que Patrice les remplit (valeurs réalistes, toutes renseignées). */
const GENERAL_VALUES: Record<string, string> = {
  Nom_Praticien: "Jeanne Test",
  Metier_Titre: "Ostéopathe D.O.",
  Titre_SEO_H1: "Ostéopathe à Dudelange",
  Sous_Titre_Hero: "Soulager la douleur.",
  Meta_Title: "Titre SEO",
  Meta_Description: "Description SEO",
  Adresse_Rue: "46 Avenue Grande-Duchesse Charlotte",
  Code_Postal_Ville: "L-3440 Dudelange",
  Telephone_Display: "+352 51 92 92",
  Telephone_Mobile: "+352 691 044 147",
  Email_Contact: "cabinet@exemple.lu",
  Duree_Consultation: "45 minutes",
  Tarif_Consultation: "90 €",
  Info_Remboursement: "Mutuelles.",
  Info_Paiement: "Après la séance.",
  Note_Google: "4,8 / 5",
  Nombre_Avis_Google: "23 avis",
  Horaires: "Mo-Fr 08:30-19:00; Sa 08:30-12:30",
  GPS_Coordonnees: "49.481194, 6.084361",
  Url_Google_My_Business: "https://g.page/r/ABC",
  Url_Profil_LinkedIn: "https://www.linkedin.com/in/jeanne",
  Url_Profil_Vide: "[À COMPLÉTER]",
  Langues_Parlees: "Français, Anglais ; Italien",
  Acces_Train: "Gare à 280 m",
  Acces_Bus: "[À VALIDER]",
  Acces_Parking: "Parking à 150 m",
  Acces_PMR: "Ascenseur",
  Wero_Numero_Ou_Email: "+352 691 044 147",
  Numero_Autorisation_Exercer: "M-123",
  Statut_TVA: "Non assujetti",
};

/**
 * Lignes de la base. Url_Booking est saisie comme un lien (texte « Réserver » + URL), comme dans Notion ;
 * `overrides` remplace une valeur (texte brut) ou retire la ligne (null).
 */
function general(overrides: Record<string, string | null> = {}) {
  const booking = "Url_Booking" in overrides ? [] : [kv("Url_Booking", "Réserver", "https://cal.eu/cabinet/consultation")];
  const values = Object.entries({ ...GENERAL_VALUES, ...overrides }).filter((entry): entry is [string, string] => entry[1] !== null);
  const blank = kv("", ""); // ligne vide, fréquente dans une base Notion : ignorée
  return [...booking, blank, ...values.map(([key, value]) => kv(key, value))];
}

/** Avertissements liés aux autres bases (vides dans ces tests). */
const OTHER_DATABASES = /A_Propos|Page_Paiement|Url_Photo_|^Base Cabinets vide/;

describe("fetchSiteContent : Informations_generales", () => {
  it("toutes les valeurs renseignées : lues, normalisées, sans avertissement sur ces champs", async () => {
    const { content, warnings } = await fetchSiteContent(fakeNotion({ general: general() }));
    expect(content.locale).toBe("fr");
    expect(content.practitioner).toEqual({ name: "Jeanne Test", title: "Ostéopathe D.O." });
    expect(content.seo).toEqual({ h1: "Ostéopathe à Dudelange", heroSubtitle: "Soulager la douleur.", metaTitle: "Titre SEO", metaDescription: "Description SEO" });
    expect(content.contact).toEqual({
      phoneDisplay: "+352 51 92 92",
      phoneE164: "+352519292",
      mobilePhone: { display: "+352 691 044 147", e164: "+352691044147" },
      email: "cabinet@exemple.lu",
    });
    // Base Cabinets vide : cabinet unique lu dans les anciennes clés d'Informations_generales (transition).
    expect(content.locations).toHaveLength(1);
    expect(content.locations[0]).toMatchObject({
      id: F.locations[0]!.id,
      name: "Cabinet de Dudelange",
      street: "46 Avenue Grande-Duchesse Charlotte",
      postalCode: "3440",
      locality: "Dudelange",
      district: null,
      countryName: "Luxembourg",
      countryCode: "LU",
      phone: { display: "+352 51 92 92", e164: "+352519292" },
      geo: { latitude: 49.481194, longitude: 6.084361 },
      booking: null,
      image: null,
    });
    expect(content.booking).toEqual({
      url: "https://cal.eu/cabinet/consultation",
      provider: "cal",
      calLink: "cabinet/consultation",
      calOrigin: "https://app.cal.eu",
    });
    expect(content.consultation).toEqual({ durationLabel: "45 minutes", durationMinutes: 45, price: "90 €", reimbursement: "Mutuelles." });
    expect(content.rating).toEqual({ value: 4.8, count: 23 });
    const location = content.locations[0]!;
    expect(location.openingHours).toEqual([
      { days: ["Mo", "Tu", "We", "Th", "Fr"], opens: "08:30", closes: "19:00" },
      { days: ["Sa"], opens: "08:30", closes: "12:30" },
    ]);
    expect(location.openingHoursLines).toEqual(formatOpeningHours(location.openingHours!));
    expect(content.languages).toEqual(["Français", "Anglais", "Italien"]);
    expect(location.googleBusinessUrl).toBe("https://g.page/r/ABC");
    expect(content.sameAs).toEqual(["https://g.page/r/ABC", "https://www.linkedin.com/in/jeanne"]);
    expect(location.access).toEqual({ train: "Gare à 280 m", bus: null, parking: "Parking à 150 m", accessibility: "Ascenseur" });
    expect(content.legal).toEqual({ authorizationNumber: "M-123", vatStatus: "Non assujetti" });
    expect(content.payment.info).toBe("Après la séance.");
    expect(content.payment.wero.recipient).toEqual({ value: "+352 691 044 147", kind: "phone" });
    expect(warnings.filter((w) => !OTHER_DATABASES.test(w))).toEqual([]);
  });

  it("Telephone_RAW, s'il existe, donne le lien tel: (le texte affiché reste Telephone_Display)", async () => {
    const { content } = await fetchSiteContent(fakeNotion({ general: general({ Telephone_RAW: "+352 519 293" }) }));
    expect(content.contact.phoneDisplay).toBe("+352 51 92 92");
    expect(content.contact.phoneE164).toBe("+352519293");
  });

  it("lien tel: : Telephone_RAW au format « 00 » converti ; placeholder ignoré (numéro affiché utilisé)", async () => {
    const zero = await fetchSiteContent(fakeNotion({ general: general({ Telephone_RAW: "00352 519 293" }) }));
    expect(zero.content.contact.phoneE164).toBe("+352519293");
    const placeholder = await fetchSiteContent(
      fakeNotion({ general: general({ Telephone_Display: "+352 51 92 94", Telephone_RAW: "[À COMPLÉTER]" }) }),
    );
    expect(placeholder.content.contact.phoneE164).toBe("+352519294");
    for (const { warnings } of [zero, placeholder]) expect(warnings.filter((w) => !OTHER_DATABASES.test(w))).toEqual([]);
  });

  it("numéro d'appel illisible (sans indicatif, ou texte) : numéro de secours pour les liens tel: et avertissement", async () => {
    const noCode = await fetchSiteContent(fakeNotion({ general: general({ Telephone_RAW: "51 92 93" }) }));
    expect(noCode.content.contact.phoneE164).toBe(F.contact.phoneE164);
    expect(noCode.warnings).toContain(
      "Numéro d'appel illisible : « 51 92 93 » (Telephone_RAW, sinon Telephone_Display ; attendu : « +352 51 92 92 ») — numéro de secours utilisé",
    );
    const text = await fetchSiteContent(fakeNotion({ general: general({ Telephone_Display: "Sur rendez-vous" }) }));
    expect(text.content.contact.phoneDisplay).toBe("Sur rendez-vous");
    expect(text.content.contact.phoneE164).toBe(F.contact.phoneE164);
    expect(text.warnings.filter((w) => w.startsWith("Numéro d'appel illisible"))).toEqual([
      "Numéro d'appel illisible : « Sur rendez-vous » (Telephone_RAW, sinon Telephone_Display ; attendu : « +352 51 92 92 ») — numéro de secours utilisé",
    ]);
  });

  it("valeurs lues telles que saisies : rognées, ville et pays de Notion, ligne de bus renseignée", async () => {
    const { content, warnings } = await fetchSiteContent(
      fakeNotion({
        general: general({
          Nom_Praticien: "  Jeanne Test  ",
          Code_Postal_Ville: "4001 Esch-sur-Alzette, Grand-Duché de Luxembourg",
          Acces_Bus: "Ligne 5, arrêt Gare",
        }),
      }),
    );
    expect(content.practitioner.name).toBe("Jeanne Test");
    expect(content.locations[0]).toMatchObject({ postalCode: "4001", locality: "Esch-sur-Alzette", countryName: "Grand-Duché de Luxembourg" });
    expect(content.locations[0]!.access.bus).toBe("Ligne 5, arrêt Gare");
    expect(warnings.filter((w) => !OTHER_DATABASES.test(w))).toEqual([]);
  });

  it("GPS à compléter : pas de coordonnées (jamais celles d'un autre cabinet), sans le signaler comme illisible", async () => {
    const { content, warnings } = await fetchSiteContent(fakeNotion({ general: general({ GPS_Coordonnees: "[À COMPLÉTER]" }) }));
    expect(content.locations[0]!.geo).toBeNull();
    expect(warnings.filter((w) => w.includes("GPS_Coordonnees"))).toEqual([
      "Informations_generales : GPS_Coordonnees non renseigné (pas de coordonnées dans le JSON-LD)",
    ]);
  });

  it("note sans nombre d'avis : nombre inconnu (null), la note reste affichée", async () => {
    const { content } = await fetchSiteContent(fakeNotion({ general: general({ Nombre_Avis_Google: null }) }));
    expect(content.rating).toEqual({ value: 4.8, count: null });
  });

  it("base vide : valeurs de secours partout, et un avertissement par champ obligatoire", async () => {
    const { content, warnings } = await fetchSiteContent(fakeNotion({}));
    expect(content.practitioner).toEqual(F.practitioner);
    // Aucune adresse lisible nulle part : cabinet de l'instantané de secours (jamais de site sans adresse).
    expect(content.locations).toEqual([F.locations[0]]);
    expect(content.booking).toEqual(F.booking);
    expect(content.consultation.price).toBeNull();
    expect(content.rating).toBeNull();
    expect(content.languages).toEqual([]);
    expect(content.sameAs).toEqual([F.locations[0]!.googleBusinessUrl]); // fiche Google du cabinet de secours
    expect(content.contact.mobilePhone).toBeNull();
    expect(content.contact.email).toBeNull();
    for (const field of ["Nom_Praticien", "Metier_Titre", "Titre_SEO_H1", "Sous_Titre_Hero", "Telephone_Display", "Duree_Consultation", "Info_Remboursement", "Info_Paiement"]) {
      expect(warnings).toContain(`Champ obligatoire vide dans Notion : ${field} (valeur de secours utilisée)`);
    }
    expect(warnings).toEqual(
      expect.arrayContaining([
        "Base Cabinets vide : cabinet unique lu dans Informations_generales (Adresse_Rue, Code_Postal_Ville…)",
        "Informations_generales : Adresse_Rue vide ou Code_Postal_Ville illisible (attendu : « 3440 Dudelange, Luxembourg ») — cabinet non publié",
        "Aucune adresse de cabinet lisible dans Notion (valeur de secours utilisée)",
        "Url_Booking manquante ou invalide (valeur de secours utilisée)",
        "Tarif_Consultation non renseigné : la ligne « Tarif » sera masquée",
        "Wero_Numero_Ou_Email non renseigné : /paiement explique Wero sans afficher de numéro",
      ]),
    );
    // Champ vide ≠ champ illisible : pas d'avertissement « illisible » pour ce qui n'est pas saisi.
    expect(warnings.filter((w) => w.includes("illisible") && !w.includes("Code_Postal_Ville"))).toEqual([]);
    expect(warnings.filter((w) => w.includes("Horaires") || w.includes("GPS"))).toEqual([]);
  });

  it("horaires avec un jour fermé (texte Notion réel) : JSON-LD structuré, affichage tel que saisi, sans avertissement", async () => {
    const real =
      "Lundi : 08:30–19:00 ; Mardi : 07:00–16:45 ; Mercredi : 08:30–19:00 ; Jeudi : 08:30–19:00 ; Vendredi : 08:30–17:45 ; Samedi : 08:30–12:30 ; Dimanche : fermé";
    const { content, warnings } = await fetchSiteContent(fakeNotion({ general: general({ Horaires: real }) }));
    const [location] = content.locations;
    expect(location!.openingHours?.map((r) => `${r.days.join(",")} ${r.opens}-${r.closes}`)).toEqual([
      "Mo 08:30-19:00", "Tu 07:00-16:45", "We 08:30-19:00", "Th 08:30-19:00", "Fr 08:30-17:45", "Sa 08:30-12:30",
    ]);
    expect(location!.openingHoursLines).toEqual(real.split(" ; "));
    expect(warnings.filter((w) => w.includes("horaires") || w.includes("Horaires"))).toEqual([]);
  });

  it("valeurs illisibles : non publiées, avertissement précis (visible dans notion:check)", async () => {
    const rows = general({
      Horaires: "Sur rendez-vous uniquement",
      Telephone_Mobile: "691 044 147",
      GPS_Coordonnees: "au centre-ville",
      Wero_Numero_Ou_Email: "patrice",
      Url_Booking: "http://cal.eu/x",
    });
    const { content, warnings } = await fetchSiteContent(fakeNotion({ general: rows }));
    expect(content.locations[0]!.openingHours).toBeNull();
    expect(content.locations[0]!.openingHoursLines).toEqual(["Sur rendez-vous uniquement"]);
    expect(content.contact.mobilePhone).toBeNull();
    expect(content.locations[0]!.geo).toBeNull();
    expect(content.payment.wero.recipient).toBeNull();
    expect(content.booking).toEqual(F.booking);
    expect(warnings).toEqual(
      expect.arrayContaining([
        "Informations_generales : horaires non structurés (affichés tels quels, absents du JSON-LD) : « Sur rendez-vous uniquement »",
        "Telephone_Mobile illisible : « 691 044 147 » (attendu : « +352 6XX XXX XXX ») — numéro masqué",
        "Informations_generales : GPS_Coordonnees illisible : « au centre-ville » (attendu : « 49.481194, 6.084361 » ou Plus Code « 8FX8J44G+68 »)",
        "Wero_Numero_Ou_Email illisible : « patrice » (numéro de mobile ou e-mail attendu) — non publié",
        "Url_Booking manquante ou invalide (valeur de secours utilisée)",
      ]),
    );
  });

  it("URL de réservation d'un autre prestataire : lien simple (aucune intégration Cal.com)", async () => {
    const { content } = await fetchSiteContent(fakeNotion({ general: general({ Url_Booking: "https://www.doctena.lu/rdv" }) }));
    expect(content.booking).toEqual({ url: "https://www.doctena.lu/rdv", provider: "generic", calLink: null, calOrigin: null });
  });
});

/** Ligne de la base Cabinets, telle que Patrice la remplit (texte, liens dans les colonnes URL). */
function cabinet(values: Record<string, string | number | boolean | null>) {
  const urls = new Set(["Url_Booking", "Url_Google_My_Business", "Url_Photo"]);
  const props: Record<string, unknown> = { Publié: prop.checkbox(values.Publié !== false) };
  for (const [key, value] of Object.entries(values)) {
    if (key === "Publié") continue;
    if (key === "Nom") props[key] = prop.title(String(value));
    else if (key === "Ordre") props[key] = prop.number(value as number);
    else if (urls.has(key)) props[key] = prop.url(value as string | null);
    else props[key] = prop.text(String(value ?? ""));
  }
  return row(props);
}

const DUDELANGE = {
  Nom: "Cabinet de Dudelange",
  "slug URL": "osteopathe-dudelange",
  Adresse_Rue: "46 Avenue Grande-Duchesse Charlotte",
  Code_Postal_Ville: "3440 Dudelange, Luxembourg",
  GPS_Coordonnees: "49.481194, 6.084361",
  Telephone_Display: "+352 51 92 92",
  Horaires: "Mo-Fr 08:30-19:00",
  Acces_Train: "Gare à 280 m",
  Conseil_Choix: "  Pratique en voiture.  ",
  Url_Google_My_Business: "https://g.page/r/ABC",
  Ordre: 1,
};
const GARE = {
  Nom: "Cabinet de Luxembourg-Gare",
  "slug URL": "osteopathe-luxembourg-gare",
  Adresse_Rue: "5 Rue Caspar-Mathias Spoo",
  Code_Postal_Ville: "2546 Luxembourg, Luxembourg",
  Quartier: "Gare",
  GPS_Coordonnees: "8FX8J44G+68",
  Ordre: 2,
};

describe("fetchSiteContent : base Cabinets", () => {
  it("un cabinet par ligne publiée, dans l'ordre Notion ; Plus Code décodé ; champs vides masqués", async () => {
    const { content, warnings } = await fetchSiteContent(
      fakeNotion({ general: general(), locations: [cabinet(GARE), cabinet({ ...DUDELANGE, Publié: true })] }),
    );
    expect(content.locations.map((l) => l.id)).toEqual(["osteopathe-dudelange", "osteopathe-luxembourg-gare"]);
    expect(content.locations[1]).toEqual({
      id: "osteopathe-luxembourg-gare",
      name: "Cabinet de Luxembourg-Gare",
      hint: null,
      street: "5 Rue Caspar-Mathias Spoo",
      postalCode: "2546",
      locality: "Luxembourg",
      district: "Gare",
      countryName: "Luxembourg",
      countryCode: "LU",
      phone: null,
      geo: { latitude: 49.605563, longitude: 6.125813 },
      openingHours: null,
      openingHoursLines: [],
      access: { train: null, bus: null, parking: null, accessibility: null },
      booking: null,
      googleBusinessUrl: null,
      image: null,
    });
    expect(content.locations[0]!.hint).toBe("Pratique en voiture."); // conseil de choix (Conseil_Choix), nettoyé
    expect(content.sameAs).toEqual(["https://g.page/r/ABC", "https://www.linkedin.com/in/jeanne"]);
    // Anciennes clés encore remplies dans Informations_generales : à supprimer, ignorées.
    expect(warnings).toContain(
      "Informations_generales : Adresse_Rue, Code_Postal_Ville, GPS_Coordonnees, Horaires, Acces_Train, Acces_Parking, Acces_PMR, Url_Google_My_Business ignorés (remplacés par la base Cabinets) — lignes à supprimer",
    );
    expect(warnings).not.toContain("Base Cabinets vide : cabinet unique lu dans Informations_generales (Adresse_Rue, Code_Postal_Ville…)");
  });

  it("ligne non publiée, sans adresse, sans nom ni slug, ou slug en double : ignorée avec un avertissement", async () => {
    const { content, warnings } = await fetchSiteContent(
      fakeNotion({
        locations: [
          cabinet(DUDELANGE),
          cabinet({ ...GARE, Publié: false }),
          cabinet({ ...GARE, Nom: "Sans adresse", "slug URL": "sans-adresse", Adresse_Rue: "" }),
          cabinet({ ...DUDELANGE, Nom: "Doublon", Ordre: 3 }),
          cabinet({ Adresse_Rue: "1 rue A", Code_Postal_Ville: "1000 Ville" }),
        ],
      }),
    );
    expect(content.locations.map((l) => l.name)).toEqual(["Cabinet de Dudelange"]);
    expect(warnings).toEqual(
      expect.arrayContaining([
        "Cabinet « Sans adresse » : Adresse_Rue vide ou Code_Postal_Ville illisible (attendu : « 3440 Dudelange, Luxembourg ») — cabinet non publié",
        "Cabinets : « Doublon » a le même slug qu'un autre cabinet (« osteopathe-dudelange ») — ignoré",
        "Cabinets : ligne sans Nom ni slug URL ignorée",
      ]),
    );
  });

  it("lien de RDV, téléphone et photo propres au cabinet ; valeurs invalides signalées et masquées", async () => {
    const own = await fetchSiteContent(
      fakeNotion({
        locations: [
          cabinet({
            ...GARE,
            Telephone_Display: "+352 22 33 44",
            Telephone_RAW: "0035222334455",
            Url_Booking: "https://cal.eu/cabinet/gare",
            Url_Photo: "https://images.unsplash.com/gare.jpg",
            Alt_Photo: "Salle de soin, Gare",
          }),
        ],
      }),
    );
    const [gare] = own.content.locations;
    expect(gare!.phone).toEqual({ display: "+352 22 33 44", e164: "+35222334455" });
    expect(gare!.booking).toEqual({ url: "https://cal.eu/cabinet/gare", provider: "cal", calLink: "cabinet/gare", calOrigin: "https://app.cal.eu" });
    expect(gare!.image).toEqual({ src: "https://images.unsplash.com/gare.jpg", alt: "Salle de soin, Gare", width: 1200, height: 800 });

    const bad = await fetchSiteContent(
      fakeNotion({
        locations: [
          cabinet({ ...GARE, Telephone_Display: "bientôt", Url_Booking: "http://cal.eu/x", Url_Photo: "https://evil.test/p.jpg", GPS_Coordonnees: "près de la gare" }),
          cabinet({ ...DUDELANGE, Url_Photo: "https://images.unsplash.com/d.jpg" }),
        ],
      }),
    );
    const [dudelange, gareBad] = bad.content.locations; // tri par Ordre
    expect([gareBad!.phone, gareBad!.booking, gareBad!.geo, gareBad!.image]).toEqual([null, null, null, null]);
    expect(dudelange!.image?.alt).toBe(F.images.cabinet.alt);
    expect(bad.warnings).toEqual(
      expect.arrayContaining([
        "Cabinet « Cabinet de Luxembourg-Gare » : téléphone illisible « bientôt » (attendu : « +352 51 92 92 ») — masqué",
        "Cabinet « Cabinet de Luxembourg-Gare » : Url_Booking invalide (lien de RDV général utilisé)",
        "Cabinet « Cabinet de Luxembourg-Gare » : hôte d'image non autorisé (https://evil.test/p.jpg) — voir src/config/images.ts",
        "Cabinet « Cabinet de Luxembourg-Gare » : GPS_Coordonnees illisible : « près de la gare » (attendu : « 49.481194, 6.084361 » ou Plus Code « 8FX8J44G+68 »)",
        "Cabinet « Cabinet de Dudelange » : Alt_Photo vide (alt de secours utilisé)",
      ]),
    );
  });

  it("valeurs valides (lien de RDV, photo avec alt) : aucun avertissement sur le cabinet", async () => {
    const { warnings } = await fetchSiteContent(
      fakeNotion({
        locations: [cabinet({ ...GARE, Url_Booking: "https://cal.eu/cabinet/gare", Url_Photo: "https://images.unsplash.com/gare.jpg", Alt_Photo: "Salle de soin" })],
      }),
    );
    expect(warnings.filter((w) => w.startsWith("Cabinet « "))).toEqual([]);
  });

  it("anciennes clés : chacune signalée si renseignée (bus compris) ; aucune renseignée : pas d'avertissement", async () => {
    const legacy = ["Adresse_Rue", "Code_Postal_Ville", "GPS_Coordonnees", "Horaires", "Acces_Train", "Acces_Bus", "Acces_Parking", "Acces_PMR", "Url_Google_My_Business"];
    const filled = await fetchSiteContent(fakeNotion({ general: general({ Acces_Bus: "Bus 1" }), locations: [cabinet(GARE)] }));
    expect(filled.warnings).toContain(`Informations_generales : ${legacy.join(", ")} ignorés (remplacés par la base Cabinets) — lignes à supprimer`);
    const none = await fetchSiteContent(
      fakeNotion({ general: general(Object.fromEntries(legacy.map((key) => [key, null]))), locations: [cabinet(GARE)] }),
    );
    expect(none.warnings.filter((w) => w.startsWith("Informations_generales : "))).toEqual([]);
  });

  it("sans Nom : nom déduit du lieu (ville et quartier)", async () => {
    const { content } = await fetchSiteContent(fakeNotion({ locations: [cabinet({ ...GARE, Nom: "" })] }));
    expect(content.locations[0]).toMatchObject({ id: "osteopathe-luxembourg-gare", name: "Cabinet de Luxembourg-Gare" });
  });
});

/** Ligne de Medias_Images : colonne URL (publique) + Alt_description + éventuel fichier Notion (ignoré). */
const imageRow = (key: string, url: string | null, alt: string, files = 0) =>
  row({ Variable: prop.title(key), URL: prop.url(url), Alt_description: prop.text(alt), Image: prop.files(files) });

describe("fetchSiteContent : Medias_Images (règle 3)", () => {
  it("URL publique sur un hôte autorisé + alt Notion : image utilisée, aux dimensions de son emplacement", async () => {
    const { content } = await fetchSiteContent(
      fakeNotion({ images: [imageRow("Url_Photo_Hero", "https://abc.public.blob.vercel-storage.com/hero.jpg", "Le cabinet")] }),
    );
    expect(content.images.hero).toEqual({ src: "https://abc.public.blob.vercel-storage.com/hero.jpg", alt: "Le cabinet", width: 960, height: 1200 });
  });

  it("hôte non autorisé : placeholder + avertissement", async () => {
    const { content, warnings } = await fetchSiteContent(fakeNotion({ images: [imageRow("Url_Photo_Portrait", "https://evil.test/p.jpg", "Portrait")] }));
    expect(content.images.portrait.src).toBeNull();
    expect(content.images.portrait).toMatchObject({ alt: "Portrait", width: 800, height: 1000 });
    expect(warnings).toContain("Url_Photo_Portrait : hôte d'image non autorisé (https://evil.test/p.jpg) — voir src/config/images.ts");
  });

  it("fichier téléversé dans Notion sans URL : ignoré (URL temporaire), avertissement explicite", async () => {
    const { content, warnings } = await fetchSiteContent(fakeNotion({ images: [imageRow("Url_Photo_Cabinet", null, "Cabinet", 1)] }));
    expect(content.images.cabinet).toEqual({ src: null, alt: "Cabinet", width: 1200, height: 800 });
    expect(warnings).toContain(
      "Url_Photo_Cabinet : fichier téléversé dans Notion ignoré (URL temporaire). Coller une URL publique dans la colonne URL.",
    );
  });

  it("alt vide ou ligne absente : alt de secours (jamais d'image sans alt) + avertissement", async () => {
    const { content, warnings } = await fetchSiteContent(
      fakeNotion({ images: [imageRow("Url_Photo_Hero", "https://images.unsplash.com/x.jpg", "")] }),
    );
    expect(content.images.hero.alt).toBe(F.images.hero.alt);
    expect(content.images.portrait).toEqual({ ...F.images.portrait, src: null });
    expect(warnings).toEqual(
      expect.arrayContaining([
        "Url_Photo_Hero : Alt_description vide (alt de secours utilisé)",
        "Url_Photo_Portrait : Alt_description vide (alt de secours utilisé)",
      ]),
    );
    expect(warnings.filter((w) => w.includes("fichier téléversé") || w.includes("non autorisé"))).toEqual([]);
  });
});

/** Ligne d'Avis_Patients. */
const reviewRow = (name: string, text: string, note: string, date: string | null, published?: boolean) =>
  row({
    Nom_Patient: prop.title(name),
    Avis_Texte: prop.text(text),
    Note: prop.text(note),
    Date: prop.date(date),
    ...(published === undefined ? {} : { Publié: prop.checkbox(published) }),
  });

describe("fetchSiteContent : Section A_Propos", () => {
  it("formation, formations continues, titre et biographies lus depuis Notion", async () => {
    const about = [
      kv("Formation", "D.O., London School of Osteopathy, 2010"),
      kv("Formations_Continues", "Ostéopathie pédiatrique ; Sport"),
      kv("Titre", "Mon parcours"),
      kv("Bio_Courte", "Ostéopathe à Dudelange."),
      kv("Bio_Detaillee", "Ancien sportif de haut niveau."),
    ];
    const { content, warnings } = await fetchSiteContent(fakeNotion({ about }));
    expect(content.about).toMatchObject({
      education: "D.O., London School of Osteopathy, 2010",
      continuingEducation: ["Ostéopathie pédiatrique", "Sport"],
      title: "Mon parcours",
      shortBio: "Ostéopathe à Dudelange.",
      longBio: "Ancien sportif de haut niveau.",
    });
    expect(warnings.filter((w) => w.includes("A_Propos"))).toEqual([]);
  });
});

describe("fetchSiteContent : Avis_Patients", () => {
  it("du plus récent au plus ancien, nom réduit (minimisation), avis masqués ou vides ignorés", async () => {
    const { content } = await fetchSiteContent(
      fakeNotion({
        reviews: [
          reviewRow("Paul Sans-Date", "Correct.", "4", null),
          reviewRow("Yves Schweicher", "Très bien.", "5", "2026-03-01"),
          reviewRow("Michelle", "Parfait.", "4,5", "2026-06-15", true),
          reviewRow("Caché Patient", "Masqué.", "5", "2026-07-01", false),
          reviewRow("Sans Texte", "", "5", "2026-08-01"),
          reviewRow("Anne Sans-Date", "Bien.", "", null),
        ],
      }),
    );
    expect(content.reviews).toEqual([
      { author: "Michelle", rating: 4.5, text: "Parfait.", date: "2026-06-15" },
      { author: "Yves S.", rating: 5, text: "Très bien.", date: "2026-03-01" },
      { author: "Paul S.", rating: 4, text: "Correct.", date: null }, // sans date : après les avis datés, ordre de Notion
      { author: "Anne S.", rating: null, text: "Bien.", date: null },
    ]);
  });
});

/** Ligne de FAQ_SEO. */
const faqRow = (question: string, answer: string, order: number | null, options: { published?: boolean; created?: string } = {}) =>
  row(
    {
      Name: prop.title(question),
      Reponse: prop.text(answer),
      Ordre: prop.number(order),
      ...(options.published === undefined ? {} : { Publié: prop.checkbox(options.published) }),
    },
    { created: options.created },
  );

describe("fetchSiteContent : FAQ_SEO", () => {
  it("triée par Ordre, puis sans ordre par date de création ; questions masquées ou sans réponse ignorées", async () => {
    const { content } = await fetchSiteContent(
      fakeNotion({
        faq: [
          faqRow("Sans ordre, récente ?", "R.", null, { created: "2026-05-01T00:00:00.000Z" }),
          faqRow("Deuxième ?", "R2.", 2),
          faqRow("Sans ordre, ancienne ?", "R.", null, { created: "2026-01-01T00:00:00.000Z" }),
          faqRow("Première ?", "R1.", 1),
          faqRow("Masquée ?", "R.", 0, { published: false }),
          faqRow("Sans réponse ?", "", 3),
        ],
      }),
    );
    expect(content.faq.map((f) => f.question)).toEqual(["Première ?", "Deuxième ?", "Sans ordre, ancienne ?", "Sans ordre, récente ?"]);
    expect(content.faq[0]).toEqual({ question: "Première ?", answer: "R1." });
  });

  it("variable inconnue dans la question seulement : question masquée", async () => {
    const { content } = await fetchSiteContent(fakeNotion({ general: general(), faq: [faqRow("Combien {prix} ?", "Voir le tarif.", 1)] }));
    expect(content.faq).toEqual([]);
  });

  it("« {tarif} » et « {duree} » remplacés par Tarif_Consultation et Duree_Consultation", async () => {
    const { content, warnings } = await fetchSiteContent(
      fakeNotion({
        general: general({ Tarif_Consultation: "95 €", Duree_Consultation: "50 minutes" }),
        faq: [faqRow("Combien coûte {Tarif} ?", "La séance de {duree} coûte {tarif}.", 1)],
      }),
    );
    expect(content.faq).toEqual([{ question: "Combien coûte 95 € ?", answer: "La séance de 50 minutes coûte 95 €." }]);
    expect(warnings.filter((w) => w.startsWith("FAQ"))).toEqual([]);
  });

  it("variable sans valeur ou inconnue : question masquée et signalée, les autres restent", async () => {
    const { content, warnings } = await fetchSiteContent(
      fakeNotion({
        general: general({ Tarif_Consultation: "[Mettre le tarif]" }),
        faq: [
          faqRow("Combien coûte une séance ?", "{tarif}, réglée après la séance.", 1),
          faqRow("Durée ?", "{durée_séance}.", 2),
          faqRow("Gardée ?", "Séance de {duree}.", 3),
        ],
      }),
    );
    expect(content.faq).toEqual([{ question: "Gardée ?", answer: "Séance de 45 minutes." }]);
    expect(warnings).toContain("FAQ « Combien coûte une séance ? » : « {tarif} » sans valeur (Tarif_Consultation non renseigné) — question masquée");
    expect(warnings).toContain("FAQ « Durée ? » : variable inconnue « {durée_séance} » (disponibles : {tarif}, {duree}) — question masquée");
  });
});

/** Ligne de Motifs_Consultation (sans colonne Page_Validée : pas de page détaillée). */
const motifRow = (title: string, slug: string, order: number | null, icon = "Activity", published?: boolean) =>
  row({
    Motif: prop.title(title),
    "slug URL": prop.text(slug),
    Description_Courte: prop.text(`${title}.`),
    Icone_Lucide: prop.text(icon),
    Ordre: prop.number(order),
    ...(published === undefined ? {} : { Publié: prop.checkbox(published) }),
  });

describe("fetchSiteContent : Motifs_Consultation (cartes)", () => {
  it("ordre, slug déduit du titre si absent, motifs sans titre ou masqués ignorés, icône inconnue signalée", async () => {
    const { content, warnings } = await fetchSiteContent(
      fakeNotion({
        motifs: [
          motifRow("Sans ordre", "sans-ordre", null),
          motifRow("Dos & Nuque", "", 2),
          motifRow("", "vide", 0),
          motifRow("Masqué", "masque", 1, "Activity", false),
          motifRow("Sport", "sport", 1, "IconeInexistante"),
        ],
      }),
    );
    expect(content.motifs.map((m) => [m.title, m.slug])).toEqual([
      ["Sport", "sport"],
      ["Dos & Nuque", "dos-nuque"],
      ["Sans ordre", "sans-ordre"],
    ]);
    expect(content.motifs[0]).toMatchObject({ description: "Sport.", icon: "Sparkles", page: null }); // icône inconnue => défaut
    expect(content.motifs[1]).toMatchObject({ icon: "Activity" });
    expect(warnings).toContain("Icône Lucide inconnue « IconeInexistante » pour « Sport » (icône par défaut)");
  });
});

describe("fetchSiteContent : tri des lignes", () => {
  it("Ordre égal : départage par date de création ; sans Ordre : date de création, quel que soit l'ordre reçu de l'API", async () => {
    const at = (day: string) => ({ created: `2026-01-${day}T00:00:00.000Z` });
    const rows = [
      faqRow("A ?", "R.", 1, at("01")),
      faqRow("B ?", "R.", 1, at("02")),
      faqRow("C ?", "R.", null, at("03")),
      faqRow("D ?", "R.", null, at("04")),
      faqRow("E ?", "R.", null, at("05")),
    ];
    // Deux ordres d'arrivée : le résultat ne doit dépendre que d'Ordre et de la date de création.
    for (const received of [rows, [...rows].reverse()]) {
      const { content } = await fetchSiteContent(fakeNotion({ faq: received }));
      expect(content.faq.map((f) => f.question)).toEqual(["A ?", "B ?", "C ?", "D ?", "E ?"]);
    }
  });
});

describe("fetchSiteContent : lecture des bases Notion", () => {
  it("objet partiel renvoyé par l'API (sans propriétés) : ignoré, sans erreur", async () => {
    const partial = { object: "page", id: "partielle" };
    const { content } = await fetchSiteContent(fakeNotion({ faq: [partial, faqRow("Gardée ?", "R.", 1)] }));
    expect(content.faq.map((f) => f.question)).toEqual(["Gardée ?"]);
  });

  it("toutes les pages de résultats sont lues (pagination de l'API)", async () => {
    const faq = Array.from({ length: 5 }, (_, i) => faqRow(`Q${i} ?`, `R${i}.`, i));
    const { content } = await fetchSiteContent(fakeNotion({ faq }, { pageSize: 2 }));
    expect(content.faq.map((f) => f.question)).toEqual(["Q0 ?", "Q1 ?", "Q2 ?", "Q3 ?", "Q4 ?"]);
  });

  it("lignes dans la corbeille Notion ignorées", async () => {
    const trashed = row({ Name: prop.title("Supprimée ?"), Reponse: prop.text("R."), Ordre: prop.number(0) }, { trashed: true });
    const { content } = await fetchSiteContent(fakeNotion({ faq: [trashed, faqRow("Gardée ?", "R.", 1)] }));
    expect(content.faq.map((f) => f.question)).toEqual(["Gardée ?"]);
  });

  it("base non partagée avec l'intégration : erreur explicite (jamais de contenu partiel silencieux)", async () => {
    await expect(fetchSiteContent(fakeNotion({}, { inaccessible: ["faq"] }))).rejects.toThrow(
      /Base Notion [0-9a-f]+ inaccessible \(intégration non connectée \?\)/,
    );
  });
});

describe("fetchSiteContent : avertissements remontés par les réglages d'affichage", () => {
  it("Page_Paiement : les avertissements de construction de la page sont remontés", async () => {
    const payment = [
      row({ Name: prop.title("Titre_Page"), Type: prop.text("Texte"), Texte: prop.text("Payer") }),
      row({ Name: prop.title("Cle_Inconnue"), Type: prop.text("Texte"), Texte: prop.text("x") }),
    ];
    const { content, warnings } = await fetchSiteContent(fakeNotion({ payment }));
    expect(content.payment.page.title).toBe("Payer");
    expect(warnings).toContain("Page_Paiement : clé « Cle_Inconnue » inconnue, ligne ignorée");
  });

  it("Page_Paiement : une ligne décochée dans « Publié » est ignorée", async () => {
    const payment = [
      row({ Name: prop.title("Titre_Page"), Type: prop.text("Texte"), Texte: prop.text("Payer"), Ordre: prop.number(1) }),
      row({ Name: prop.title("Titre_Page"), Type: prop.text("Texte"), Texte: prop.text("Brouillon"), Ordre: prop.number(2), Publié: prop.checkbox(false) }),
    ];
    const { content } = await fetchSiteContent(fakeNotion({ payment }));
    expect(content.payment.page.title).toBe("Payer");
  });

});
