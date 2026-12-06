import { joinPlaces, type Places } from "./places";
import type { UiCopy } from "./ui-copy";

const all = (p: Places) => joinPlaces(p, "and");
const any = (p: Places) => joinPlaces(p, "or");

/** Textes d'interface en anglais (britannique), traduits de COPY_FR (ui-copy.ts) : mêmes clés, même sens. */
export const COPY_EN: UiCopy = {
  skipLink: "Skip to content",
  home: "Home",
  nav: { about: "About", motifs: "Conditions", faq: "FAQ", infos: "Access & fees" },
  navLabel: "Main navigation",
  ratingOn: "on",
  googleMaps: "Google Maps",
  starRating: (value) => `Rating: ${value} out of 5`,
  cta: {
    book: "Book an appointment online",
    bookShort: "Book",
    bookMobile: "Book an appointment",
    call: (phone) => `Call ${phone}`,
    callCabinet: (phone) => `Call the practice on ${phone}`,
    bookAt: (place) => `Book in ${place}`,
  },
  hero: {
    location: (places) => `${places.length > 1 ? "Practices" : "Practice"} in ${all(places)}`,
    points: {
      ordonnance: "No prescription needed",
      duree: (duration) => `${duration} session`,
      mutuelle: "Invoice for your health insurance",
      tarif: (price) => `Fee: ${price}`,
      confirmation: "Email confirmation",
    },
    cardTitle: (minutes) => `${minutes}-minute consultation`,
    cardSubtitle: "By appointment · no prescription needed",
  },
  about: { eyebrow: "About", training: "Training" },
  motifs: {
    eyebrow: "Reasons to consult",
    title: (places) => `Why see an osteopath in ${all(places)}?`,
    intro: (places) =>
      `${places.length > 1 ? `At the practices in ${all(places)}` : `At the ${all(places)} practice`}, every session starts with a full assessment, to treat the cause of the pain and not just the symptom.`,
    helpLine: "Not sure about your situation? Call the practice:",
    discover: (title) => `Learn more: ${title}`,
  },
  motifPage: {
    breadcrumb: "Breadcrumb",
    home: "Home",
    h1: (title, places) => `${title} in ${all(places)}`,
    ctaTitle: (places) => (places.length > 1 ? `Book a session in ${any(places)}` : `Book a session at the ${all(places)} practice`),
    ctaText: (duration) =>
      `${duration} session, no prescription needed. Book online, or call the practice if you have a question before your visit.`,
    related: "Further reading",
  },
  reviews: {
    eyebrow: "Patient reviews",
    title: "What patients say",
    source: "Google reviews",
    ratingLabel: "Rating",
    ratingCount: (count) => (count === 1 ? "1 review" : `${count} reviews`),
    listLabel: "Patient reviews",
    seeAll: "See all reviews on Google",
    leaveReview: "Leave a review",
    seeAllAt: (place) => `See Google reviews (${place})`,
    leaveReviewAt: (place) => `Leave a review (${place})`,
    translated: "Translated",
  },
  faq: {
    eyebrow: "FAQ",
    title: "Frequently asked questions about osteopathy",
    more: (n) => (n === 1 ? "Show the next question" : `Show the ${n} other questions`),
    helpTitle: "Can't find your answer?",
    helpText: "Call the practice, we will be happy to help.",
  },
  infos: {
    eyebrow: "Practical information",
    title: "Practical information, access & fees",
    labels: {
      address: "Address", phone: "Phone", phoneOffice: "Practice:", phoneMobile: "Mobile:", duration: "Duration", price: "Fee", payment: "Payment",
      reimbursement: "Reimbursement", hours: "Opening hours", languages: "Languages",
      train: "Train", bus: "Bus", parking: "Parking", accessibility: "Accessibility",
    },
    transportTitle: "Getting to the practice",
    moreTitle: "Good to know",
    directions: "Directions",
    map: "View on Google Maps",
    paymentLink: "How to pay with Wero",
    bookingTitle: "Book your session online",
    bookingText: "Choose a time slot: you will receive a confirmation by email.",
    bookingFallback: "Open the calendar in a new tab",
    bookingExternalText: "See the available slots and book your session in the practice's online calendar.",
    locationsIntro: (count: number) => `${count} practices, same sessions and same fee: choose the most convenient one for you.`,
    chooseLabel: "Choose a practice",
    chooseLink: "Address, opening hours and access",
    sharedTitle: (count: number) => (count === 2 ? "At both practices" : "At all practices"),
    mobileFallback: "Mobile, if the practice doesn't answer:",
  },
  bookingInline: {
    loading: "Loading the calendar…",
    failed: "The calendar could not be loaded here.",
    open: "Open the booking calendar",
  },
  payment: {
    metaTitle: "Pay for your session with Wero",
    metaDescription: (places) =>
      `Paying for your osteopathy session in ${all(places)} with Wero: the steps, why it is safe, and what to do if you don't have Wero yet.`,
    step: (n) => `Step ${n}: `,
  },
  articles: {
    metaTitle: "All articles",
    metaDescription: (places) =>
      `All articles from the osteopathy ${places.length > 1 ? "practices" : "practice"} in ${all(places)}: reasons to consult and practical information to prepare for your session.`,
    title: "All articles",
    intro: (places) => `Reasons to consult and practical information from the osteopathy ${places.length > 1 ? "practices" : "practice"} in ${all(places)}, all in one place.`,
  },
  locationName: (place: string) => `${place} practice`,
  footer: {
    cabinet: "Practice",
    cabinets: "Practices",
    links: "Links",
    googleProfile: "Google profile",
    legal: "Legal notice",
    privacy: "Privacy",
    payment: "Pay for your session",
    articles: "All articles",
    cookies: "Manage cookies",
  },
  cookies: {
    label: "Cookie consent",
    text: "This site uses audience measurement cookies (Google Tag Manager) only with your consent. You can change your mind at any time with the “Manage cookies” link at the bottom of the page.",
    refuse: "Decline",
    accept: "Accept",
  },
  notFound: {
    title: "Page not found",
    text: "The page you are looking for does not exist or is no longer available. You can go back to the home page or book an appointment directly.",
  },
  ogImage: { tagline: (places) => `Osteopath in ${all(places)} – online booking` },
  backToHome: "Back to the home page",
  menu: { open: "Open the menu", close: "Close the menu", label: "Main menu" },
  llms: {
    practical: "Practical information",
    motifs: "Reasons to consult",
    guides: "Information pages",
    faq: "Frequently asked questions",
    pages: "Site pages",
    booking: "Online booking",
    home: "Home page",
  },
  newTab: "(new tab)",
  languages: { label: "Site language" },
  legalNotice: {
    title: "Legal notice",
    metaDescription: (name, title, places) => `Legal notice for the website of ${name}, ${title} in ${all(places)}.`,
    publisher: "Website publisher",
    phone: "Phone:",
    email: "Email:",
    regulated: "Regulated profession",
    regulatedText: (name) =>
      `Osteopathy is a regulated health profession in the Grand Duchy of Luxembourg, included in the list of health professions set by the amended law of 26 March 1992 on the practice and upgrading of certain health professions (added by the law of 21 August 2018). ${name} practises under an authorisation to practise issued by the Luxembourg Minister of Health and is listed in the professional register kept by that ministry.`,
    authorization: "Authorisation to practise number:",
    education: "School and year of graduation:",
    vat: "VAT / registration number:",
    hosting: "Hosting",
    hostingText: "This website is hosted by Vercel Inc. — address and legal information available at",
    credits: "Credits",
    creditsText: (name) => `Design and development: ${name}. Photographs: all rights reserved`,
    translationNote: "Translation of the French version, which prevails in case of discrepancy.",
  },
  privacy: {
    title: "Privacy",
    metaDescription: (name, title, places) => `Privacy policy of the website of ${name}, ${title} in ${all(places)}.`,
    collected: "Data collected by this website",
    collectedText: "This website has no forms. It does not set any cookie without your explicit consent.",
    gtm: "Google Tag Manager (with your consent)",
    gtmText:
      "This website uses Google Tag Manager, loaded only if you accept it in the banner shown on your first visit. Until you have given your consent (or if you refuse), no cookie related to this tool is set and no related script is loaded.",
    gtmChoice: "You can change your choice at any time with the “Manage cookies” link at the bottom of the page, which reopens the consent banner.",
    booking: "Online booking",
    bookingText:
      "Appointments are booked through a third-party online booking service, loaded only on your initiative (hovering, clicking or scrolling to the calendar). The data you enter to book a slot (name, email, phone) is processed directly by that service, under its own privacy policy. This website has no access to any of this data.",
    bookingExternalText: (host: string) =>
      `Appointments are booked through a third-party online booking service (${host}). The booking buttons open its booking page: none of its scripts are loaded on this website. The data you enter to book a slot is processed directly by that service, under its own privacy policy. This website has no access to any of this data.`,
    audience: "Cookieless audience measurement",
    audienceText:
      "If Vercel audience measurement is also enabled, it works without cookies and without identifiable personal data, for statistical purposes only. It also counts clicks on the booking buttons, recording only the button's location (header, home page, FAQ…), to learn which ones are useful.",
    rights: "Your rights",
    rightsText: (name, phone) =>
      `Under the General Data Protection Regulation (GDPR), you have the right to access, rectify, erase and object to the processing of your personal data. For any question, you can contact ${name} on ${phone}.`,
    authority: "Competent supervisory authority in Luxembourg: Commission nationale pour la protection des données (CNPD).",
  },
  meta: {
    homeTitle: (places, name) =>
      places.length > 1 ? `Osteopath in ${all(places)} | ${name}` : `Osteopath in ${all(places)} – ${name}, D.O.`,
    homeDescription: (places, duration) =>
      `Osteopathy ${places.length > 1 ? "practices" : "practice"} in ${all(places)} (Luxembourg): back, neck, joints, sport and work-related strain. ${duration} session. Online booking.`,
    titleTemplate: (name, places) => `%s | ${name}, osteopath in ${all(places)}`,
    motifLocal: (places) => `Osteopath in ${all(places)}, no prescription needed.`,
    imageAlt: (name, title, places) => `${name}, ${title} in ${all(places)}`,
    websiteName: (name, places) => `${name} – Osteopath in ${all(places)}`,
    knowsAbout: { osteopathy: "Osteopathy", msd: "Musculoskeletal disorders", handball: "Handball" },
  },
};
