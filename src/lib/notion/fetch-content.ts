import { COPY_FR } from "@/content/ui-copy";
import { collectPaginatedAPI, isFullBlock, isFullDatabase, isFullPage } from "@notionhq/client";
import type { PageObjectResponse } from "@notionhq/client";
import { MOTIF_PAGES, NOTION_DATABASES, PAGE_TYPE_PROPERTY, RESERVED_SLUGS, type NotionDatabaseKey } from "@/config/site";
import { isAllowedImageUrl } from "@/config/images";
import { countWords } from "@/lib/content/blocks";
import { FALLBACK_CONTENT } from "@/lib/content/fallback";
import { formatOpeningHours } from "@/lib/content/format";
import { buildPaymentPage, type PaymentRow } from "@/lib/content/payment-page";
import {
  cleanOptional,
  formatReviewAuthor,
  isClosedDayLine,
  isE164,
  isPlaceholder,
  normalizeSlug,
  parseBookingUrl,
  parseGeo,
  parseInteger,
  parseList,
  parseOpeningHours,
  parsePageKind,
  parsePhone,
  parsePostalLine,
  parseRating,
  parseWeroRecipient,
  splitOpeningLines,
  toE164,
} from "@/lib/content/parse";
import {
  ACCESS_ROW_IDS,
  DEFAULT_HERO_POINTS,
  HERO_POINT_IDS,
  INFO_ROW_IDS,
  resolveRowOrder,
  resolveRowSelection,
} from "@/lib/content/rows";
import type { ImageSlot, Motif, MotifPage, PracticeLocation, SiteContent, SiteImage } from "@/lib/content/types";
import { fillVariables } from "@/lib/content/variables";
import { DEFAULT_EXPERTISE_ICONS, resolveIconName } from "@/lib/icons";
import { normalizeNotionBlocks } from "./blocks";
import type { NotionClient } from "./client";
import { getCheckbox, getDateStart, getNumber, getText, getUrl } from "./properties";

type Rows = PageObjectResponse[];

/** Base Notion -> data source (API 2025-09-03) -> toutes les lignes (pages). */
export async function queryDatabase(notion: NotionClient, databaseId: string): Promise<Rows> {
  const db = await notion.databases.retrieve({ database_id: databaseId });
  if (!isFullDatabase(db) || db.data_sources.length === 0) {
    throw new Error(`Base Notion ${databaseId} inaccessible (intégration non connectée ?)`);
  }
  const results = await collectPaginatedAPI(notion.dataSources.query, {
    data_source_id: db.data_sources[0].id,
    page_size: 100,
  });
  return results.filter(isFullPage).filter((row) => !row.in_trash);
}

/** Tri : propriété "Ordre" (number) si présente, sinon date de création croissante. */
function sortRows(rows: Rows): Rows {
  return [...rows].sort((a, b) => {
    const oa = getNumber(a.properties, "Ordre");
    const ob = getNumber(b.properties, "Ordre");
    if (oa !== null && ob !== null && oa !== ob) return oa - ob;
    if (oa !== null && ob === null) return -1;
    if (oa === null && ob !== null) return 1;
    return a.created_time.localeCompare(b.created_time);
  });
}

/** Ligne masquée si une case "Publié" existe et est décochée. */
const isPublished = (row: PageObjectResponse) => getCheckbox(row.properties, "Publié") !== false;

/** Bases clé/valeur (Variable -> Valeur). */
function toKeyValue(rows: Rows, valueProp = "Valeur") {
  const map = new Map<string, PageObjectResponse>();
  for (const row of rows) {
    const key = getText(row.properties, "Variable");
    if (key) map.set(key, row);
  }
  return {
    text: (key: string) => {
      const row = map.get(key);
      return row ? getText(row.properties, valueProp) : "";
    },
    url: (key: string) => {
      const row = map.get(key);
      return row ? getUrl(row.properties, valueProp) : null;
    },
    row: (key: string) => map.get(key),
    keys: () => [...map.keys()],
  };
}

