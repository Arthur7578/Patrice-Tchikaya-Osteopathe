/**
 * Contrôle de mutations ciblé : casse volontairement une règle critique du code, puis vérifie qu'au moins une
 * ASSERTION des tests concernés échoue (mutant « tué »). Un mutant qui survit = un test manquant ou trop faible.
 *
 * Complément de Stryker (`npm run test:mutation`, nocturne) : Stryker génère des milliers de mutations
 * automatiques mais ne bloque pas les PR ; cette liste courte, écrite à la main, protège les règles du site
 * (sécurité, SEO, RDV, 404) et bloque la CI de chaque PR.
 *
 * Classement : « tué » si au moins un test échoue ; « erreur » si les tests n'ont pas pu s'exécuter (mutant
 * qui ne compile pas : à corriger dans cette liste, ce n'est pas une détection) ; « délai » au-delà de 3 min.
 *
 * Usage : npm run test:mutants [-- filtre]   (le filtre est cherché dans le nom du mutant)
 * Parallèle : chaque worker mute sa propre copie du dossier de travail (modifications non commitées comprises,
 * `node_modules` partagé par lien), jamais le dépôt lui-même. Nombre de workers : MUTANT_JOBS (défaut : nombre de
 * cœurs, 4 au plus).
 * Rapidité : chaque worker est un processus enfant (dossier courant = sa copie : des tests lisent des fichiers par
 * chemin relatif) qui garde UNE instance de vitest ouverte (API `vitest/node`) au lieu de relancer vitest à chaque
 * mutant (~1 s de démarrage économisée par mutant) ; le fichier muté puis restauré est invalidé dans vitest.
 * Garde-fous : la suite des tests concernés passe sans mutation (vitest en ligne de commande, en parallèle des
 * mutants). MUTANT_VERIFY=1 (chaque nuit, `mutation.yml`) : après chaque restauration, les tests du mutant sont
 * relancés et doivent repasser ; un fichier mal invalidé ferait sinon passer pour « tué » un mutant qui ne l'est pas.
 * Trop lent pour chaque PR (presque le double), d'où le contrôle nocturne.
 */
import { fork, spawn, type ChildProcess } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { availableParallelism, tmpdir } from "node:os";
import { join, relative, sep } from "node:path";
import type { Vitest } from "vitest/node";

type Mutant = { name: string; file: string; find: string; replace: string; tests: string[] };

const JSONLD = "src/lib/seo/json-ld.test.ts";
const UPLOAD = "src/app/api/admin/upload/route.test.ts";
const PAGES = "src/app/[locale]/pages.test.tsx";
const PAIEMENT = "src/app/[locale]/paiement/page.test.tsx";
const BOOKING = "src/components/booking/booking-link.test.tsx";
const TRACK = "src/components/booking/track.test.ts";
const MENU = "src/components/layout/mobile-menu.test.tsx";
const SECTIONS = "src/components/sections/sections.test.tsx";
const LAYOUT = "src/components/layout/layout-components.test.tsx";
const LAYOUT_ROOT = "src/app/[locale]/layout.test.tsx";
const COOKIES = "src/components/analytics/cookie-consent.test.tsx";
const ROUTING = "src/lib/i18n/routing.test.ts";
const TRANSLATE = "src/lib/i18n/validate.test.ts";
const LOCALIZE = "src/lib/i18n/localize-content.test.ts";
const I18N = "src/config/i18n.test.ts";
const LOCALIZED = "src/components/localized.test.tsx";

