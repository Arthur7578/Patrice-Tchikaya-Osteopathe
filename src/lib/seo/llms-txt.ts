import { SITE_URL } from "@/config/site";
import { COPY_FR as COPY } from "@/content/ui-copy";
import { publishedPages } from "@/lib/content/published";
import { fullAddress, locationBooking, placeNames } from "@/lib/content/locations";
import type { PracticeLocation, SiteContent } from "@/lib/content/types";

const oneLine = (s: string) => s.replace(/\s+/g, " ").trim();

/**
 * Contenu de /llms.txt (format llmstxt.org : H1, résumé en citation, sections de liens).
 * Entièrement dérivé de SiteContent (Notion) : rien à maintenir à la main, il suit le site.
 * Ne contient que des faits déjà affichés sur la page ; les champs vides sont omis. En français (langue source) :
 * les assistants IA lisent le français et les pages traduites sont annoncées par hreflang.
 */
export function buildLlmsTxt(c: SiteContent, siteUrl: string = SITE_URL): string {
  const L = COPY.llms;
  const labels = COPY.infos.labels;
  const { contact } = c;
  const multi = c.locations.length > 1;
  const lines: string[] = [];

  /** Lignes Train, Bus, Stationnement, Accès PMR d'un cabinet (renseignées seulement). */
  const accessLines = (l: PracticeLocation) => {
    const access: Array<[string, string | null]> = [
      [labels.train, l.access.train],
      [labels.bus, l.access.bus],
      [labels.parking, l.access.parking],
      [labels.accessibility, l.access.accessibility],
    ];
    for (const [label, value] of access) if (value) lines.push(`- ${label} : ${oneLine(value)}`);
  };

  /** Adresse, téléphone, horaires et accès d'un cabinet. */
  const locationLines = (l: PracticeLocation) => {
    lines.push(`- ${labels.address} : ${fullAddress(l)}`);
    if (multi && l.phone) lines.push(`- ${labels.phone} : ${l.phone.display}`);
    if (l.openingHoursLines.length > 0) lines.push(`- ${labels.hours} : ${l.openingHoursLines.join(" ; ")}`);
    accessLines(l);
    const booking = locationBooking(c, l);
    if (multi && booking.url !== c.booking.url) lines.push(`- [${L.booking}](${booking.url})`);
  };

  lines.push(`# ${c.practitioner.name} – ${c.practitioner.title}, ${placeNames(c).join(", ")}`, "");
  lines.push(`> ${oneLine(c.about.shortBio)}`, "");

  lines.push(`## ${L.practical}`, "");
  if (!multi) lines.push(`- ${labels.address} : ${fullAddress(c.locations[0]!)}`);
  lines.push(`- ${labels.phone} : ${c.locations[0]!.phone?.display ?? contact.phoneDisplay}`);
  if (contact.mobilePhone) lines.push(`- ${labels.phoneMobile.replace(/[ \s]*:$/, "")} : ${contact.mobilePhone.display}`);
  if (contact.email) lines.push(`- E-mail : ${contact.email}`);
  if (!multi && c.locations[0]!.openingHoursLines.length > 0)
    lines.push(`- ${labels.hours} : ${c.locations[0]!.openingHoursLines.join(" ; ")}`);
  if (c.languages.length > 0) lines.push(`- ${labels.languages} : ${c.languages.join(", ")}`);
  lines.push(`- ${labels.duration} : ${c.consultation.durationLabel}`);
  if (c.consultation.price) lines.push(`- ${labels.price} : ${oneLine(c.consultation.price)}`);
  lines.push(`- ${labels.reimbursement} : ${oneLine(c.consultation.reimbursement)}`);
  lines.push(`- ${labels.payment} : ${oneLine(c.payment.info)}`);
  if (!multi) accessLines(c.locations[0]!);
  lines.push("");

  if (multi) {
    lines.push(`## ${COPY.footer.cabinets}`, "");
    for (const l of c.locations) {
      lines.push(`### ${l.name}`, "");
      locationLines(l);
      lines.push("");
    }
  }

  if (c.motifs.length > 0) {
    lines.push(`## ${L.motifs}`, "");
    for (const m of c.motifs) {
      const title = m.page ? `[${m.title}](${siteUrl}/${m.slug})` : m.title; // page détaillée (phase 9)
      lines.push(`- ${title} : ${oneLine(m.description)}`);
    }
    lines.push("");
  }

  const guides = c.guides.filter((g) => g.page);
  if (guides.length > 0) {
    lines.push(`## ${L.guides}`, "");
    for (const g of guides) lines.push(`- [${g.title}](${siteUrl}/${g.slug}) : ${oneLine(g.description)}`);
    lines.push("");
  }

  if (c.faq.length > 0) {
    lines.push(`## ${L.faq}`, "");
    for (const f of c.faq) lines.push(`- ${oneLine(f.question)} ${oneLine(f.answer)}`);
    lines.push("");
  }

  lines.push(`## ${L.pages}`, "");
  lines.push(`- [${L.home}](${siteUrl}/)`);
  lines.push(`- [${L.booking}](${c.booking.url})`);
  if (publishedPages(c).length > 0) lines.push(`- [${COPY.footer.articles}](${siteUrl}/articles)`);
  lines.push(`- [${COPY.footer.payment}](${siteUrl}/paiement)`);
  lines.push(`- [${COPY.footer.legal}](${siteUrl}/mentions-legales)`);
  lines.push(`- [${COPY.footer.privacy}](${siteUrl}/confidentialite)`);
  lines.push("");

  return lines.join("\n");
}
