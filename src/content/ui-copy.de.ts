import { joinPlaces, type Places } from "./places";
import type { UiCopy } from "./ui-copy";

const all = (p: Places) => joinPlaces(p, "und");
const any = (p: Places) => joinPlaces(p, "oder");

/** Textes d'interface en allemand, traduits de COPY_FR (ui-copy.ts) : mêmes clés, même sens. */
export const COPY_DE: UiCopy = {
  skipLink: "Zum Inhalt springen",
  home: "Startseite",
  nav: { about: "Vorstellung", motifs: "Beschwerden", faq: "FAQ", infos: "Anfahrt & Preise" },
  navLabel: "Hauptnavigation",
  ratingOn: "auf",
  googleMaps: "Google Maps",
  starRating: (value) => `Bewertung: ${value} von 5`,
  cta: {
    book: "Online einen Termin buchen",
    bookShort: "Termin buchen",
    bookMobile: "Termin buchen",
    call: (phone) => `${phone} anrufen`,
    callCabinet: (phone) => `Die Praxis unter ${phone} anrufen`,
    bookAt: (place) => `Termin in ${place} buchen`,
  },
  hero: {
    location: (places) => `${places.length > 1 ? "Praxen" : "Praxis"} in ${all(places)}`,
    points: {
      ordonnance: "Ohne Verordnung",
      duree: (duration) => `Sitzung von ${duration}`,
      mutuelle: "Rechnung für Ihre Zusatzversicherung",
      tarif: (price) => `Preis: ${price}`,
      confirmation: "Bestätigung per E-Mail",
    },
    cardTitle: (minutes) => `Behandlung ${minutes} Min.`,
    cardSubtitle: "Nach Terminvereinbarung · ohne Verordnung",
  },
  about: { eyebrow: "Vorstellung", training: "Ausbildung" },
  motifs: {
    eyebrow: "Behandlungsgründe",
    title: (places) => `Warum zum Osteopathen in ${all(places)}?`,
    intro: (places) =>
      `${places.length > 1 ? "In den Praxen" : "In der Praxis"} in ${all(places)} beginnt jede Sitzung mit einer gründlichen Untersuchung, um die Ursache der Schmerzen zu behandeln und nicht nur das Symptom.`,
    helpLine: "Sie sind unsicher, ob eine Behandlung für Sie infrage kommt? Rufen Sie die Praxis an:",
    discover: (title) => `Mehr erfahren: ${title}`,
  },
  motifPage: {
    breadcrumb: "Brotkrumennavigation",
    home: "Startseite",
    h1: (title, places) => `${title} in ${all(places)}`,
    ctaTitle: (places) => (places.length > 1 ? `Termin in ${any(places)}` : `Termin in der Praxis in ${all(places)}`),
    ctaText: (duration) =>
      `Sitzung von ${duration}, ohne Verordnung. Buchen Sie online oder rufen Sie die Praxis an, wenn Sie vorab eine Frage haben.`,
    related: "Weitere Artikel",
  },
  reviews: {
    eyebrow: "Patientenbewertungen",
    title: "Das sagen die Patienten",
    source: "Google-Bewertungen",
    ratingLabel: "Bewertung",
    ratingCount: (count) => (count === 1 ? "1 Bewertung" : `${count} Bewertungen`),
    listLabel: "Patientenbewertungen",
    seeAll: "Alle Bewertungen auf Google",
    leaveReview: "Bewertung schreiben",
    seeAllAt: (place) => `Google-Bewertungen ansehen (${place})`,
    leaveReviewAt: (place) => `Bewertung schreiben (${place})`,
    translated: "Übersetzt",
  },
  faq: {
    eyebrow: "FAQ",
    title: "Häufige Fragen zur Osteopathie",
    more: (n) => (n === 1 ? "Nächste Frage anzeigen" : `Die ${n} weiteren Fragen anzeigen`),
    helpTitle: "Sie finden Ihre Antwort nicht?",
    helpText: "Rufen Sie die Praxis an, wir helfen Ihnen gerne weiter.",
  },
  infos: {
    eyebrow: "Praktische Informationen",
    title: "Praktische Informationen, Anfahrt & Preise",
    labels: {
      address: "Adresse", phone: "Telefon", phoneOffice: "Praxis:", phoneMobile: "Mobil:", duration: "Dauer", price: "Preis", payment: "Bezahlung",
      reimbursement: "Erstattung", hours: "Öffnungszeiten", languages: "Sprachen",
      train: "Zug", bus: "Bus", parking: "Parken", accessibility: "Barrierefreiheit",
    },
    transportTitle: "Anfahrt zur Praxis",
    moreTitle: "Gut zu wissen",
    directions: "Route",
    map: "Auf Google Maps ansehen",
    paymentLink: "So bezahlen Sie mit Wero",
    bookingTitle: "Ihre Sitzung online buchen",
    bookingText: "Wählen Sie einen Termin: Die Bestätigung erhalten Sie per E-Mail.",
    bookingFallback: "Den Kalender in einem neuen Tab öffnen",
    bookingExternalText: "Sehen Sie die freien Termine ein und buchen Sie Ihre Sitzung im Online-Kalender der Praxis.",
    locationsIntro: (count: number) => `${count} Praxen, gleiche Behandlung und gleicher Preis: Wählen Sie die für Sie praktischste.`,
    chooseLabel: "Praxis wählen",
    chooseLink: "Adresse, Öffnungszeiten und Anfahrt",
    sharedTitle: (count: number) => (count === 2 ? "In beiden Praxen" : "In allen Praxen"),
    mobileFallback: "Mobil, falls die Praxis nicht erreichbar ist:",
  },
  bookingInline: {
    loading: "Kalender wird geladen…",
    failed: "Der Kalender konnte hier nicht geladen werden.",
    open: "Den Buchungskalender öffnen",
  },
  payment: {
    metaTitle: "Ihre Sitzung mit Wero bezahlen",
    metaDescription: (places) =>
      `Ihre Osteopathie-Sitzung in ${all(places)} mit Wero bezahlen: die Schritte, warum es sicher ist und was Sie tun können, wenn Sie Wero noch nicht haben.`,
    step: (n) => `Schritt ${n}: `,
  },
  articles: {
    metaTitle: "Alle Artikel",
    metaDescription: (places) =>
      `Alle Artikel ${places.length > 1 ? "der Osteopathie-Praxen" : "der Osteopathie-Praxis"} in ${all(places)}: Behandlungsgründe und praktische Informationen zur Vorbereitung Ihrer Sitzung.`,
    title: "Alle Artikel",
    intro: (places) => `Die Behandlungsgründe und praktischen Informationen ${places.length > 1 ? "der Osteopathie-Praxen" : "der Osteopathie-Praxis"} in ${all(places)} an einem Ort.`,
  },
  locationName: (place: string) => `Praxis ${place}`,
  footer: {
    cabinet: "Praxis",
    cabinets: "Praxen",
    links: "Links",
    googleProfile: "Google-Profil",
    legal: "Impressum",
    privacy: "Datenschutz",
    payment: "Ihre Sitzung bezahlen",
    articles: "Alle Artikel",
    cookies: "Cookie-Einstellungen",
  },
  cookies: {
    label: "Cookie-Einwilligung",
    text: "Diese Website verwendet Cookies zur Reichweitenmessung (Google Tag Manager) nur mit Ihrer Einwilligung. Sie können Ihre Entscheidung jederzeit über den Link „Cookie-Einstellungen“ unten auf der Seite ändern.",
    refuse: "Ablehnen",
    accept: "Akzeptieren",
  },
  notFound: {
    title: "Seite nicht gefunden",
    text: "Die gesuchte Seite existiert nicht oder nicht mehr. Sie können zur Startseite zurückkehren oder direkt einen Termin buchen.",
  },
  ogImage: { tagline: (places) => `Osteopath in ${all(places)} – Online-Terminbuchung` },
  backToHome: "Zurück zur Startseite",
  menu: { open: "Menü öffnen", close: "Menü schließen", label: "Hauptmenü" },
  llms: {
    practical: "Praktische Informationen",
    motifs: "Behandlungsgründe",
    guides: "Informationsseiten",
    faq: "Häufige Fragen",
    pages: "Seiten der Website",
    booking: "Online-Terminbuchung",
    home: "Startseite",
  },
  newTab: "(neuer Tab)",
  languages: { label: "Sprache der Website" },
  legalNotice: {
    title: "Impressum",
    metaDescription: (name, title, places) => `Impressum der Website von ${name}, ${title} in ${all(places)}.`,
    publisher: "Herausgeber der Website",
    phone: "Telefon:",
    email: "E-Mail:",
    regulated: "Reglementierter Beruf",
    regulatedText: (name) =>
      `Die Osteopathie ist im Großherzogtum Luxemburg ein reglementierter Gesundheitsberuf. Sie ist in der Liste der Gesundheitsberufe aufgeführt, die das geänderte Gesetz vom 26. März 1992 über die Ausübung und Aufwertung bestimmter Gesundheitsberufe festlegt (aufgenommen durch das Gesetz vom 21. August 2018). ${name} übt den Beruf mit einer vom luxemburgischen Gesundheitsminister erteilten Berufsausübungsgenehmigung aus und ist im Berufsregister dieses Ministeriums eingetragen.`,
    authorization: "Nummer der Berufsausübungsgenehmigung:",
    education: "Ausbildungsstätte und Abschlussjahr:",
    vat: "Umsatzsteuer- / Registernummer:",
    hosting: "Hosting",
    hostingText: "Diese Website wird von Vercel Inc. gehostet — Anschrift und rechtliche Informationen unter",
    credits: "Bildnachweis und Gestaltung",
    creditsText: (name) => `Konzeption und Entwicklung: ${name}. Fotos: alle Rechte vorbehalten`,
    translationNote: "Übersetzung der französischen Fassung, die im Zweifelsfall maßgeblich ist.",
  },
  privacy: {
    title: "Datenschutz",
    metaDescription: (name, title, places) => `Datenschutzerklärung der Website von ${name}, ${title} in ${all(places)}.`,
    collected: "Von dieser Website erhobene Daten",
    collectedText: "Diese Website enthält kein Formular. Sie setzt keine Cookies ohne Ihre ausdrückliche Einwilligung.",
    gtm: "Google Tag Manager (mit Ihrer Einwilligung)",
    gtmText:
      "Diese Website verwendet Google Tag Manager, der nur geladen wird, wenn Sie ihn über das bei Ihrem ersten Besuch angezeigte Banner akzeptieren. Solange Sie nicht eingewilligt haben (oder wenn Sie ablehnen), wird kein Cookie dieses Dienstes gesetzt und kein zugehöriges Skript geladen.",
    gtmChoice: "Sie können Ihre Entscheidung jederzeit über den Link „Cookie-Einstellungen“ unten auf der Seite ändern, der das Einwilligungsbanner erneut öffnet.",
    booking: "Online-Terminbuchung",
    bookingText:
      "Die Terminbuchung erfolgt über einen externen Online-Buchungsdienst, der nur auf Ihre Veranlassung geladen wird (Überfahren mit der Maus, Klick oder Annäherung an den Kalender). Die Daten, die Sie für die Buchung eingeben (Name, E-Mail, Telefon), werden direkt von diesem Dienst gemäß seiner eigenen Datenschutzerklärung verarbeitet. Diese Website hat keinen Zugriff auf diese Daten.",
    bookingExternalText: (host: string) =>
      `Die Terminbuchung erfolgt über einen externen Online-Buchungsdienst (${host}). Die Buchungsschaltflächen öffnen dessen Buchungsseite: Keines seiner Skripte wird auf dieser Website geladen. Die Daten, die Sie für die Buchung eingeben, werden direkt von diesem Dienst gemäß seiner eigenen Datenschutzerklärung verarbeitet. Diese Website hat keinen Zugriff auf diese Daten.`,
    audience: "Reichweitenmessung ohne Cookies",
    audienceText:
      "Falls zusätzlich eine Reichweitenmessung von Vercel aktiviert ist, funktioniert sie ohne Cookies und ohne identifizierbare personenbezogene Daten, ausschließlich zu statistischen Zwecken. Sie zählt auch die Klicks auf die Schaltflächen zur Terminbuchung, nur mit der Position der Schaltfläche (Kopfzeile, Startseite, FAQ…), um zu erkennen, welche nützlich sind.",
    rights: "Ihre Rechte",
    rightsText: (name, phone) =>
      `Gemäß der Datenschutz-Grundverordnung (DSGVO) haben Sie das Recht auf Auskunft, Berichtigung, Löschung und Widerspruch in Bezug auf Ihre personenbezogenen Daten. Bei Fragen erreichen Sie ${name} unter ${phone}.`,
    authority: "Zuständige Aufsichtsbehörde in Luxemburg: Commission nationale pour la protection des données (CNPD).",
  },
  meta: {
    homeTitle: (places, name) =>
      places.length > 1 ? `Osteopath in ${all(places)} | ${name}` : `Osteopath in ${all(places)} – ${name}, D.O.`,
    homeDescription: (places, duration) =>
      `${places.length > 1 ? "Osteopathie-Praxen" : "Osteopathie-Praxis"} in ${all(places)} (Luxemburg): Rücken, Nacken, Gelenke, Sport und Belastungen am Arbeitsplatz. Sitzung von ${duration}. Online-Terminbuchung.`,
    titleTemplate: (name, places) => `%s | ${name}, Osteopath in ${all(places)}`,
    motifLocal: (places) => `Osteopath in ${all(places)}, ohne Verordnung.`,
    imageAlt: (name, title, places) => `${name}, ${title} in ${all(places)}`,
    websiteName: (name, places) => `${name} – Osteopath in ${all(places)}`,
    knowsAbout: { osteopathy: "Osteopathie", msd: "Muskel-Skelett-Erkrankungen", handball: "Handball" },
  },
};