const MUTANTS: Mutant[] = [
  // --- JSON-LD (règles 7 et 10) ---
  { name: "json-ld : le cabinet devient Physician", file: "src/lib/seo/json-ld.ts", find: '"@type": "MedicalBusiness",', replace: '"@type": "Physician",', tests: [JSONLD] },
  { name: "json-ld : l'organisation devient Physician", file: "src/lib/seo/json-ld.ts", find: '"@type": "MedicalOrganization",', replace: '"@type": "Physician",', tests: [JSONLD] },
  { name: "json-ld : cabinet sans numéro propre affiché avec le numéro principal malgré plusieurs cabinets", file: "src/lib/seo/json-ld.ts", find: "l.phone?.e164 ?? (single ? c.contact.phoneE164 : undefined)", replace: "l.phone?.e164 ?? c.contact.phoneE164", tests: [JSONLD] },
  { name: "json-ld : cabinet non relié à l'organisation", file: "src/lib/seo/json-ld.ts", find: 'parentOrganization: { "@id": ids.organization },', replace: "", tests: [JSONLD] },
  { name: "json-ld : photos générales attribuées à chaque cabinet", file: "src/lib/seo/json-ld.ts", find: "single && images.length > 0 ? images", replace: "images.length > 0 ? images", tests: [JSONLD] },
  { name: "json-ld : FAQPage même sans FAQ", file: "src/lib/seo/json-ld.ts", find: "if (c.faq.length > 0) {", replace: "if (true) {", tests: [JSONLD] },
  { name: "json-ld : page motif sans reviewedBy", file: "src/lib/seo/json-ld.ts", find: 'reviewedBy: { "@id": ids.person },', replace: "", tests: [JSONLD] },
  { name: "json-ld : URL de RDV du ReserveAction changée", file: "src/lib/seo/json-ld.ts", find: "target: c.booking.url,", replace: 'target: "https://example.test",', tests: [JSONLD] },
  // --- Métadonnées / indexation ---
  { name: "metadata : rappel local ajouté même au-delà de 160 car.", file: "src/lib/seo/metadata.ts", find: "withLocal.length <= 160 ? withLocal : base", replace: "withLocal", tests: ["src/lib/seo/metadata.test.ts"] },
  { name: "metadata : page d'information toujours suffixée du praticien (titre > 65 car.)", file: "src/lib/seo/metadata.ts", find: "withName.length <= TITLE_MAX ? withName : guide.title", replace: "withName", tests: ["src/lib/seo/metadata.test.ts"] },
  { name: "metadata : og:locale absent des pages", file: "src/lib/seo/metadata.ts", find: "    locale: LOCALE_META[c.locale].ogLocale,\n", replace: "", tests: ["src/lib/seo/metadata.test.ts"] },
  { name: "metadata : image de partage sans version (cache des réseaux sociaux)", file: "src/lib/seo/metadata.ts", find: "JSON.stringify([OG_IMAGE_DESIGN, ogImageText(c)])", replace: "JSON.stringify([OG_IMAGE_DESIGN])", tests: ["src/lib/seo/metadata.test.ts"] },
  { name: "robots : indexation inversée", file: "src/app/robots.ts", find: "if (!ALLOW_INDEXING)", replace: "if (ALLOW_INDEXING)", tests: ["src/app/robots.test.ts"] },
  { name: "sitemap : motifs non publiés listés", file: "src/lib/content/published.ts", find: ".filter((entry) => entry.page)", replace: "", tests: ["src/app/sitemap.test.ts"] },
  { name: "layout : canonical défini dans le layout racine (règle 9)", file: "src/app/[locale]/layout.tsx", find: "    metadataBase: new URL(SITE_URL),", replace: '    metadataBase: new URL(SITE_URL),\n    alternates: { canonical: "/" },', tests: [PAGES] },
  // --- Routes à secret ---
  { name: "upload : clé non vérifiée", file: "src/app/api/admin/upload/route.ts", find: "key !== process.env.ADMIN_UPLOAD_SECRET", replace: "false", tests: [UPLOAD] },
  { name: "upload : garde « secret non configuré » retirée", file: "src/app/api/admin/upload/route.ts", find: "!process.env.ADMIN_UPLOAD_SECRET || ", replace: "", tests: [UPLOAD] },
  { name: "upload : type de fichier non contrôlé", file: "src/app/api/admin/upload/route.ts", find: "!ALLOWED_TYPES.has(file.type)", replace: "false", tests: [UPLOAD] },
  { name: "upload : taille non contrôlée", file: "src/app/api/admin/upload/route.ts", find: "file.size > MAX_BYTES", replace: "false", tests: [UPLOAD] },
  { name: "upload : fichier public sans suffixe aléatoire", file: "src/app/api/admin/upload/route.ts", find: "addRandomSuffix: true", replace: "addRandomSuffix: false", tests: [UPLOAD] },
  // --- Contenu Notion / repli ---
  { name: "getGoogleRating : appel sans clé", file: "src/lib/google/get-google-rating.ts", find: "if (!apiKey || placeIds.length === 0) return null;", replace: "", tests: ["src/lib/google/get-google-rating.test.ts"] },
  { name: "combineRatings : moyenne simple au lieu de pondérée", file: "src/lib/google/get-google-rating.ts", find: "sum + r.value * r.count!, 0) / count", replace: "sum + r.value, 0) / rated.length", tests: ["src/lib/google/get-google-rating.test.ts"] },
  { name: "combineRatings : total d'avis inventé quand un nombre manque", file: "src/lib/google/get-google-rating.ts", find: "if (rated.some((r) => r.count === null)) {", replace: "if (false) {", tests: ["src/lib/google/get-google-rating.test.ts"] },
  { name: "plan du quartier : affiché alors que le cabinet a changé de position", file: "src/lib/street-map.ts", find: "return same ? map : null;", replace: "return map;", tests: ["src/lib/street-map.test.ts"] },
  { name: "maps:check : plan d'une ancienne position non signalé", file: "src/lib/street-map.ts", find: "located.filter((l) => maps[l.id] && !streetMap(l.id, l.geo, maps))", replace: "located.filter(() => false)", tests: ["src/lib/street-map.test.ts"] },
  { name: "plan du quartier : cabinet décentré", file: "src/lib/street-map.ts", find: "const left = Math.round(center.x - width / 2);", replace: "const left = Math.round(center.x);", tests: ["src/lib/street-map.test.ts"] },
  { name: "choix du cabinet : carte du pays affichée par défaut", file: "src/components/sections/location-chooser.tsx", find: "  countryMap = false,", replace: "  countryMap = true,", tests: [SECTIONS, "src/components/sections/location-chooser.test.tsx"] },
  { name: "infos : mobile absent de « Bon à savoir » (plusieurs cabinets)", file: "src/components/sections/practical-info.tsx", find: "...(multi ? [{ id: \"mobile\"", replace: "...(false ? [{ id: \"mobile\"", tests: [SECTIONS] },
  { name: "un seul cabinet : plan du quartier absent", file: "src/components/sections/practical-info.tsx", find: "          {map && (\n            <div className=\"mt-4\">", replace: "          {false && (\n            <div className=\"mt-4\">", tests: ["src/components/sections/practical-info.street-map.test.tsx"] },
  { name: "plan du quartier : pas affiché même généré", file: "src/components/sections/practical-info.tsx", find: "{map && <StreetMap", replace: "{false && map && <StreetMap", tests: ["src/components/sections/practical-info.street-map.test.tsx"] },
  { name: "infos : cabinets dans l'ordre de Notion au lieu du nord au sud", file: "src/lib/content/locations.ts", find: "(b.geo?.latitude ?? -90) - (a.geo?.latitude ?? -90)", replace: "0", tests: ["src/lib/content/locations.test.ts", SECTIONS] },
  { name: "horaires : jour et heures non séparés", file: "src/components/sections/practical-info.tsx", find: "return match ? { day: match[1]!, hours: match[2]! } : null;", replace: "return null;", tests: [SECTIONS] },
  { name: "appel : plusieurs cabinets mais lien direct vers le numéro principal", file: "src/components/ui/call-action.tsx", find: "export const hasCallChoice = (content: SiteContent) => cabinetPhones(content).length > 1;", replace: "export const hasCallChoice = (content: SiteContent) => cabinetPhones(content).length > 9;", tests: ["src/components/ui/call-action.test.tsx"] },
  { name: "appel : mobile du praticien proposé parmi les cabinets", file: "src/lib/content/locations.ts", find: "(l.phone ? [{ id: l.id, place: placeName(l), phone: l.phone }] : [])", replace: "(l.phone ? [{ id: l.id, place: placeName(l), phone: l.phone }] : []).concat(content.contact.mobilePhone ? [{ id: \"m\" + l.id, place: \"Mobile\", phone: content.contact.mobilePhone }] : [])", tests: ["src/components/ui/call-action.test.tsx"] },
  { name: "choix du cabinet : lien #acces n'affiche pas la fiche du cabinet principal", file: "src/components/sections/location-chooser.tsx", find: "[l.id, ...(l.anchors ?? [])]", replace: "[l.id]", tests: ["src/components/sections/location-chooser.test.tsx"] },
  { name: "infos : mobile présenté comme un numéro ordinaire", file: "src/components/sections/practical-info.tsx", find: "getCopy(content.locale).infos.mobileFallback", replace: "getCopy(content.locale).infos.labels.phoneMobile", tests: [SECTIONS] },
  { name: "langues : conseil de choix du cabinet resté en français", file: "src/lib/i18n/localize-content.ts", find: "hint: opt(`${k}.hint`, l.hint),", replace: "hint: l.hint,", tests: [LOCALIZE] },
  { name: "hero : ordre de Hero_Points (Notion) respecté au lieu de celui du code", file: "src/lib/content/rows.ts", find: "return allowed.filter((id) => (chosen.length > 0 ? chosen : defaults).includes(id));", replace: "return chosen.length > 0 ? chosen : [...defaults];", tests: ["src/lib/content/rows.test.ts", "src/lib/notion/fetch-content.test.ts"] },
  { name: "infos : ordre des lignes inversé (adresse plus en premier)", file: "src/lib/content/rows.ts", find: '["acces", "telephone", "duree", "tarif", "horaires",', replace: '["telephone", "acces", "duree", "tarif", "horaires",', tests: ["src/lib/content/rows.test.ts", SECTIONS] },
  { name: "cabinet le plus proche : le plus éloigné signalé", file: "src/components/sections/location-chooser.tsx", find: "sort((a, b) => a[1] - b[1])", replace: "sort((a, b) => b[1] - a[1])", tests: ["src/components/sections/location-chooser.test.tsx"] },
  { name: "cabinet le plus proche : « 0 km » affiché sur place", file: "src/components/sections/location-chooser.tsx", find: "Math.max(1, Math.round(km))", replace: "Math.round(km)", tests: ["src/components/sections/location-chooser.test.tsx"] },
  { name: "cabinet le plus proche : position demandée dès l'affichage", file: "src/components/sections/location-chooser.tsx", find: "const [state, setState] = useState<State>({ status: \"idle\" });", replace: "const [state, setState] = useState<State>({ status: \"idle\" });\n  if (supported) navigator.geolocation.getCurrentPosition(() => {}, () => {});", tests: ["src/components/sections/location-chooser.test.tsx"] },
  { name: "carte : cabinet sans GPS dessiné quand même", file: "src/components/sections/location-chooser.tsx", find: "{countryMap && pins.length > 1 && (", replace: "{countryMap && pins.length > 0 && (", tests: [SECTIONS, "src/components/sections/location-chooser.test.tsx"] },
  { name: "choix du cabinet : toutes les fiches affichées malgré les onglets", file: "src/components/sections/location-chooser.tsx", find: "hidden={interactive && i !== selected}", replace: "hidden={false}", tests: ["src/components/sections/location-chooser.test.tsx"] },
  { name: "choix du cabinet : le plus proche n'est pas sélectionné", file: "src/components/sections/location-chooser.tsx", find: "select(Math.max(0, locations.findIndex((l) => l.id === closestId(found))));", replace: "", tests: ["src/components/sections/location-chooser.test.tsx"] },
  { name: "choix du cabinet : lien #id d'un cabinet ignoré", file: "src/components/sections/location-chooser.tsx", find: "const selected = picked ?? Math.max(0, hashIndex);", replace: "const selected = picked ?? 0;", tests: ["src/components/sections/location-chooser.test.tsx"] },
  { name: "choix du cabinet : sans JS, une seule fiche visible", file: "src/components/sections/location-chooser.tsx", find: "const isServer = () => false;", replace: "const isServer = () => true;", tests: [SECTIONS] },
  { name: "itinéraire Android sans les coordonnées GPS", file: "src/lib/maps.ts", find: "location.geo\n    ?", replace: "false\n    ?", tests: ["src/lib/maps.test.ts"] },
  { name: "itinéraire : iPhone envoyé sur le site Google", file: "src/components/ui/directions-link.tsx", find: "return /iPhone|iPad|iPod|Macintosh/i.test(userAgent) ? \"apple\" : \"web\";", replace: "return \"web\";", tests: ["src/components/ui/directions-link.test.tsx"] },
  { name: "itinéraire : lien d'application ouvert dans un onglet vide", file: "src/components/ui/directions-link.tsx", find: "target={web ? \"_blank\" : undefined}", replace: "target=\"_blank\"", tests: ["src/components/ui/directions-link.test.tsx"] },
  { name: "itinéraire : sans JS, lien vers une application au lieu du web", file: "src/components/ui/directions-link.tsx", find: "const serverPlatform = (): Platform => \"web\";", replace: "const serverPlatform = (): Platform => \"apple\";", tests: [SECTIONS] },
  { name: "fiche : bouton Appeler sans numéro propre au cabinet", file: "src/components/sections/practical-info.tsx", find: "        {phone && (\n          <div className={line}>", replace: "        {true && (\n          <div className={line}>", tests: [SECTIONS] },
  { name: "haversine : rayon terrestre faux", file: "src/lib/luxembourg-map.ts", find: "2 * 6371 *", replace: "2 * 6378 * 1.01 *", tests: ["src/lib/luxembourg-map.test.ts"] },
  { name: "langues : nom du cabinet resté en français", file: "src/lib/i18n/localize-content.ts", find: "name: copy.locationName(placeName(l))", replace: "name: l.name", tests: [LOCALIZE] },
  { name: "Plus Code : 11e chiffre ignoré", file: "src/lib/content/parse.ts", find: "if (digits.length === 11) {", replace: "if (false) {", tests: ["src/lib/content/parse.test.ts"] },
  { name: "Plus Code : bornes de latitude non vérifiées", file: "src/lib/content/parse.ts", find: "PLUS_CODE_ALPHABET.indexOf(digits[0]!) > 8 || ", replace: "", tests: ["src/lib/content/parse.test.ts"] },
  { name: "Cabinets : lignes non publiées lues", file: "src/lib/notion/fetch-content.ts", find: "sortRows(rows.filter(isPublished))", replace: "sortRows(rows)", tests: ["src/lib/notion/fetch-content.general.test.ts"] },
  { name: "Cabinets : slug en double publié", file: "src/lib/notion/fetch-content.ts", find: "if (locations.some((l) => l.id === id)) {", replace: "if (false) {", tests: ["src/lib/notion/fetch-content.general.test.ts"] },
  { name: "Cabinets : aucune adresse lisible → site sans cabinet", file: "src/lib/notion/fetch-content.ts", find: "    return [F];", replace: "    return [];", tests: ["src/lib/notion/fetch-content.general.test.ts"] },
  // --- Pages motifs ---
  { name: "[slug] : motif sans page publiée rendu au lieu d'un 404", file: "src/app/[locale]/[slug]/page.tsx", find: "    notFound();\n  }\n  const { content, motif, page, kind } = found;", replace: "    return null;\n  }\n  const { content, motif, page, kind } = found;", tests: [PAGES] },
  { name: "[slug] : slugs réservés générés", file: "src/app/[locale]/[slug]/page.tsx", find: "!RESERVED_SLUGS.has(m.slug)", replace: "true", tests: [PAGES] },
  { name: "[slug] : bouton d'appel de l'en-tête absent", file: "src/app/[locale]/[slug]/page.tsx", find: "<CallAction content={content} className={buttonVariants({ variant: \"secondary\", size: \"lg\" })} />", replace: "", tests: [PAGES] },
  // --- Pages d'information (colonne Type de Motifs_Consultation) ---
  { name: "[slug] : pages d'information absentes de generateStaticParams", file: "src/app/[locale]/[slug]/page.tsx", find: "[...motifs, ...guides].filter", replace: "[...motifs].filter", tests: [PAGES] },
  { name: "[slug] : guide rendu comme un motif (h1 + JSON-LD)", file: "src/app/[locale]/[slug]/page.tsx", find: 'kind: motif ? ("motif" as const)', replace: 'kind: true ? ("motif" as const)', tests: [PAGES] },
  { name: "sitemap : pages d'information non listées", file: "src/lib/content/published.ts", find: "[...content.motifs, ...content.guides]", replace: "[...content.motifs]", tests: ["src/app/sitemap.test.ts"] },
  { name: "[slug] : pages d'information absentes des liens « À lire aussi »", file: "src/lib/content/published.ts", find: "[...content.motifs, ...content.guides]", replace: "[...content.motifs]", tests: [PAGES] },
  { name: "[slug] : page courante listée dans « À lire aussi »", file: "src/app/[locale]/[slug]/page.tsx", find: "(entry) => entry.slug !== motif.slug", replace: "() => true", tests: [PAGES] },
  { name: "Notion : page d'information rangée parmi les motifs", file: "src/lib/notion/fetch-content.ts", find: '(item.kind === "motif" ? motifs : guides).push', replace: "motifs.push", tests: ["src/lib/notion/fetch-content.test.ts"] },
  { name: "Notion : deux pages publiées pour le même slug", file: "src/lib/notion/fetch-content.ts", find: "item.entry.page && takenSlugs.has(item.entry.slug)", replace: "false", tests: ["src/lib/notion/fetch-content.test.ts"] },
  { name: "parsePageKind : valeur vide traitée comme page d'information", file: "src/lib/content/parse.ts", find: 'if (v === "" || v === "motif")', replace: 'if (v === "motif")', tests: ["src/lib/content/parse.test.ts", "src/lib/notion/fetch-content.test.ts"] },
  { name: "/articles : pages non publiées listées", file: "src/lib/content/published.ts", find: ".filter((entry) => entry.page)", replace: "", tests: ["src/app/[locale]/articles/page.test.tsx", PAGES] },
  { name: "/articles : rendue même sans page publiée", file: "src/app/[locale]/articles/page.tsx", find: "if (pages.length === 0) notFound();", replace: "", tests: ["src/app/[locale]/articles/page.test.tsx"] },
  { name: "sitemap : /articles daté de la plus ancienne page", file: "src/app/sitemap.ts", find: "Math.max(...edited", replace: "Math.min(...edited", tests: ["src/app/sitemap.test.ts"] },
  { name: "pied de page : lien /articles affiché sans page publiée", file: "src/components/layout/site-footer.tsx", find: "publishedPages(content).length > 0", replace: "true", tests: [LAYOUT] },
  // --- Synchronisation du contenu de secours (tampon, périmètre) ---
  // --- Cache du contenu Notion ---
  // --- Page /paiement ---
  { name: "paiement : encart affiché même vide", file: "src/app/[locale]/paiement/page.tsx", find: "{page.caution && (", replace: "{true && (", tests: [PAIEMENT] },
  { name: "paiement : étapes affichées même sans ligne Notion", file: "src/app/[locale]/paiement/page.tsx", find: "{page.steps && (", replace: "{true && (", tests: [PAIEMENT] },
  { name: "paiement : sécurité affichée même sans ligne Notion", file: "src/app/[locale]/paiement/page.tsx", find: "{page.reassurance && (", replace: "{true && (", tests: [PAIEMENT] },
  { name: "paiement : tarif affiché même vide", file: "src/app/[locale]/paiement/page.tsx", find: "{consultation.price && (", replace: "{true && (", tests: [PAIEMENT] },
  { name: "paiement : « autres moyens » affichés même vides", file: "src/app/[locale]/paiement/page.tsx", find: "{payment.otherMethods && (", replace: "{true && (", tests: [PAIEMENT] },
  { name: "paiement : canonical supprimé (règle 9)", file: "src/app/[locale]/paiement/page.tsx", find: 'alternates: localeAlternates(locale, "/paiement"),', replace: "", tests: [PAIEMENT, PAGES] },
  { name: "paiement : libellé e-mail/numéro inversé", file: "src/app/[locale]/paiement/page.tsx", find: '{wero.recipient.kind === "email" ? page.labels.email : page.labels.phone}', replace: '{wero.recipient.kind === "email" ? page.labels.phone : page.labels.email}', tests: [PAIEMENT] },
  { name: "paiement : slug retiré des slugs réservés", file: "src/config/site.ts", find: '"opengraph-image", "paiement",', replace: '"opengraph-image",', tests: ["src/config/site.test.ts"] },
  // --- Composants ---
  { name: "BookingLink : Ctrl+clic intercepté", file: "src/components/booking/booking-link.tsx", find: "event.ctrlKey || ", replace: "", tests: [BOOKING] },
  { name: "BookingLink : clic molette intercepté", file: "src/components/booking/booking-link.tsx", find: "event.button !== 0 || ", replace: "", tests: [BOOKING] },
  { name: "BookingLink : pas de repli si l'embed échoue", file: "src/components/booking/booking-link.tsx", find: "window.location.assign(booking.url);", replace: "", tests: [BOOKING] },
  { name: "BookingLink : prestataire générique traité comme Cal.com", file: "src/components/booking/booking-link.tsx", find: 'booking.provider !== "cal"', replace: "false", tests: [BOOKING] },
  { name: "BookingLink : clic de RDV non compté", file: "src/components/booking/booking-link.tsx", find: "if (!event.defaultPrevented) trackBookingClick(placement, booking.provider);", replace: "", tests: [BOOKING] },
  { name: "trackBookingClick : une erreur de mesure bloque le RDV", file: "src/components/booking/track.ts", find: "    // mesure perdue, RDV intact", replace: '    throw new Error("mesure");', tests: [TRACK] },
  { name: "trackBookingClick : dataLayer GTM utilisé sans consentement", file: "src/components/booking/track.ts", find: "if (Array.isArray(dataLayer)) {", replace: "if (true) {", tests: [TRACK] },
  { name: "mesure-rdv : « Nouveau patient » non détecté", file: "tools/mesure-rdv/mesure-rdv.gs", find: "newPatient: /nouveau patient/.test(b),", replace: "newPatient: false,", tests: ["tools/mesure-rdv/mesure-rdv.test.ts"] },
  { name: "mesure-rdv : un nom déjà vu recompté comme nouveau", file: "tools/mesure-rdv/mesure-rdv.gs", find: "      if (!seen[key]) {", replace: "      if (true) {", tests: ["tools/mesure-rdv/mesure-rdv.test.ts"] },
  { name: "trackPhoneClick : appel non compté", file: "src/components/booking/track.ts", find: "trackEvent(PHONE_CLICK_EVENT, { number, zone },", replace: "void (PHONE_CLICK_EVENT, { number, zone },", tests: [TRACK] },
  { name: "DirectionsLink : itinéraire non compté", file: "src/components/ui/directions-link.tsx", find: "onClick={() => trackDirectionsClick(cabinet)}", replace: "", tests: ["src/components/ui/directions-link.test.tsx"] },
  { name: "PhoneClickTracker : lien tel: non reconnu", file: "src/components/analytics/phone-click-tracker.tsx", find: '.startsWith("tel:")', replace: '.startsWith("tel:x")', tests: ["src/components/analytics/phone-click-tracker.test.tsx"] },
  { name: "PhoneClickTracker : écouteur jamais retiré", file: "src/components/analytics/phone-click-tracker.tsx", find: "    return () => document.removeEventListener(\"click\", onClick, { capture: true });\n", replace: "", tests: ["src/components/analytics/phone-click-tracker.test.tsx"] },
  { name: "trackZone : data-track-zone ignoré", file: "src/components/analytics/phone-click-tracker.tsx", find: 'parent.getAttribute("data-track-zone") || ', replace: "", tests: ["src/components/analytics/phone-click-tracker.test.tsx"] },
  { name: "Audience : appareils de l'équipe comptés", file: "src/components/analytics/audience.tsx", find: "(excludedNow() ? null : event)", replace: "event", tests: ["src/components/analytics/audience.test.tsx"] },
  { name: "Audience : aucun bandeau sur un appareil exclu", file: "src/components/analytics/audience.tsx", find: "{excluded && (", replace: "{false && (", tests: ["src/components/analytics/audience.test.tsx"] },
  { name: "cookies : GTM chargé sur un appareil de l'équipe", file: "src/components/analytics/cookie-consent.tsx", find: " || excluded) return null", replace: ") return null", tests: [COOKIES] },
  { name: "layout : clics d'appel non comptés (PhoneClickTracker absent)", file: "src/app/[locale]/layout.tsx", find: "        <PhoneClickTracker />\n", replace: "", tests: [LAYOUT_ROOT] },
  { name: "PracticalInfo : agenda intégré (et son message d'échec) pour un prestataire autre que Cal.com", file: "src/components/sections/practical-info.tsx", find: ': booking.provider === "cal" ? (', replace: ": true ? (", tests: [SECTIONS] },
  { name: "PracticalInfo : un seul bouton de RDV malgré des liens par cabinet", file: "src/components/sections/practical-info.tsx", find: "{perLocationBooking ? (", replace: "{false ? (", tests: [SECTIONS] },
  { name: "PracticalInfo : numéro principal attribué à un cabinet sans numéro (plusieurs cabinets)", file: "src/components/sections/practical-info.tsx", find: "const multi = locations.length > 1;", replace: "const multi = false;", tests: [SECTIONS] },
  { name: "Footer : numéro principal attribué à un cabinet sans numéro (plusieurs cabinets)", file: "src/components/layout/site-footer.tsx", find: "location.phone ?? (multi ? null : {", replace: "location.phone ?? (false ? null : {", tests: [LAYOUT] },
  { name: "Reviews : plusieurs fiches sans menu de choix du cabinet", file: "src/components/sections/reviews.tsx", find: "const named = profiles.length > 1;", replace: "const named = false;", tests: [SECTIONS] },
  { name: "Reviews : « Laisser un avis » pour un lien qui n'est pas g.page/r/…", file: "src/components/sections/reviews.tsx", find: "profiles.filter((p) => p.url.startsWith(SHORT_LINK))", replace: "profiles", tests: [SECTIONS] },
  { name: "confidentialité : texte Cal.com pour tout prestataire", file: "src/app/[locale]/confidentialite/page.tsx", find: 'c.booking.provider === "cal" ? t.bookingText', replace: "true ? t.bookingText", tests: [PAGES] },
  { name: "MobileMenu : Échap sans effet", file: "src/components/layout/mobile-menu.tsx", find: 'e.key === "Escape"', replace: 'e.key === "F13"', tests: [MENU] },
  { name: "MobileMenu : focus non rendu au bouton", file: "src/components/layout/mobile-menu.tsx", find: "buttonRef.current?.focus();", replace: "", tests: [MENU] },
  { name: "MobileMenu : clic extérieur sans effet", file: "src/components/layout/mobile-menu.tsx", find: "!rootRef.current.contains(e.target as Node)", replace: "false", tests: [MENU] },
  { name: "Faq : section affichée sans question", file: "src/components/sections/faq.tsx", find: "if (faq.length === 0) return null;", replace: "", tests: [SECTIONS] },
  { name: "SiteImage : alt Notion non injecté", file: "src/components/ui/site-image.tsx", find: "alt={image.alt}", replace: 'alt=""', tests: ["src/components/ui/site-image.test.tsx"] },
  { name: "Footer : mobile affiché sans numéro", file: "src/components/layout/site-footer.tsx", find: "{contact.mobilePhone && (", replace: "{true && (", tests: [LAYOUT] },
  { name: "PracticalInfo : mobile affiché sans numéro", file: "src/components/sections/practical-info.tsx", find: "  if (!mobilePhone) return null;\n  return (\n    <p", replace: "  return (\n    <p", tests: [SECTIONS] },
  { name: "PracticalInfo : bloc repliable affiché sans aucune ligne (<dl> vide)", file: "src/components/sections/practical-info.tsx", find: "if (filled.length === 0) return null;", replace: "", tests: [SECTIONS] },
  { name: "PracticalInfo : ancre #acces des liens des guides supprimée", file: "src/components/sections/practical-info.tsx", find: 'accessRow("adresse", content, locations[0]!, "acces")', replace: 'accessRow("adresse", content, locations[0]!)', tests: [SECTIONS] },
  { name: "PracticalInfo : ancre #acces absente avec plusieurs cabinets", file: "src/components/sections/practical-info.tsx", find: 'anchor={location === locations[0] ? "acces" : undefined}', replace: "", tests: [SECTIONS] },
  { name: "SiteHeader : ancres du menu passées à <Link> (retour en haut de page au 2e clic)", file: "src/components/layout/site-header.tsx", find: "<a href={item.href} className={NAV_LINK}>\n                  {item.label}\n                </a>", replace: "<Link href={item.href} className={NAV_LINK}>\n                  {item.label}\n                </Link>", tests: [LAYOUT] },
  { name: "MobileMenu : ancres du menu passées à <Link> (retour en haut de page au 2e clic)", file: "src/components/layout/mobile-menu.tsx", find: "<a href={item.href} onClick={() => setOpen(false)} className={ITEM_LINK}>\n                {item.label}\n              </a>", replace: "<Link href={item.href} onClick={() => setOpen(false)} className={ITEM_LINK}>\n                {item.label}\n              </Link>", tests: [MENU] },
  // --- Consentement cookies (RGPD) ---
  { name: "cookies : GTM chargé sans consentement", file: "src/components/analytics/cookie-consent.tsx", find: '{consent === "accepted" && (', replace: "{true && (", tests: [COOKIES] },
  { name: "cookies : identifiant GTM non filtré (injection dans le script)", file: "src/components/analytics/cookie-consent.tsx", find: "/^GTM-[A-Z0-9]+$/.test(id)", replace: "true", tests: [COOKIES] },
  // --- Sans JavaScript ---
  { name: "layout : <noscript> des animations retiré", file: "src/app/[locale]/layout.tsx", find: "{`[data-reveal]{opacity:1!important;transform:none!important}`}", replace: '{""}', tests: [LAYOUT_ROOT] },
  { name: "BookingInline : pas de repli si Cal.com est indisponible", file: "src/components/booking/booking-inline.tsx", find: '() => setStatus("failed"),', replace: '() => setStatus("loading"),', tests: ["src/components/booking/booking-inline.test.tsx"] },
  // --- Contenu Notion ---
  { name: "parseList : texte d'attente publié par morceaux (filtrage ligne par ligne)", file: "src/lib/content/parse.ts", find: "if (isPlaceholder(value)) return [];\n  return value!\n    .split(/[\\n;]+/)", replace: "if (!value) return [];\n  return value!\n    .split(/[\\n;]+/)", tests: ["src/lib/content/parse.test.ts"] },
  { name: "téléphone : numéro illisible publié dans les liens tel:", file: "src/lib/notion/fetch-content.ts", find: "phoneE164: isE164(phoneE164) ? phoneE164 : F.contact.phoneE164,", replace: "phoneE164,", tests: ["src/lib/notion/fetch-content.general.test.ts"] },
  { name: "téléphone : préfixe 00 non converti (+00352…)", file: "src/lib/content/parse.ts", find: '.replace(/^00/, "+")', replace: "", tests: ["src/lib/content/parse.test.ts"] },
  { name: "horaires : un jour fermé rend tous les horaires illisibles (JSON-LD sans horaires)", file: "src/lib/content/parse.ts", find: "    if (isClosedDayLine(line)) continue;\n", replace: "", tests: ["src/lib/notion/fetch-content.general.test.ts"] },
  { name: "FAQ : question publiée avec une variable inconnue ou sans valeur (« {tarif} » affiché)", file: "src/lib/content/variables.ts", find: "return complete ? filled : null;", replace: "return filled;", tests: ["src/lib/content/variables.test.ts", "src/lib/notion/fetch-content.general.test.ts"] },
  { name: "safeHref : domaine Notion nu accepté comme lien", file: "src/lib/notion/blocks.ts", find: "/(^|\\.)notion\\.(so|site|com)$/", replace: "/\\.notion\\.(so|site|com)$/", tests: ["src/lib/notion/blocks.test.ts"] },
  // --- Règle 2 (textes en dur) ---
  { name: "règle 2 : libellé écrit en dur dans un composant", file: "src/components/layout/site-footer.tsx", find: "{copy.footer.links}", replace: "Liens", tests: ["src/test/architecture.test.ts"] },
  { name: "règle 2 : texte en dur dans une branche conditionnelle", file: "src/components/sections/reviews.tsx", find: "copy.reviews.ratingCount(rating.count)", replace: "`${rating.count} avis`", tests: ["src/test/architecture.test.ts"] },
  // --- Server Components ---
  { name: "admin : gestionnaire d'événement dans un Server Component (erreur 500)", file: "src/app/(admin)/admin/photos/page.tsx", find: 'aria-label="URL publique de la photo"', replace: 'aria-label="URL publique de la photo"\n              onFocus={() => undefined}', tests: ["src/test/architecture.test.ts"] },
  // --- Langues (routage, traduction automatique, SEO multilingue) ---
  { name: "langues : robots redirigés selon la langue (Googlebot n'indexerait que l'anglais)", file: "src/lib/i18n/routing.ts", find: "entering && !BOT.test(ua))", replace: "entering)", tests: [ROUTING] },
  { name: "langues : redirection en navigation interne (impossible de revenir au français)", file: "src/lib/i18n/routing.ts", find: "const entering = !isSameOrigin(req);", replace: "const entering = true;", tests: [ROUTING] },
  { name: "langues : /fr/… servi au lieu d'être redirigé (deux URL par page)", file: "src/lib/i18n/routing.ts", find: 'return { type: "redirect", location: `${rest}${search}`, status: 308 };', replace: 'return { type: "next" };', tests: [ROUTING] },
  { name: "langues : langue non publiée servie (français sous /en)", file: "src/lib/i18n/routing.ts", find: "if (!enabled.includes(locale)) return", replace: "if (false) return", tests: [ROUTING] },
  { name: "langues : cookie d'une langue non publiée suivi", file: "src/lib/i18n/routing.ts", find: "isLocale(req.cookie) && enabled.includes(req.cookie)", replace: "isLocale(req.cookie)", tests: [ROUTING] },
  { name: "langues : hreflang sans x-default", file: "src/config/i18n.ts", find: 'languages["x-default"] = localePath(DEFAULT_LOCALE, pathIn(path, DEFAULT_LOCALE));', replace: "", tests: [I18N] },
  { name: "langues : traduction qui présente l'ostéopathe comme médecin acceptée (règle 10)", file: "src/lib/i18n/validate.ts", find: "if (added.length > 0) {", replace: "if (false) {", tests: [TRANSLATE] },
  { name: "langues : « Dr Tchikaya » accepté dans une traduction (règle 10)", file: "src/lib/i18n/validate.ts", find: "if (hasTitleBeforeName(value, names) && !hasTitleBeforeName(text, names))", replace: "if (false)", tests: [TRANSLATE] },
  { name: "langues : adjectif « médico » compté comme un médecin (traduction bloquée)", file: "src/lib/i18n/rules.ts", find: "|(?<=(?<!\\\\p{L})(?:${PT_DETERMINERS})\\\\s+)médic[oa]s?", replace: "|médic[oa]s?", tests: ["src/lib/i18n/rules.test.ts"] },
  { name: "langues : traduction acceptée avec des balises perdues", file: "src/lib/i18n/validate.ts", find: "if (tagsOf(value).join() !== tagsOf(text).join())", replace: "if (false)", tests: [TRANSLATE] },
  { name: "langues : avis traduit sans la mention « traduit »", file: "src/lib/i18n/localize-content.ts", find: "{ ...r, text, translated: true as const }", replace: "{ ...r, text }", tests: [LOCALIZE] },
  { name: "langues : mention « traduit » absente de l'avis affiché", file: "src/components/sections/reviews.tsx", find: "{review.translated && <> · {copy.reviews.translated}</>}", replace: "", tests: [LOCALIZED] },
  { name: "langues : lien Doctena laissé dans la langue de Notion", file: "src/lib/i18n/localize-content.ts", find: "  parts[1] = lang;", replace: "", tests: [LOCALIZE] },
  { name: "langues : luxembourgeois envoyé vers une page Doctena inexistante", file: "src/config/i18n.ts", find: 'englishName: "Luxembourgish", bookingLang: "fr"', replace: 'englishName: "Luxembourgish", bookingLang: "lb"', tests: [LOCALIZE] },
  { name: "langues : liens internes du corps des pages restés en français", file: "src/lib/i18n/localize-content.ts", find: 'href: localePath(locale, t.href)', replace: "href: t.href", tests: [LOCALIZE] },
  { name: "langues : lien des mentions légales resté en français", file: "src/components/layout/site-footer.tsx", find: '<Link href={localePath(locale, "/mentions-legales")}', replace: '<Link href="/mentions-legales"', tests: [LOCALIZED] },
  { name: "langues : pages juridiques sans la mention « la version française fait foi »", file: "src/app/[locale]/mentions-legales/page.tsx", find: "{t.translationNote && <p", replace: "{false && <p", tests: [PAGES] },
  { name: "langues : <html lang> figé en français", file: "src/app/[locale]/layout.tsx", find: "<html lang={LOCALE_META[c.locale].htmlLang}", replace: '<html lang="fr-LU"', tests: [LAYOUT_ROOT] },
  { name: "langues : slug « en » accepté (masqué par la langue)", file: "src/config/site.ts", find: "  ...LOCALES, // préfixes de langue", replace: "  // préfixes de langue", tests: ["src/config/site.test.ts"] },
  // --- Slugs traduits figés (Vercel Blob) ---
  { name: "slugs : le plus récent de deux enregistrements retenu (adresse instable)", file: "src/lib/i18n/slugs.ts", find: "a.createdAt - b.createdAt", replace: "b.createdAt - a.createdAt", tests: ["src/lib/i18n/slugs.test.ts"] },
  { name: "slugs : ancienne adresse en 404 au lieu d'une redirection", file: "src/app/[locale]/[slug]/page.tsx", find: "if (moved) permanentRedirect(moved);", replace: "", tests: [PAGES] },
  { name: "slugs : liens du corps des pages vers l'ancien slug", file: "src/lib/i18n/localize-content.ts", find: "const to = target.get(path!);", replace: "const to = undefined as string | undefined;", tests: [LOCALIZE] },
  { name: "LanguageSwitcher : clic extérieur sans effet", file: "src/components/layout/language-switcher.tsx", find: "details.open && !details.contains(e.target as Node)", replace: "false", tests: ["src/components/layout/language-switcher.test.tsx"] },
  { name: "LanguageSwitcher : Échap sans effet", file: "src/components/layout/language-switcher.tsx", find: 'e.key !== "Escape" || ', replace: "true || ", tests: ["src/components/layout/language-switcher.test.tsx"] },
  { name: "LanguageSwitcher : Échap atteint aussi le menu mobile", file: "src/components/layout/language-switcher.tsx", find: "e.stopImmediatePropagation();", replace: "", tests: ["src/components/layout/language-switcher.test.tsx"] },
  { name: "LanguageSwitcher : toutes les langues cochées", file: "src/components/layout/language-switcher.tsx", find: "{option.locale === current && <Check", replace: "{true && <Check", tests: ["src/components/layout/language-switcher.test.tsx"] },
  { name: "slugs : sélecteur de langue vers le slug de la langue courante", file: "src/components/layout/language-switcher.tsx", find: "(page?.[locale] ? `/${page[locale]}` : path)", replace: "path", tests: ["src/components/layout/language-switcher.test.tsx"] },
  // --- Suivi Vercel Blob (workflow blob-usage.yml) ---
  { name: "blob : seuil relevé les jours de build", file: "src/lib/monitoring/blob-usage.ts", find: "over: day.total > DAILY_LIMIT }", replace: "over: day.total > (deployments > 0 ? 80 : DAILY_LIMIT) }", tests: ["src/lib/monitoring/blob-usage.test.ts"] },
  { name: "blob : autres services comptés", file: "src/lib/monitoring/blob-usage.ts", find: "const advanced = row.ServiceName === BLOB_ADVANCED_SERVICE;", replace: "const advanced = true;", tests: ["src/lib/monitoring/blob-usage.test.ts"] },
  // Contenu et traductions dans le dépôt (issue #52).
  { name: "dépôt : texte non traduit affiché vide (au lieu du français)", file: "src/lib/i18n/localize.ts", find: "if (translated !== undefined) (groups[group] ??= {})[key] = translated;", replace: '(groups[group] ??= {})[key] = translated ?? "";', tests: ["src/lib/i18n/localize.test.ts"] },
  { name: "dépôt : traductions jamais appliquées (français sous chaque langue)", file: "src/lib/content/get-site-content.ts", find: "return applySlugs(localizeContent(content, locale as TranslatedLocale), slugMap, locale);", replace: "return applySlugs(content, slugMap, locale);", tests: ["src/lib/content/get-site-content.test.ts"] },
  { name: "dépôt : page Doctena française non forcée sous /fr", file: "src/lib/content/get-site-content.ts", find: "const french = localizeBookings(content, DEFAULT_LOCALE);", replace: "const french = content;", tests: ["src/lib/content/get-site-content.test.ts"] },
  { name: "dépôt : slug d'une page nouvelle vide (au lieu du slug français)", file: "src/lib/i18n/slugs.ts", find: "(currentSlug(records, page, l)?.slug ?? page.frSlug)", replace: '(currentSlug(records, page, l)?.slug ?? "")', tests: ["src/lib/i18n/slugs.test.ts"] },
  { name: "dépôt : deux pages avec le même slug traduit acceptées", file: "src/lib/i18n/slugs.ts", find: "if (previous && previous !== r.pageKey)", replace: "if (false)", tests: ["src/lib/i18n/slugs.test.ts"] },
  { name: "dépôt : slug traduit égal à une route du site accepté", file: "src/lib/i18n/slugs.ts", find: "if (reserved.has(r.slug))", replace: "if (false)", tests: ["src/lib/i18n/slugs.test.ts"] },
  { name: "dépôt : texte manquant dans une seule langue non signalé", file: "src/lib/i18n/todo.ts", find: "if (missing.length === 0) continue;", replace: "if (missing.length < 4) continue;", tests: ["src/lib/i18n/todo.test.ts"] },
  { name: "dépôt : ancienne version du champ non donnée au traducteur", file: "src/lib/i18n/todo.ts", find: "if (old !== undefined && old !== fr) {", replace: "if (false) {", tests: ["src/lib/i18n/todo.test.ts"] },
  { name: "dépôt : nettoyage qui garde les traductions inutilisées", file: "src/lib/i18n/todo.ts", find: "      .filter(([fr]) => used.has(fr))\n", replace: "", tests: ["src/lib/i18n/todo.test.ts"] },
  { name: "dépôt : page publiée sans slug traduit non signalée", file: "src/lib/i18n/todo.ts", find: "return missing.length === 0 ? [] : [{ ...page, title: m.title, missing }];", replace: "return [];", tests: ["src/lib/i18n/todo.test.ts"] },
  { name: "dépôt : ajout dans Notion (absent de l'instantané) non signalé", file: "src/lib/content/drift.ts", find: "new Set([...Object.keys(snapshot), ...Object.keys(live)])", replace: "new Set(Object.keys(snapshot))", tests: ["src/lib/content/drift.test.ts"] },
  { name: "dépôt : /llms.txt exécuté à chaque visite (plus statique)", file: "src/app/llms.txt/route.ts", find: 'export const dynamic = "force-static";', replace: "", tests: ["src/app/routes-and-images.test.tsx"] },
  { name: "dépôt : instantané dont l'ordre des clés dépend de Notion (diffs illisibles)", file: "src/lib/content/snapshot-file.ts", find: "      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));", replace: "      ;", tests: ["src/lib/content/snapshot-file.test.ts"] },
];