const IMAGE_SIZES: Record<ImageSlot, { width: number; height: number; key: string }> = {
  hero: { width: 960, height: 1200, key: "Url_Photo_Hero" },
  portrait: { width: 800, height: 1000, key: "Url_Photo_Portrait" },
  cabinet: { width: 1200, height: 800, key: "Url_Photo_Cabinet" },
};

/**
 * Page détaillée d'un motif (phase 9) : corps de sa page Notion, lu seulement si la case
 * « Page_Validée » est cochée (relecture de Patrice), publié seulement s'il atteint le seuil de mots.
 */
async function loadMotifPage(
  notion: NotionClient,
  row: PageObjectResponse,
  motif: { title: string; slug: string },
  warnings: string[],
): Promise<MotifPage | null> {
  if (getCheckbox(row.properties, MOTIF_PAGES.validatedProperty) !== true) return null;
  const label = `Page « ${motif.title} »`;
  if (RESERVED_SLUGS.has(motif.slug)) {
    warnings.push(`${label} : slug « ${motif.slug} » déjà utilisé par le site, page non publiée`);
    return null;
  }
  const raw = await collectPaginatedAPI(notion.blocks.children.list, { block_id: row.id, page_size: 100 });
  const { blocks, warnings: blockWarnings } = normalizeNotionBlocks(raw.filter(isFullBlock));
  for (const w of blockWarnings) warnings.push(`${label} : ${w}`);
  const wordCount = countWords(blocks);
  if (wordCount < MOTIF_PAGES.minWords) {
    warnings.push(`${label} validée mais trop courte (${wordCount} mots, minimum ${MOTIF_PAGES.minWords}) : non publiée`);
    return null;
  }
  return { blocks, wordCount, lastEdited: row.last_edited_time };
}

/** Lecture d'une ligne de cabinet : mêmes noms de colonnes dans la base `Cabinets` et, avant elle, dans Informations_generales. */
type Fields = { text: (key: string) => string; url: (key: string) => string | null };

/**
 * Un cabinet (ligne de la base `Cabinets`, ou anciennes clés d'Informations_generales). null si son adresse manque ou
 * est illisible : un lieu sans adresse n'est jamais publié. Les champs facultatifs vides sont masqués.
 */
