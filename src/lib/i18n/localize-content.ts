import { LOCALE_META, localePath, type Locale } from "@/config/i18n";
import { getCopy } from "@/content/ui-copy";
import { placeName } from "@/lib/content/locations";
import type { Booking, ContentBlock, Motif, MotifPage, PaymentSection, RichText, SiteContent } from "@/lib/content/types";
import { markupToRichText, richTextToMarkup } from "./rich-text";
import type { SlugMap } from "./slugs";

/**
 * Textes à traduire, rangés par lot : « general », « faq », « about », « payment », « cards » (titres et
 * descriptions des motifs et des pages d'information), puis un lot par page détaillée (« page:<slug> »).
 * Chaque lot est traduit et mis en cache séparément : modifier un texte dans Notion ne fait retraduire que son lot.
 * Clé = chemin du champ (stable d'une lecture Notion à l'autre).
 */
export type TranslationGroups = Record<string, Record<string, string>>;

/** Lot d'un champ hors pages détaillées, d'après le début de sa clé ; le reste va dans « general ». */
const GROUPS: Record<string, string> = {
  faq: "faq", about: "about", payment: "payment", paymentPage: "payment", motif: "cards", guide: "cards", reviews: "reviews",
};
const groupOf = (key: string) => GROUPS[key.split(".")[0]!] ?? "general";

/** (lot, clé, texte français) → texte affiché. */
type Visit = (group: string, key: string, text: string) => string;

/**
 * Seuls les champs listés ici sont traduits. Ne le sont jamais : noms propres (praticien, auteurs d'avis), adresse
 * postale et ville (recherchées telles quelles : « Dudelange »), téléphones, URL, slugs, icônes, données juridiques
 * (pages juridiques traduites avec le code). Les avis patients sont traduits et marqués `translated` (mention affichée).
 */
function mapContent(c: SiteContent, visit: Visit): SiteContent {
  const s = (key: string, text: string) => (text.trim() ? visit(groupOf(key), key, text) : text);
  // `== null` : un instantané plus ancien (lu dans git par `i18n:todo`) peut ne pas avoir un champ ajouté depuis.
  const opt = (key: string, text: string | null) => (text == null ? null : s(key, text));
  const section = (key: string, sec: PaymentSection | null): PaymentSection | null =>
    sec && {
      title: s(`${key}.title`, sec.title),
      cards: sec.cards.map((card, i) => ({ title: s(`${key}.${i}.title`, card.title), text: s(`${key}.${i}.text`, card.text) })),
    };
  // Clés par slug, pas par position : réordonner les lignes dans Notion ne fait rien retraduire.
  const entry = (kind: "motif" | "guide", m: Motif): Motif => ({
    ...m,
    title: s(`${kind}.${m.slug}.title`, m.title),
    description: s(`${kind}.${m.slug}.description`, m.description),
    page: m.page && mapPage(m.page, (key, text) => (text.trim() ? visit(`page:${m.slug}`, key, text) : text)),
  });
  const p = c.payment.page;

  return {
    ...c,
    practitioner: { ...c.practitioner, title: s("practitioner.title", c.practitioner.title) },
    seo: {
      h1: s("seo.h1", c.seo.h1),
      heroSubtitle: s("seo.heroSubtitle", c.seo.heroSubtitle),
      metaTitle: opt("seo.metaTitle", c.seo.metaTitle),
      metaDescription: opt("seo.metaDescription", c.seo.metaDescription),
    },
    // Clés par identifiant de cabinet, pas par position (comme les motifs). Adresse, ville et quartier jamais traduits.
    // Nom du cabinet : jamais envoyé à l'API, voir `applyTranslations`.
    locations: c.locations.map((l) => {
      const k = `locations.${l.id}`;
      return {
        ...l,
        countryName: s(`${k}.countryName`, l.countryName),
        hint: opt(`${k}.hint`, l.hint),
        openingHoursLines: l.openingHoursLines.map((line, i) => s(`${k}.openingHours.${i}`, line)),
        access: {
          train: opt(`${k}.access.train`, l.access.train),
          bus: opt(`${k}.access.bus`, l.access.bus),
          parking: opt(`${k}.access.parking`, l.access.parking),
          accessibility: opt(`${k}.access.accessibility`, l.access.accessibility),
        },
        image: l.image && { ...l.image, alt: s(`${k}.image.alt`, l.image.alt) },
      };
    }),
    consultation: {
      ...c.consultation,
      durationLabel: s("consultation.durationLabel", c.consultation.durationLabel),
      price: opt("consultation.price", c.consultation.price),
      reimbursement: s("consultation.reimbursement", c.consultation.reimbursement),
    },
    payment: {
      ...c.payment,
      info: s("payment.info", c.payment.info),
      otherMethods: opt("payment.otherMethods", c.payment.otherMethods),
      page: {
        eyebrow: opt("paymentPage.eyebrow", p.eyebrow),
        title: s("paymentPage.title", p.title),
        intro: opt("paymentPage.intro", p.intro),
        metaTitle: opt("paymentPage.metaTitle", p.metaTitle),
        metaDescription: opt("paymentPage.metaDescription", p.metaDescription),
        steps: section("paymentPage.steps", p.steps),
        caution: opt("paymentPage.caution", p.caution),
        reassurance: section("paymentPage.reassurance", p.reassurance),
        firstTime: section("paymentPage.firstTime", p.firstTime),
        help: { title: s("paymentPage.help.title", p.help.title), text: opt("paymentPage.help.text", p.help.text) },
        labels: {
          phone: s("paymentPage.labels.phone", p.labels.phone),
          email: s("paymentPage.labels.email", p.labels.email),
          name: s("paymentPage.labels.name", p.labels.name),
          price: s("paymentPage.labels.price", p.labels.price),
          caution: s("paymentPage.labels.caution", p.labels.caution),
          otherMethods: s("paymentPage.labels.otherMethods", p.labels.otherMethods),
        },
      },
    },
    languages: c.languages.map((l, i) => s(`languages.${i}`, l)),
    about: {
      title: s("about.title", c.about.title),
      shortBio: s("about.shortBio", c.about.shortBio),
      longBio: s("about.longBio", c.about.longBio),
      education: opt("about.education", c.about.education),
      continuingEducation: c.about.continuingEducation.map((t, i) => s(`about.continuingEducation.${i}`, t)),
      expertises: c.about.expertises.map((e, i) => ({
        ...e,
        title: s(`about.expertises.${i}.title`, e.title),
        text: s(`about.expertises.${i}.text`, e.text),
      })),
    },
    motifs: c.motifs.map((m) => entry("motif", m)),
    guides: c.guides.map((g) => entry("guide", g)),
    reviews: c.reviews.map((r, i) => {
      const text = s(`reviews.${i}`, r.text);
      return text === r.text ? r : { ...r, text, translated: true as const };
    }),
    faq: c.faq.map((f, i) => ({ question: s(`faq.${i}.q`, f.question), answer: s(`faq.${i}.a`, f.answer) })),
    images: {
      hero: { ...c.images.hero, alt: s("images.hero.alt", c.images.hero.alt) },
      portrait: { ...c.images.portrait, alt: s("images.portrait.alt", c.images.portrait.alt) },
      cabinet: { ...c.images.cabinet, alt: s("images.cabinet.alt", c.images.cabinet.alt) },
    },
  };
}