const filter = process.argv[2] ?? "";
const selected = MUTANTS.filter((m) => m.name.includes(filter));

type Outcome = "passed" | "failed" | "error" | "timeout";
type Result = { outcome: Outcome; detail: string };

const ROOT = process.cwd();
const TIMEOUT_MS = 180_000;
/** Copiés dans chaque espace de travail : tout sauf les dépendances (liées), l'historique et les sorties. */
const SKIPPED = new Set(["node_modules", ".git", ".next", "coverage", "test-results", "playwright-report", ".stryker-tmp"]);

/** Copie du dossier de travail où un worker peut muter des fichiers sans toucher au dépôt. */
function createWorkspace(base: string, index: number): string {
  const dir = join(base, `w${index}`);
  cpSync(ROOT, dir, {
    recursive: true,
    filter: (source) => {
      const rel = relative(ROOT, source);
      return rel === "" || !SKIPPED.has(rel.split(sep)[0]!);
    },
  });
  symlinkSync(join(ROOT, "node_modules"), join(dir, "node_modules"), "dir");
  return dir;
}

/** Contrôle de départ : vitest en ligne de commande (rapport JSON), exactement comme `npx vitest run`. */
async function runBaseline(tests: string[]): Promise<Result> {
  const dir = mkdtempSync(join(tmpdir(), "mutants-"));
  const report = join(dir, "vitest.json");
  try {
    // --no-cache : les espaces de travail partagent node_modules, donc le cache de vitest.
    const child = spawn("npx", ["vitest", "run", "--no-cache", "--reporter=json", `--outputFile=${report}`, ...tests], {
      cwd: ROOT,
      stdio: "ignore",
    });
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGKILL");
    }, TIMEOUT_MS);
    const failure = await new Promise<Error | null>((resolve) => {
      child.on("error", resolve);
      child.on("close", () => resolve(null));
    });
    clearTimeout(timer);
    if (timedOut || failure) return { outcome: "timeout", detail: String(failure ?? "SIGKILL (délai de 3 min)") };
    const result = JSON.parse(readFileSync(report, "utf8")) as {
      numFailedTests: number;
      numFailedTestSuites: number;
      testResults: Array<{ name: string; message?: string }>;
    };
    if (result.numFailedTests > 0) return { outcome: "failed", detail: `${result.numFailedTests} test(s) en échec` };
    if (result.numFailedTestSuites > 0) {
      const messages = result.testResults.filter((r) => r.message).map((r) => `${r.name} : ${r.message!.split("\n")[0]}`);
      return { outcome: "error", detail: messages.join(" ; ") };
    }
    return { outcome: "passed", detail: "" };
  } catch (error) {
    return { outcome: "error", detail: `rapport vitest illisible (${String(error)})` };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** Instance de vitest gardée ouverte pour un espace de travail (sa propre config, ses propres fichiers). */
async function openVitest(cwd: string): Promise<Vitest> {
  (process.env as Record<string, string | undefined>).NODE_ENV ??= "test"; // posé par la ligne de commande de vitest ; sans lui, next/image refuse les URL des tests
  const { createVitest } = await import("vitest/node");
  return createVitest({ root: cwd, config: join(cwd, "vitest.config.mts"), watch: false, cache: false, reporters: [] });
}

/** Lance des fichiers de test dans une instance ouverte : « failed » seulement si au moins un test échoue. */
async function runTests(vitest: Vitest, cwd: string, tests: string[]): Promise<Result> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<"timeout">((resolve) => (timer = setTimeout(() => resolve("timeout"), TIMEOUT_MS)));
  try {
    const files = tests.map((t) => join(cwd, t));
    const result = await Promise.race([vitest.runTestFiles(files), timeout]);
    if (result === "timeout") return { outcome: "timeout", detail: "délai de 3 min" };
    // `testModules` cumule les fichiers des lancements précédents de l'instance : ne garder que ceux demandés.
    const run = { ...result, testModules: result.testModules.filter((m) => files.includes(m.moduleId)) };
    const failed = run.testModules.flatMap((m) => [...m.children.allTests()]).filter((t) => t.result().state === "failed");
    if (failed.length > 0) return { outcome: "failed", detail: `${failed.length} test(s) en échec` };
    const broken = run.testModules.filter((m) => m.errors().length > 0 || m.state() === "failed");
    if (broken.length > 0 || run.unhandledErrors.length > 0 || run.testModules.length !== tests.length) {
      const messages = broken.map((m) => `${relative(cwd, m.moduleId)} : ${String(m.errors()[0]?.message).split("\n")[0]}`);
      if (run.testModules.length !== tests.length) messages.push(`${run.testModules.length}/${tests.length} fichiers de test lancés`);
      if (run.unhandledErrors.length > 0) messages.push(`${run.unhandledErrors.length} erreur(s) non gérée(s)`);
      return { outcome: "error", detail: messages.join(" ; ") };
    }
    return { outcome: "passed", detail: "" };
  } catch (error) {
    return { outcome: "error", detail: String(error) };
  } finally {
    clearTimeout(timer);
  }
}