function parseLocation(
  f: Fields,
  meta: { id: string; name: string | null; label: string; perLocationBooking: boolean },
  warnings: string[],
): PracticeLocation | null {
  const { label } = meta;
  const street = cleanOptional(f.text("Adresse_Rue"));
  const postal = parsePostalLine(f.text("Code_Postal_Ville"));
  if (!street || !postal) {
    warnings.push(`${label} : Adresse_Rue vide ou Code_Postal_Ville illisible (attendu : « 3440 Dudelange, Luxembourg ») — cabinet non publié`);
    return null;
  }
  const geoRaw = f.text("GPS_Coordonnees");
  const geo = parseGeo(geoRaw);
  if (!geo)
    warnings.push(
      isPlaceholder(geoRaw)
        ? `${label} : GPS_Coordonnees non renseigné (pas de coordonnées dans le JSON-LD)`
        : `${label} : GPS_Coordonnees illisible : « ${geoRaw} » (attendu : « 49.481194, 6.084361 » ou Plus Code « 8FX8J44G+68 »)`,
    );
  // Téléphone du cabinet : Telephone_Display affiché, lien tel: depuis Telephone_RAW s'il est renseigné.
  const phoneDisplay = cleanOptional(f.text("Telephone_Display"));
  let phone: PracticeLocation["phone"] = null;
  if (phoneDisplay) {
    const e164 = toE164(cleanOptional(f.text("Telephone_RAW")) ?? phoneDisplay);
    if (isE164(e164)) phone = { display: phoneDisplay, e164 };
    else warnings.push(`${label} : téléphone illisible « ${phoneDisplay} » (attendu : « +352 51 92 92 ») — masqué`);
  }
  const openingRaw = f.text("Horaires");
  const openingHours = parseOpeningHours(openingRaw);
  if (!isPlaceholder(openingRaw) && !openingHours)
    warnings.push(`${label} : horaires non structurés (affichés tels quels, absents du JSON-LD) : « ${openingRaw} »`);
  let booking: PracticeLocation["booking"] = null;
  if (meta.perLocationBooking) {
    const raw = f.url("Url_Booking");
    booking = raw ? parseBookingUrl(raw) : null;
    if (raw && !booking) warnings.push(`${label} : Url_Booking invalide (lien de RDV général utilisé)`);
  }
  const photoUrl = meta.perLocationBooking ? f.url("Url_Photo") : null;
  let image: SiteImage | null = null;
  if (photoUrl && isAllowedImageUrl(photoUrl)) {
    const alt = cleanOptional(f.text("Alt_Photo"));
    if (!alt) warnings.push(`${label} : Alt_Photo vide (alt de secours utilisé)`);
    image = { src: photoUrl, alt: alt ?? FALLBACK_CONTENT.images.cabinet.alt, width: IMAGE_SIZES.cabinet.width, height: IMAGE_SIZES.cabinet.height };
  } else if (photoUrl) warnings.push(`${label} : hôte d'image non autorisé (${photoUrl}) — voir src/config/images.ts`);
  const district = cleanOptional(f.text("Quartier"));
  return {
    id: meta.id,
    name: meta.name ?? COPY_FR.locationName(district ? `${postal.locality}-${district}` : postal.locality),
    hint: cleanOptional(f.text("Conseil_Choix")),
    street,
    postalCode: postal.postalCode,
    locality: postal.locality,
    district,
    countryName: postal.countryName,
    countryCode: "LU",
    phone,
    geo,
    openingHours,
    // Mise en forme normalisée si le texte est lisible ; tel quel s'il ne l'est pas, ou s'il cite un jour fermé
    // (formatOpeningHours ne connaît que les plages ouvertes : « Dimanche : fermé » disparaîtrait de l'affichage).
    openingHoursLines:
      openingHours && !splitOpeningLines(openingRaw).some(isClosedDayLine) ? formatOpeningHours(openingHours) : splitOpeningLines(openingRaw),
    access: {
      train: cleanOptional(f.text("Acces_Train")),
      bus: cleanOptional(f.text("Acces_Bus")),
      parking: cleanOptional(f.text("Acces_Parking")),
      accessibility: cleanOptional(f.text("Acces_PMR")),
    },
    booking,
    googleBusinessUrl: f.url("Url_Google_My_Business"),
    image,
  };
}

/** Clés d'Informations_generales remplacées par la base Cabinets (signalées tant qu'elles restent renseignées). */
const LEGACY_LOCATION_KEYS = [
  "Adresse_Rue", "Code_Postal_Ville", "GPS_Coordonnees", "Horaires", "Acces_Train", "Acces_Bus", "Acces_Parking", "Acces_PMR",
  "Url_Google_My_Business",
];

/**
 * Cabinets publiés (base `Cabinets`, colonne Ordre). Base vide : un seul cabinet, lu dans les anciennes clés
 * d'Informations_generales (transition) ; aucune adresse lisible nulle part : instantané de secours + avertissement.
 */