/** Corps d'une page détaillée : chaque bloc de texte est traduit d'un seul tenant (gras et liens compris). */
function mapPage(page: MotifPage, visit: (key: string, text: string) => string): MotifPage {
  const rich = (key: string, segments: RichText[]): RichText[] => {
    const { markup, hrefs } = richTextToMarkup(segments);
    const translated = visit(key, markup);
    // Balisage abîmé par la traduction (rare : vérifié avant la mise en cache) : texte brut plutôt que rien.
    return markupToRichText(translated, hrefs) ?? [{ text: translated.replace(/<[^>]+>/g, "") }];
  };
  const blocks = page.blocks.map((block, i): ContentBlock => {
    switch (block.type) {
      case "paragraph":
      case "heading":
      case "quote":
      case "callout":
        return { ...block, text: rich(`${i}`, block.text) };
      case "list":
        return { ...block, items: block.items.map((item, j) => rich(`${i}.${j}`, item)) };
      case "image":
        return { ...block, alt: visit(`${i}.alt`, block.alt) };
      case "divider":
        return block;
    }
  });
  return { ...page, blocks };
}

/** Textes français à traduire, par lot. */
export function collectTranslatable(c: SiteContent): TranslationGroups {
  const groups: TranslationGroups = {};
  mapContent(c, (group, key, text) => {
    (groups[group] ??= {})[key] = text;
    return text;
  });
  return groups;
}

/** Contenu dans la langue `locale` ; un texte absent des traductions reste en français (jamais vide). */
export function applyTranslations(c: SiteContent, locale: Locale, translations: TranslationGroups): SiteContent {
  const localized = mapContent(c, (group, key, text) => translations[group]?.[key] ?? text);
  const withLinks = (m: Motif): Motif => (m.page ? { ...m, page: localizeLinks(m.page, locale) } : m);
  const copy = getCopy(locale);
  const withBookings = localizeBookings(localized, locale);
  return {
    ...withBookings,
    locale,
    // Nom de chaque cabinet : modèle écrit à la main par langue (« Praxis Dudelange »), absent des fichiers de traduction. Le
    // nom saisi dans Notion (colonne Nom) ne vaut que pour le français (DECISIONS 06/12/2026).
    locations: withBookings.locations.map((l) => ({ ...l, name: copy.locationName(placeName(l)) })),
    motifs: localized.motifs.map(withLinks),
    guides: localized.guides.map(withLinks),
  };
}