type Request = { kind: "mutant"; index: number } | { kind: "exit" };

/** Processus enfant : une instance de vitest ouverte dans sa copie (dossier courant), une demande à la fois. */
async function serveWorker() {
  const cwd = process.cwd();
  const vitest = await openVitest(cwd);
  process.on("message", async (request: Request) => {
    if (request.kind === "exit") process.exit(0);
    const mutant = MUTANTS[request.index]!;
    const file = join(cwd, mutant.file);
    const source = readFileSync(file, "utf8");
    writeFileSync(file, source.replace(mutant.find, () => mutant.replace));
    vitest.invalidateFile(file);
    const result = await runTests(vitest, cwd, mutant.tests);
    writeFileSync(file, source);
    vitest.invalidateFile(file);
    if (process.env.MUTANT_VERIFY === "1" && result.outcome !== "timeout") {
      const after = await runTests(vitest, cwd, mutant.tests);
      if (after.outcome !== "passed") return process.send!({ outcome: "error", detail: `copie restaurée en échec (${after.outcome} ${after.detail}) : mutation restée en mémoire ?` } satisfies Result);
    }
    process.send!(result);
  });
  process.send!({ outcome: "passed", detail: "prêt" } satisfies Result);
}

/** Côté parent : envoie une demande à un worker et attend sa réponse (erreur si le processus s'arrête avant). */
function ask(child: ChildProcess, request?: Request): Promise<Result> {
  return new Promise((resolve) => {
    const onMessage = (result: Result) => (child.off("exit", onExit), resolve(result));
    const onExit = (code: number | null) => (child.off("message", onMessage), resolve({ outcome: "error", detail: `worker arrêté (code ${code})` }));
    child.once("message", onMessage);
    child.once("exit", onExit);
    if (request) child.send(request);
  });
}

