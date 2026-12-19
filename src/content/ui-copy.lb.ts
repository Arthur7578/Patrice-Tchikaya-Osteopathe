import { joinPlaces, type Places } from "./places";
import type { UiCopy } from "./ui-copy";

const all = (p: Places) => joinPlaces(p, "an");
const any = (p: Places) => joinPlaces(p, "oder");

/**
 * Textes d'interface en luxembourgeois, traduits de COPY_FR (ui-copy.ts) : mêmes clés, même sens.
 * Relecture par une personne de langue maternelle luxembourgeoise recommandée (voir docs/DECISIONS.md).
 */
export const COPY_LB: UiCopy = {
  skipLink: "Op den Inhalt sprangen",
  home: "Startsäit",
  nav: { about: "Presentatioun", motifs: "Beschwerden", faq: "FAQ", infos: "Zougang & Präisser" },
  navLabel: "Haaptnavigatioun",
  ratingOn: "op",
  googleMaps: "Google Maps",
  starRating: (value) => `Bewäertung: ${value} vu 5`,
  cta: {
    book: "Online e Rendez-vous huelen",
    bookShort: "Rendez-vous",
    bookMobile: "Rendez-vous huelen",
    call: (phone) => `${phone} uruffen`,
    callCabinet: (phone) => `De Cabinet um ${phone} uruffen`,
    callChoose: "E Cabinet uruffen",
    callSheetTitle: "Wéi ee Cabinet wëllt Dir uruffen?",
    callSheetClose: "Zoumaachen",
    bookAt: (place) => `Rendez-vous zu ${place}`,
  },
  hero: {
    location: (places) => `${places.length > 1 ? "Cabineten" : "Cabinet"} zu ${all(places)}`,
    points: {
      ordonnance: "Ouni Ordonnance",
      duree: (duration) => `Sëtzung vun ${duration}`,
      mutuelle: "Rechnung fir Är Mutuelle",
      tarif: (price) => `Präis: ${price}`,
      confirmation: "Confirmatioun per E-Mail",
    },
    cardTitle: (minutes) => `Konsultatioun ${minutes} Min.`,
    cardSubtitle: "Op Rendez-vous · ouni Ordonnance",
  },
  about: { eyebrow: "Presentatioun", training: "Formatioun" },
  motifs: {
    eyebrow: "Konsultatiounsgrënn",
    title: (places) => `Firwat bei en Osteopath zu ${all(places)}?`,
    intro: (places) =>
      `${places.length > 1 ? "An de Cabineten" : "Am Cabinet"} zu ${all(places)} fänkt all Sëtzung mat engem komplette Bilan un, fir d'Ursaach vum Péng ze behandelen an net nëmmen de Symptom.`,
    helpLine: "Dir sidd net sécher, ob et fir Iech dat Richtegt ass? Rufft de Cabinet un:",
    discover: (title) => `Méi gewuer ginn: ${title}`,
  },
  motifPage: {
    breadcrumb: "Navigatiounswee",
    home: "Startsäit",
    h1: (title, places) => `${title} zu ${all(places)}`,
    ctaTitle: (places) => (places.length > 1 ? `Konsultatioun zu ${any(places)}` : `Konsultatioun am Cabinet zu ${all(places)}`),
    ctaText: (duration) =>
      `Sëtzung vun ${duration}, ouni Ordonnance. Reservéiert online, oder rufft de Cabinet un, wann Dir virdrun eng Fro hutt.`,
    related: "Och interessant",
  },
  reviews: {
    eyebrow: "Patientebewäertungen",
    title: "Wat d'Patiente soen",
    source: "Google-Bewäertungen",
    ratingLabel: "Bewäertung",
    ratingCount: (count) => (count === 1 ? "1 Bewäertung" : `${count} Bewäertungen`),
    listLabel: "Patientebewäertungen",
    seeAll: "All d'Bewäertungen op Google",
    leaveReview: "Eng Bewäertung schreiwen",
    seeAllAt: (place) => `Google-Bewäertunge kucken (${place})`,
    leaveReviewAt: (place) => `Eng Bewäertung schreiwen (${place})`,
    translated: "Iwwersat",
  },
  faq: {
    eyebrow: "FAQ",
    title: "Heefeg Froen iwwer d'Osteopathie",
    more: (n) => (n === 1 ? "Déi nächst Fro weisen" : `Déi ${n} aner Froe weisen`),
    helpTitle: "Dir fannt Är Äntwert net?",
    helpText: "Rufft de Cabinet un, mir äntwerten Iech gären.",
  },
  infos: {
    eyebrow: "Praktesch Informatiounen",
    title: "Praktesch Informatiounen, Zougang & Präisser",
    labels: {
      address: "Adress", phone: "Telefon", phoneOffice: "Cabinet:", phoneMobile: "Handy:", duration: "Dauer", price: "Präis", payment: "Bezuelen",
      reimbursement: "Remboursement", hours: "Ëffnungszäiten", languages: "Sproochen",
      train: "Zuch", bus: "Bus", parking: "Parking", accessibility: "Accessibilitéit",
    },
    transportTitle: "Wéi kommen ech an de Cabinet",
    moreTitle: "Gutt ze wëssen",
    callShort: "Uruffen",
    directions: "Wee",
    paymentLink: "Wéi bezuelen ech mat Wero",
    bookingTitle: "Är Sëtzung online reservéieren",
    bookingText: "Wielt en Termin: d'Confirmatioun kritt Dir per E-Mail.",
    bookingFallback: "Den Agenda an engem neien Tab opmaachen",
    bookingExternalText: "Kuckt déi fräi Terminer a reservéiert Är Sëtzung am Online-Agenda vum Cabinet.",
    locationsIntro: (count: number) => `${count} Cabineten, déiselwecht Sëtzungen an deeselwechte Präis: Wielt deen, deen fir Iech am prakteschsten ass.`,
    chooseLabel: "E Cabinet wielen",
    sharedTitle: (count: number) => (count === 2 ? "An deenen zwee Cabineten" : "An alle Cabineten"),
    mobileFallback: "Handy, wann de Cabinet net äntwert:",
    locate: "Wéi ee Cabinet ass am nootsten?",
    locating: "Är Positioun gëtt gesicht…",
    nearest: "Am nootsten",
    distance: "{km} km ewech",
    distanceNote: "Loftlinn vun Ärer Positioun aus.",
    locateError: "Positioun net disponibel: Fannt Äre Cabinet op der Kaart uewen.",
    locatePrivacy: "Är Positioun bleift op Ärem Apparat: Si gëtt néierens higeschéckt.",
    mobileLabel: "Handy",
    mobileHint: "Wann de Cabinet net äntwert, direkt Nummer vum Osteopath.",
    streetMapAlt: (place: string) => `Stadplang ronderëm de Cabinet zu ${place}`,
    mapCredit: "© OpenStreetMap-Mataarbechter",
  },
  bookingInline: {
    loading: "Den Agenda gëtt gelueden…",
    failed: "Den Agenda konnt hei net geluede ginn.",
    open: "De Reservatiounsagenda opmaachen",
  },
  payment: {
    metaTitle: "Är Sëtzung mat Wero bezuelen",
    metaDescription: (places) =>
      `Är Osteopathie-Sëtzung zu ${all(places)} mat Wero bezuelen: d'Etappen, firwat et sécher ass a wat Dir maache kënnt, wann Dir nach kee Wero hutt.`,
    step: (n) => `Etapp ${n}: `,
  },
  articles: {
    metaTitle: "All d'Artikelen",
    metaDescription: (places) =>
      `All d'Artikele ${places.length > 1 ? "vun den Osteopathie-Cabineten" : "vum Osteopathie-Cabinet"} zu ${all(places)}: Konsultatiounsgrënn a praktesch Informatiounen, fir Är Sëtzung virzebereeden.`,
    title: "All d'Artikelen",
    intro: (places) => `D'Konsultatiounsgrënn an déi praktesch Informatioune ${places.length > 1 ? "vun den Osteopathie-Cabineten" : "vum Osteopathie-Cabinet"} zu ${all(places)}, alles op enger Plaz.`,
  },
  locationName: (place: string) => `Cabinet zu ${place}`,
  footer: {
    cabinet: "Cabinet",
    cabinets: "Cabineten",
    links: "Linken",
    googleProfile: "Google-Profil",
    legal: "Impressum",
    privacy: "Dateschutz",
    payment: "Är Sëtzung bezuelen",
    articles: "All d'Artikelen",
    cookies: "Cookien astellen",
  },
  cookies: {
    label: "Zoustëmmung zu de Cookien",
    text: "Dës Websäit benotzt Cookien fir d'Publikumsmoossung (Google Tag Manager) nëmme mat Ärer Zoustëmmung. Dir kënnt Är Meenung zu all Moment iwwer de Link „Cookien astellen“ ënnen op der Säit änneren.",
    refuse: "Refuséieren",
    accept: "Akzeptéieren",
  },
  notFound: {
    title: "Säit net fonnt",
    text: "D'Säit, déi Dir sicht, gëtt et net oder net méi. Dir kënnt op d'Startsäit zréckgoen oder direkt e Rendez-vous huelen.",
  },
  ogImage: { tagline: (places) => `Osteopath zu ${all(places)} – Rendez-vous online` },
  backToHome: "Zréck op d'Startsäit",
  menu: { open: "Menü opmaachen", close: "Menü zoumaachen", label: "Haaptmenü" },
  llms: {
    practical: "Praktesch Informatiounen",
    motifs: "Konsultatiounsgrënn",
    guides: "Informatiounssäiten",
    faq: "Heefeg Froen",
    pages: "Säite vun der Websäit",
    booking: "Rendez-vous online",
    home: "Startsäit",
  },
  newTab: "(neien Tab)",
  languages: { label: "Sprooch vun der Websäit" },
  legalNotice: {
    title: "Impressum",
    metaDescription: (name, title, places) => `Impressum vun der Websäit vum ${name}, ${title} zu ${all(places)}.`,
    publisher: "Editeur vun der Websäit",
    phone: "Telefon:",
    email: "E-Mail:",
    regulated: "Reglementéierte Beruff",
    regulatedText: (name) =>
      `D'Osteopathie ass am Groussherzogtum Lëtzebuerg e reglementéierte Gesondheetsberuff. Si steet op der Lëscht vun de Gesondheetsberuffer, déi duerch dat geännert Gesetz vum 26. Mäerz 1992 iwwer d'Ausübung an d'Opwäertung vu bestëmmte Gesondheetsberuffer festgeluecht ass (derbäigesat duerch d'Gesetz vum 21. August 2018). ${name} schafft mat enger Autorisatioun, déi de lëtzebuergesche Gesondheetsminister ausgestallt huet, a steet am Beruffsregister vun dësem Ministère.`,
    authorization: "Nummer vun der Autorisatioun:",
    education: "Schoul a Joer vum Diplom:",
    vat: "TVA- / Immatrikulatiounsnummer:",
    hosting: "Hosting",
    hostingText: "Dës Websäit gëtt vu Vercel Inc. gehost — Adress a juristesch Informatiounen op",
    credits: "Credits",
    creditsText: (name) => `Konzeptioun an Entwécklung: ${name}. Fotoen: all Rechter reservéiert`,
    translationNote: "Iwwersetzung vun der franséischer Versioun; am Zweiwelsfall ass déi franséisch Versioun bindend.",
  },
  privacy: {
    title: "Dateschutz",
    metaDescription: (name, title, places) => `Dateschutzerklärung vun der Websäit vum ${name}, ${title} zu ${all(places)}.`,
    collected: "Donnéeën, déi dës Websäit sammelt",
    collectedText: "Dës Websäit huet kee Formulaire. Si setzt keng Cookien ouni Är ausdrécklech Zoustëmmung.",
    gtm: "Google Tag Manager (mat Ärer Zoustëmmung)",
    gtmText:
      "Dës Websäit benotzt Google Tag Manager, deen nëmme gelueden gëtt, wann Dir en iwwer de Banner bei Ärem éischte Besuch akzeptéiert. Soulaang Dir net zougestëmmt hutt (oder wann Dir refuséiert), gëtt keen Cookie vun dësem Tool gesat a keen dozougehéierege Script gelueden.",
    gtmChoice: "Dir kënnt Är Wiel zu all Moment iwwer de Link „Cookien astellen“ ënnen op der Säit änneren; en mécht de Banner fir d'Zoustëmmung nees op.",
    booking: "Rendez-vous online",
    bookingText:
      "D'Rendez-vousen ginn iwwer en externe Service fir online Reservatiounen geholl, deen nëmmen op Är Initiativ gelueden gëtt (mat der Maus driwwer goen, klicken oder no beim Agenda scrollen). D'Donnéeën, déi Dir fir eng Reservatioun agitt (Numm, E-Mail, Telefon), ginn direkt vun dësem Service veraarbecht, no senger eegener Dateschutzerklärung. Dës Websäit huet keen Zougang zu dësen Donnéeën.",
    bookingExternalText: (host: string) =>
      `D'Rendez-vousen ginn iwwer en externe Service fir online Reservatiounen geholl (${host}). D'Reservatiounsknäppercher maachen seng Reservatiounssäit op: keen vu senge Skripter gëtt op dëser Websäit gelueden. D'Donnéeën, déi Dir fir eng Reservatioun agitt, ginn direkt vun dësem Service veraarbecht, no senger eegener Dateschutzerklärung. Dës Websäit huet keen Zougang zu dësen Donnéeën.`,
    audience: "Publikumsmoossung ouni Cookien",
    audienceText:
      "Wann zousätzlech eng Publikumsmoossung vu Vercel aktivéiert ass, fonctionnéiert se ouni Cookien an ouni identifizéierbar perséinlech Donnéeën, nëmme fir statistesch Zwecker. Si zielt och d'Klicken op d'Knäppercher fir e Rendez-vous, nëmme mat der Plaz vum Knäppchen (Kappzeil, Startsäit, FAQ…), fir ze wëssen, wéi eng nëtzlech sinn.",
    rights: "Är Rechter",
    rightsText: (name, phone) =>
      `No der Datenschutz-Grondveruerdnung (DSGVO) hutt Dir d'Recht op Zougang, Korrektur, Läschen an Oppositioun wat Är perséinlech Donnéeën ugeet. Fir all Fro erreecht Dir ${name} um ${phone}.`,
    authority: "Zoustänneg Kontrollautoritéit zu Lëtzebuerg: Commission nationale pour la protection des données (CNPD).",
  },
  meta: {
    homeTitle: (places, name) =>
      places.length > 1 ? `Osteopath zu ${all(places)} | ${name}` : `Osteopath zu ${all(places)} – ${name}, D.O.`,
    homeDescription: (places, duration) =>
      `${places.length > 1 ? "Osteopathie-Cabineten" : "Osteopathie-Cabinet"} zu ${all(places)} (Lëtzebuerg): Réck, Nacken, Gelenker, Sport an Aarbecht. Sëtzung vun ${duration}. Rendez-vous online.`,
    titleTemplate: (name) => `%s | ${name}, Osteopath`,
    motifLocal: (places) => `Osteopath zu ${all(places)}, ouni Ordonnance.`,
    imageAlt: (name, title, places) => `${name}, ${title} zu ${all(places)}`,
    websiteName: (name, places) => `${name} – Osteopath zu ${all(places)}`,
    knowsAbout: { osteopathy: "Osteopathie", msd: "Muskel- a Skelettbeschwerden", handball: "Handball" },
  },
};