function readLocations(rows: Rows, general: Fields, warnings: string[]): PracticeLocation[] {
  const locations: PracticeLocation[] = [];
  for (const row of sortRows(rows.filter(isPublished))) {
    const name = cleanOptional(getText(row.properties, "Nom"));
    const id = normalizeSlug(getText(row.properties, "slug URL") || name || "");
    if (!id) {
      warnings.push("Cabinets : ligne sans Nom ni slug URL ignorée");
      continue;
    }
    if (locations.some((l) => l.id === id)) {
      warnings.push(`Cabinets : « ${name ?? id} » a le même slug qu'un autre cabinet (« ${id} ») — ignoré`);
      continue;
    }
    const fields: Fields = { text: (key) => getText(row.properties, key), url: (key) => getUrl(row.properties, key) };
    const location = parseLocation(fields, { id, name, label: `Cabinet « ${name ?? id} »`, perLocationBooking: true }, warnings);
    if (location) locations.push(location);
  }
  if (locations.length > 0) {
    const legacy = LEGACY_LOCATION_KEYS.filter((key) => !isPlaceholder(general.text(key)));
    if (legacy.length > 0)
      warnings.push(`Informations_generales : ${legacy.join(", ")} ignorés (remplacés par la base Cabinets) — lignes à supprimer`);
    return locations;
  }
  warnings.push("Base Cabinets vide : cabinet unique lu dans Informations_generales (Adresse_Rue, Code_Postal_Ville…)");
  const F = FALLBACK_CONTENT.locations[0]!;
  const legacy = parseLocation(general, { id: F.id, name: null, label: "Informations_generales", perLocationBooking: false }, warnings);
  if (!legacy) {
    warnings.push("Aucune adresse de cabinet lisible dans Notion (valeur de secours utilisée)");
    return [F];
  }
  // Ancienne forme : la fiche Google était une clé d'Informations_generales.
  return [{ ...legacy, googleBusinessUrl: general.url("Url_Google_My_Business") }];
}

export type ContentResult = { content: SiteContent; warnings: string[] };

