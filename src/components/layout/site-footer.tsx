import Link from "next/link";
import { localePath } from "@/config/i18n";
import { getCopy, navLinks } from "@/content/ui-copy";
import { publishedPages } from "@/lib/content/published";
import { isMobileLine, northToSouth, placeName } from "@/lib/content/locations";
import type { SiteContent } from "@/lib/content/types";

type Props = { content: SiteContent };

export function SiteFooter({ content }: Props) {
  const copy = getCopy(content.locale);
  const { practitioner, contact, about, locations, locale } = content;
  const multi = locations.length > 1;
  const hasArticles = publishedPages(content).length > 0;
  const year = new Date().getFullYear();
  const gtmEnabled = /^GTM-[A-Z0-9]+$/.test(process.env.NEXT_PUBLIC_GTM_ID ?? "");
  return (
    <footer className="bg-sage-900 pb-28 text-sage-100 md:pb-0">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-3">
          <div>
            <p className="font-bold text-white">{practitioner.name}</p>
            <p className="text-sm text-sage-100/80">{practitioner.title}</p>
            <p className="mt-4 text-sm leading-relaxed text-sage-100/80">{about.shortBio}</p>
          </div>
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wide text-white">
              {multi ? copy.footer.cabinets : copy.footer.cabinet}
            </h3>
            {northToSouth(locations).map((location, i) => {
              // Un seul cabinet sans téléphone propre : le numéro principal, comme avant la base Cabinets.
              const phone = location.phone ?? (multi ? null : { display: contact.phoneDisplay, e164: contact.phoneE164 });
              return (
                <div key={location.id} className={i === 0 ? "mt-4" : "mt-6"}>
                  <address className="not-italic text-sm leading-relaxed text-sage-100/80">
                    {multi && (
                      <>
                        <span className="font-semibold text-white">{location.name}</span>
                        <br />
                      </>
                    )}
                    {location.street}
                    <br />
                    {location.postalCode} {location.locality}, {location.countryName}
                    {phone && (
                      <>
                        <br />
                        {isMobileLine(content, phone) ? copy.infos.labels.phoneMobile : copy.infos.labels.phoneOffice}{" "}
                        <a href={`tel:${phone.e164}`} className="whitespace-nowrap hover:underline">
                          {phone.display}
                        </a>
                      </>
                    )}
                  </address>
                  {location.openingHoursLines.length > 0 && (
                    <ul className="mt-3 space-y-1 text-sm text-sage-100/80">
                      {location.openingHoursLines.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
            {contact.mobilePhone && (
              <p className="mt-4 text-sm text-sage-100/80">
                {copy.infos.mobileFallback}{" "}
                <a href={`tel:${contact.mobilePhone.e164}`} className="whitespace-nowrap hover:underline">
                  {contact.mobilePhone.display}
                </a>
              </p>
            )}
          </div>
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wide text-white">{copy.footer.links}</h3>
            <ul className="mt-4 space-y-2 text-sm">
              {navLinks(locale).map((item) => (
                <li key={item.href}>
                  <a href={item.href} className="text-sage-100/80 hover:text-white hover:underline">
                    {item.label}
                  </a>
                </li>
              ))}
              {hasArticles && (
                <li>
                  <Link href={localePath(locale, "/articles")} className="text-sage-100/80 hover:text-white hover:underline">
                    {copy.footer.articles}
                  </Link>
                </li>
              )}
              {locations.map(
                (location) =>
                  location.googleBusinessUrl && (
                    <li key={location.id}>
                      <a
                        href={location.googleBusinessUrl}
                        target="_blank"
                        rel="noopener"
                        className="text-sage-100/80 hover:text-white hover:underline"
                      >
                        {copy.footer.googleProfile}
                        {multi && ` (${placeName(location)})`} <span className="sr-only">{copy.newTab}</span>
                      </a>
                    </li>
                  ),
              )}
              <li>
                <Link href={localePath(locale, "/paiement")} className="text-sage-100/80 hover:text-white hover:underline">
                  {copy.footer.payment}
                </Link>
              </li>
              <li>
                <Link href={localePath(locale, "/mentions-legales")} className="text-sage-100/80 hover:text-white hover:underline">
                  {copy.footer.legal}
                </Link>
              </li>
              <li>
                <Link href={localePath(locale, "/confidentialite")} className="text-sage-100/80 hover:text-white hover:underline">
                  {copy.footer.privacy}
                </Link>
              </li>
              {gtmEnabled && (
                <li>
                  <a href="#cookies" className="text-sage-100/80 hover:text-white hover:underline">
                    {copy.footer.cookies}
                  </a>
                </li>
              )}
            </ul>
          </div>
        </div>
        <p className="mt-12 border-t border-white/10 pt-6 text-xs text-sage-100/60">
          © {year} {practitioner.name} – {practitioner.title}
        </p>
      </div>
    </footer>
  );
}