async function main() {
  // Chaque extrait doit exister une seule fois, sinon la mutation ne casse pas ce qu'on croit.
  for (const mutant of selected) {
    const occurrences = readFileSync(mutant.file, "utf8").split(mutant.find).length - 1;
    if (occurrences !== 1) {
      console.error(`✗ ${mutant.name} : extrait trouvé ${occurrences} fois dans ${mutant.file} (attendu : 1)`);
      process.exit(2);
    }
  }

  // La suite doit passer sans mutation, sinon « tué » ne veut rien dire. Lancée en même temps que les mutants (le
  // verdict attend les deux) : elle ne retarde plus le premier mutant.
  const baseline = runBaseline([...new Set(selected.flatMap((m) => m.tests))]);

  const jobs = Math.max(1, Math.min(selected.length, Number(process.env.MUTANT_JOBS) || Math.min(4, availableParallelism())));
  const base = mkdtempSync(join(tmpdir(), "mutants-ws-"));
  const children: ChildProcess[] = [];
  const cleanup = () => (children.forEach((c) => c.kill("SIGKILL")), rmSync(base, { recursive: true, force: true }));
  for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => (cleanup(), process.exit(130)));

  const survivors: string[] = [];
  const invalid: string[] = [];
  const broken: string[] = [];
  let next = 0;
  async function worker(index: number) {
    const workspace = createWorkspace(base, index);
    const child = fork(process.argv[1]!, [], { cwd: workspace, env: { ...process.env, MUTANT_WORKER: "1" }, stdio: ["ignore", "ignore", "inherit", "ipc"] });
    children.push(child);
    const ready = await ask(child);
    if (ready.outcome !== "passed") return void broken.push(`worker ${index} : ${ready.detail}`);
    while (next < selected.length) {
      const mutant = selected[next++]!;
      const { outcome, detail } = await ask(child, { kind: "mutant", index: MUTANTS.indexOf(mutant) });
      if (outcome === "failed") console.log(`✓ tué      ${mutant.name}`);
      else if (outcome === "passed") {
        console.log(`✗ SURVIVANT ${mutant.name}`);
        survivors.push(mutant.name);
      } else {
        console.log(`! ${outcome === "timeout" ? "DÉLAI" : "ERREUR"}    ${mutant.name} : ${detail}`);
        invalid.push(mutant.name);
        if (outcome === "timeout" || child.exitCode !== null) return void child.kill("SIGKILL"); // les autres prennent la suite
      }
    }
    child.send({ kind: "exit" } satisfies Request);
  }
  let check: Result;
  try {
    await Promise.all(Array.from({ length: jobs }, (_, i) => worker(i)));
    check = await baseline;
  } finally {
    cleanup();
  }
  if (check.outcome !== "passed") {
    console.error(`La suite échoue sans mutation (${check.outcome}) : ${check.detail}\nRelancer : npx vitest run`);
    process.exit(2);
  }
  if (broken.length > 0) {
    console.error(`Worker non démarré :\n- ${broken.join("\n- ")}`);
    process.exit(2);
  }

  const killed = selected.length - survivors.length - invalid.length;
  console.log(`\n${killed}/${selected.length} mutants tués (${jobs} en parallèle).`);
  if (invalid.length > 0) {
    console.error(`Mutants invalides (les tests n'ont pas pu s'exécuter : corriger la mutation) :\n- ${invalid.join("\n- ")}`);
  }
  if (survivors.length > 0) {
    console.error(`Survivants (tests manquants ou trop faibles) :\n- ${survivors.join("\n- ")}`);
  }
  if (invalid.length > 0 || survivors.length > 0) process.exit(1);
  // Pas d'attente de la sortie des workers (déjà priés de s'arrêter) : `cleanup` les a tués.
  process.exit(0);
}

void (process.env.MUTANT_WORKER === "1" ? serveWorker() : main());