export async function fetchSiteContent(notion: NotionClient): Promise<ContentResult> {
  const warnings: string[] = [];
  const entries = await Promise.all(
    (Object.keys(NOTION_DATABASES) as NotionDatabaseKey[]).map(
      async (key) => [key, await queryDatabase(notion, NOTION_DATABASES[key])] as const,
    ),
  );
  const db = Object.fromEntries(entries) as Record<NotionDatabaseKey, Rows>;
  const F = FALLBACK_CONTENT;

  /** Champ obligatoire : valeur Notion, sinon snapshot + avertissement. */
  const required = (value: string, fallback: string, label: string) => {
    if (!isPlaceholder(value)) return value.trim();
    warnings.push(`Champ obligatoire vide dans Notion : ${label} (valeur de secours utilisée)`);
    return fallback;
  };

  // --- Informations_generales
  const g = toKeyValue(db.general);
  // Url_Booking : générique et configurable (§ voir docs/DECISIONS.md) — n'importe quel prestataire
  // de RDV fonctionne ; seuls les hôtes Cal.com connus activent l'intégration embarquée (popup + agenda inline).
  const booking = parseBookingUrl(g.url("Url_Booking") ?? "");
  if (!booking) warnings.push("Url_Booking manquante ou invalide (valeur de secours utilisée)");
  const price = cleanOptional(g.text("Tarif_Consultation"));
  if (!price) warnings.push("Tarif_Consultation non renseigné : la ligne « Tarif » sera masquée");
  const ratingValue = parseRating(g.text("Note_Google"));
  const phoneDisplay = required(g.text("Telephone_Display"), F.contact.phoneDisplay, "Telephone_Display");
  // Lien tel: de chaque bouton « Appeler » et téléphone du JSON-LD : Telephone_RAW, sinon le numéro affiché.
  const phoneSource = cleanOptional(g.text("Telephone_RAW")) ?? phoneDisplay;
  const phoneE164 = toE164(phoneSource);
  if (!isE164(phoneE164))
    warnings.push(`Numéro d'appel illisible : « ${phoneSource} » (Telephone_RAW, sinon Telephone_Display ; attendu : « +352 51 92 92 ») — numéro de secours utilisé`);
  // Numéro secondaire optionnel (mobile du praticien) : une seule clé, le lien tel: en est dérivé.
  const mobileRaw = g.text("Telephone_Mobile");
  const mobilePhone = parsePhone(mobileRaw);
  if (!isPlaceholder(mobileRaw) && !mobilePhone) warnings.push(`Telephone_Mobile illisible : « ${mobileRaw} » (attendu : « +352 6XX XXX XXX ») — numéro masqué`);
  const durationLabel = required(g.text("Duree_Consultation"), F.consultation.durationLabel, "Duree_Consultation");
  // Règlement (page /paiement) : les coordonnées Wero ne sont publiées que si elles sont lisibles.
  const weroRaw = g.text("Wero_Numero_Ou_Email");
  const weroRecipient = parseWeroRecipient(weroRaw);
  if (!weroRecipient)
    warnings.push(
      isPlaceholder(weroRaw)
        ? "Wero_Numero_Ou_Email non renseigné : /paiement explique Wero sans afficher de numéro"
        : `Wero_Numero_Ou_Email illisible : « ${weroRaw} » (numéro de mobile ou e-mail attendu) — non publié`,
    );

  // --- Page_Paiement (textes de /paiement) : base vide => instantané de secours ; sinon Notion fait foi
  // (une section sans ligne est masquée, une ligne « Texte » facultative vide masque son élément).
  const paymentRows: PaymentRow[] = sortRows(db.payment.filter(isPublished)).map((row) => ({
    name: getText(row.properties, "Name"),
    type: getText(row.properties, "Type"),
    text: getText(row.properties, "Texte"),
  }));
  if (paymentRows.length === 0) warnings.push("Page_Paiement vide : texte de secours utilisé pour /paiement");
  const paymentPage =
    paymentRows.length > 0
      ? buildPaymentPage(paymentRows, FALLBACK_CONTENT.payment.page, (message) => warnings.push(message))
      : FALLBACK_CONTENT.payment.page;

  // --- Section A_Propos (+ expertises optionnelles Expertise_1_Titre / Expertise_1_Texte / Expertise_1_Icone …)
  const a = toKeyValue(db.about);
  const expertises = [1, 2, 3, 4].flatMap((i) => {
    const title = a.text(`Expertise_${i}_Titre`);
    const text = a.text(`Expertise_${i}_Texte`);
    if (isPlaceholder(title) || isPlaceholder(text)) return [];
    const icon = resolveIconName(
      cleanOptional(a.text(`Expertise_${i}_Icone`)) ?? "",
      (bad) => warnings.push(`Icône Lucide inconnue « ${bad} » pour Expertise_${i}_Icone (icône par défaut)`),
      DEFAULT_EXPERTISE_ICONS[(i - 1) % DEFAULT_EXPERTISE_ICONS.length],
    );
    return [{ title, text, icon }];
  });

  // --- Medias_Images : colonne URL uniquement (jamais le fichier Notion : URL S3 temporaire ~1 h)
  const m = toKeyValue(db.images);
  const images = Object.fromEntries(
    (Object.keys(IMAGE_SIZES) as ImageSlot[]).map((slot) => {
      const { key, width, height } = IMAGE_SIZES[slot];
      const row = m.row(key);
      const url = row ? getUrl(row.properties, "URL") : null;
      const alt = row ? getText(row.properties, "Alt_description") : "";
      let src: string | null = null;
      if (url && isAllowedImageUrl(url)) src = url;
      else if (url) warnings.push(`${key} : hôte d'image non autorisé (${url}) — voir src/config/images.ts`);
      else if (row?.properties["Image"]?.type === "files" && row.properties["Image"].files.length > 0)
        warnings.push(`${key} : fichier téléversé dans Notion ignoré (URL temporaire). Coller une URL publique dans la colonne URL.`);
      if (!alt) warnings.push(`${key} : Alt_description vide (alt de secours utilisé)`);
      const image: SiteImage = { src, alt: alt || F.images[slot].alt, width, height };
      return [slot, image];
    }),
  ) as Record<ImageSlot, SiteImage>;

  // --- Motifs_Consultation (+ page détaillée si validée, phase 9)
  if (db.motifs.length > 0 && getCheckbox(db.motifs[0].properties, MOTIF_PAGES.validatedProperty) === null) {
    warnings.push(`Motifs_Consultation : colonne « ${MOTIF_PAGES.validatedProperty} » absente, aucune page motif publiée`);
  }
  // Une même base pour les motifs (carte sur l'accueil) et les pages d'information : seule la colonne
  // « Type » les distingue. Le titre est lu dans « Titre », ou « Motif » (nom historique de la colonne).
  const motifs: Motif[] = [];
  const guides: Motif[] = [];
  const takenSlugs = new Set<string>();
  const pageRows = await Promise.all(
    sortRows(db.motifs.filter(isPublished)).map(async (row) => {
      const title = getText(row.properties, "Titre") || getText(row.properties, "Motif");
      const slug = normalizeSlug(getText(row.properties, "slug URL") || title);
      if (!title || !slug) return null;
      const type = parsePageKind(getText(row.properties, PAGE_TYPE_PROPERTY));
      if (!type.known) warnings.push(`« ${title} » : type « ${getText(row.properties, PAGE_TYPE_PROPERTY)} » inconnu, traité comme un motif`);
      return {
        kind: type.kind,
        entry: {
          title,
          slug,
          description: getText(row.properties, "Description_Courte"),
          icon: resolveIconName(getText(row.properties, "Icone_Lucide"), (bad) =>
            warnings.push(`Icône Lucide inconnue « ${bad} » pour « ${title} » (icône par défaut)`),
          ),
          notionPageId: row.id,
          page: await loadMotifPage(notion, row, { title, slug }, warnings),
        } satisfies Motif,
      };
    }),
  );
  for (const item of pageRows) {
    if (!item) continue;
    // Deux lignes pour la même adresse : la première publiée l'emporte, l'autre perd sa page (jamais deux pages au même slug).
    if (item.entry.page && takenSlugs.has(item.entry.slug)) {
      warnings.push(`Page « ${item.entry.title} » : slug « ${item.entry.slug} » déjà pris par une autre page, non publiée`);
      item.entry.page = null;
    }
    if (item.entry.page) takenSlugs.add(item.entry.slug);
    (item.kind === "motif" ? motifs : guides).push(item.entry);
  }

  // --- Avis_Patients (du plus récent au plus ancien)
  const reviews = db.reviews
    .filter(isPublished)
    .map((row) => ({
      author: formatReviewAuthor(getText(row.properties, "Nom_Patient")),
      rating: parseRating(getText(row.properties, "Note")),
      text: getText(row.properties, "Avis_Texte"),
      date: getDateStart(row.properties, "Date"),
    }))
    .filter((r) => r.text.length > 0)
    .sort((x, y) => (y.date ?? "").localeCompare(x.date ?? ""));

  // --- FAQ_SEO (« {tarif} », « {duree} » : valeurs d'Informations_generales ; question masquée si l'une manque)
  const textValues = { tarif: price, duree: durationLabel };
  const faq = sortRows(db.faq.filter(isPublished))
    .map((row) => ({ question: getText(row.properties, "Name"), answer: getText(row.properties, "Reponse") }))
    .filter((f) => f.question && f.answer)
    .flatMap((f) => {
      const warn = (message: string) => warnings.push(`FAQ « ${f.question} » : ${message} — question masquée`);
      const question = fillVariables(f.question, textValues, warn);
      const answer = fillVariables(f.answer, textValues, warn);
      return question !== null && answer !== null ? [{ question, answer }] : [];
    });

  const locations = readLocations(db.locations, g, warnings);
  const gbps = [...new Set(locations.map((l) => l.googleBusinessUrl).filter((u): u is string => Boolean(u)))];
  const profiles = g
    .keys()
    .filter((k) => k.startsWith("Url_Profil_"))
    .map((k) => g.url(k))
    .filter((u): u is string => Boolean(u));
  const languages = (cleanOptional(g.text("Langues_Parlees")) ?? "")
    .split(/[,;]/)
    .map((l) => l.trim())
    .filter(Boolean);
  const content: SiteContent = {
    locale: "fr",
    practitioner: {
      name: required(g.text("Nom_Praticien"), F.practitioner.name, "Nom_Praticien"),
      title: required(g.text("Metier_Titre"), F.practitioner.title, "Metier_Titre"),
    },
    seo: {
      h1: required(g.text("Titre_SEO_H1"), F.seo.h1, "Titre_SEO_H1"),
      heroSubtitle: required(g.text("Sous_Titre_Hero"), F.seo.heroSubtitle, "Sous_Titre_Hero"),
      metaTitle: cleanOptional(g.text("Meta_Title")),
      metaDescription: cleanOptional(g.text("Meta_Description")),
    },
    contact: {
      phoneDisplay,
      phoneE164: isE164(phoneE164) ? phoneE164 : F.contact.phoneE164,
      mobilePhone,
      email: cleanOptional(g.text("Email_Contact")),
    },
    locations,
    booking: booking ?? F.booking,
    consultation: {
      durationLabel,
      durationMinutes: parseInteger(durationLabel),
      price,
      reimbursement: required(g.text("Info_Remboursement"), F.consultation.reimbursement, "Info_Remboursement"),
    },
    payment: {
      info: required(g.text("Info_Paiement"), F.payment.info, "Info_Paiement"),
      wero: {
        recipient: weroRecipient,
        recipientName: cleanOptional(g.text("Wero_Nom_Beneficiaire")),
      },
      otherMethods: cleanOptional(g.text("Autres_Moyens_Paiement")),
      page: paymentPage,
    },
    rating: ratingValue === null ? null : { value: ratingValue, count: parseInteger(g.text("Nombre_Avis_Google")) },
    rowOrder: {
      infos: resolveRowOrder(g.text("Infos_Ordre"), INFO_ROW_IDS, (bad) =>
        warnings.push(`Infos_Ordre : identifiant inconnu « ${bad} » (attendus : ${INFO_ROW_IDS.join(", ")})`),
      ),
      access: resolveRowOrder(g.text("Acces_Ordre"), ACCESS_ROW_IDS, (bad) =>
        warnings.push(`Acces_Ordre : identifiant inconnu « ${bad} » (attendus : ${ACCESS_ROW_IDS.join(", ")})`),
      ),
      hero: resolveRowSelection(g.text("Hero_Points"), HERO_POINT_IDS, DEFAULT_HERO_POINTS, (bad) =>
        warnings.push(`Hero_Points : identifiant inconnu « ${bad} » (attendus : ${HERO_POINT_IDS.join(", ")})`),
      ),
    },
    languages,
    about: {
      education: cleanOptional(a.text("Formation")),
      continuingEducation: parseList(a.text("Formations_Continues")),
      title: required(a.text("Titre"), F.about.title, "A_Propos.Titre"),
      shortBio: required(a.text("Bio_Courte"), F.about.shortBio, "A_Propos.Bio_Courte"),
      longBio: required(a.text("Bio_Detaillee"), F.about.longBio, "A_Propos.Bio_Detaillee"),
      expertises: expertises.length > 0 ? expertises : F.about.expertises,
    },
    // Cartes de secours sans page détaillée : jamais de texte de santé non relu dans Notion en production.
    motifs: motifs.length > 0 ? motifs : F.motifs.map((m) => ({ ...m, page: null })),
    guides,
    reviews,
    faq,
    images,
    sameAs: [...gbps, ...profiles].filter((u): u is string => Boolean(u)),
    legal: {
      authorizationNumber: cleanOptional(g.text("Numero_Autorisation_Exercer")),
      vatStatus: cleanOptional(g.text("Statut_TVA")),
    },
  };
  return { content, warnings };
}