/** Liens internes du corps des pages (« /mal-de-dos ») vers la même page dans la langue de la page (« /en/mal-de-dos »). */
function localizeLinks(page: MotifPage, locale: Locale): MotifPage {
  const seg = (t: RichText): RichText => (t.href?.startsWith("/") ? { ...t, href: localePath(locale, t.href) } : t);
  const blocks = page.blocks.map((block): ContentBlock => {
    if (block.type === "list") return { ...block, items: block.items.map((item) => item.map(seg)) };
    if ("text" in block) return { ...block, text: block.text.map(seg) };
    return block;
  });
  return { ...page, blocks };
}

/** Liens de RDV (général et propres aux cabinets) dans la langue de la page (voir `localizeBooking`). */
export function localizeBookings(c: SiteContent, locale: Locale): SiteContent {
  const booking = localizeBooking(c.booking, locale);
  const locations = c.locations.map((l) => {
    const own = l.booking && localizeBooking(l.booking, locale);
    return own === l.booking ? l : { ...l, booking: own };
  });
  const changed = booking !== c.booking || locations.some((l, i) => l !== c.locations[i]);
  return changed ? { ...c, booking, locations } : c;
}

/**
 * Page de réservation dans la langue du visiteur quand le prestataire en a une : Doctena met la langue en tête
 * du chemin (« /fr/booking-form/… », « /en/… », « /pt/… ») ; on remplace ce segment, quelle que soit la langue
 * saisie dans Notion, pour le formulaire de réservation seulement. Tout le reste garde l'URL de Notion telle quelle.
 */
export function localizeBooking(booking: Booking, locale: Locale): Booking {
  let url: URL;
  try {
    url = new URL(booking.url);
  } catch {
    return booking;
  }
  if (!/(^|\.)doctena\.[a-z]+$/.test(url.hostname)) return booking;
  const parts = url.pathname.split("/");
  const lang = LOCALE_META[locale].bookingLang;
  // Seul le formulaire de réservation (« /booking-form/… ») garde le même chemin dans toutes les langues. Les autres
  // pages (« /en/practitioner/… », profil du praticien avec le choix du cabinet) peuvent avoir un chemin traduit
  // (« /en/specialty/… ») : non vérifié, doctena.lu étant injoignable depuis le cloud. On les laisse telles quelles
  // plutôt que de risquer une page introuvable (DECISIONS 06/12/2026).
  if (!/^[a-z]{2}$/.test(parts[1] ?? "") || parts[1] === lang || parts[2] !== "booking-form") return booking;
  parts[1] = lang;
  url.pathname = parts.join("/");
  return { ...booking, url: url.toString() };
}

/**
 * Slugs figés (src/lib/i18n/slugs.ts) appliqués à un contenu dans `locale` (français compris) : chaque page publiée
 * prend son slug dans la langue, garde la liste de ses slugs (hreflang, sélecteur de langue) et ses anciennes adresses
 * (redirections). Les liens internes du corps des pages vers une autre page suivent son slug traduit.
 */
export function applySlugs(c: SiteContent, map: SlugMap, locale: Locale): SiteContent {
  const target = new Map<string, string>();
  for (const [frSlug, { slugs }] of map) target.set(localePath(locale, `/${frSlug}`), localePath(locale, `/${slugs[locale]}`));
  const relink = (t: RichText): RichText => {
    if (!t.href?.startsWith("/")) return t;
    const [path, hash] = t.href.split("#", 2);
    const to = target.get(path!);
    return to ? { ...t, href: hash === undefined ? to : `${to}#${hash}` } : t;
  };
  const withSlugs = (m: Motif): Motif => {
    const entry = map.get(m.slug);
    const page = m.page && {
      ...m.page,
      blocks: m.page.blocks.map((block): ContentBlock => {
        if (block.type === "list") return { ...block, items: block.items.map((item) => item.map(relink)) };
        if ("text" in block) return { ...block, text: block.text.map(relink) };
        return block;
      }),
    };
    return entry ? { ...m, page, slug: entry.slugs[locale], slugs: entry.slugs, aliases: entry.aliases[locale] } : { ...m, page };
  };
  return { ...c, motifs: c.motifs.map(withSlugs), guides: c.guides.map(withSlugs) };
}
