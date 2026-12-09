import type { Metadata } from "next";
import { siteOpenGraph } from "@/lib/seo/metadata";
import type { LucideIcon } from "lucide-react";
import { Building2, Fingerprint, Info, Landmark, Lock, Receipt, Smartphone, UserCheck } from "lucide-react";
import { BackToHome } from "@/components/layout/back-to-home";
import { Eyebrow } from "@/components/ui/eyebrow";
import { localeAlternates, localePath } from "@/config/i18n";
import { getCopy } from "@/content/ui-copy";
import { typography, withColon } from "@/lib/content/format";
import { getSiteContent } from "@/lib/content/get-site-content";
import { routeLocale } from "@/lib/i18n/route-locale";
import { cn } from "@/lib/utils";
import { placeNames } from "@/lib/content/locations";
import { CallNumbers } from "@/components/ui/call-action";

const REASSURANCE_ICONS: LucideIcon[] = [Landmark, Lock, Fingerprint, UserCheck];
const FIRST_TIME_ICONS: LucideIcon[] = [Smartphone, Building2];

/** Colonnes de la grille des étapes selon leur nombre (classes écrites en entier : Tailwind ne devine pas les noms). */
const stepColumns = (count: number) =>
  count >= 4 ? "lg:grid-cols-4" : (["", "lg:grid-cols-1", "lg:grid-cols-2", "lg:grid-cols-3"][count] ?? "");

/** Un paragraphe par ligne du texte saisi dans Notion. */
const paragraphs = (text: string) =>
  text
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

// openGraph : champs communs du site (site_name, locale) + og:url ; l'image OG du segment reste celle du layout,
// utile quand le lien est partagé aux patients par SMS ou e-mail.
export async function generateMetadata({ params }: PageProps<"/[locale]/paiement">): Promise<Metadata> {
  const content = await getSiteContent(await routeLocale(params));
  const { payment, locale } = content;
  const copy = getCopy(locale);
  return {
    title: payment.page.metaTitle ?? copy.payment.metaTitle,
    description: payment.page.metaDescription ?? copy.payment.metaDescription(placeNames(content)),
    alternates: localeAlternates(locale, "/paiement"),
    openGraph: { ...siteOpenGraph(content), url: localePath(locale, "/paiement") },
  };
}

/**
 * Règlement après la séance : guide Wero pour les patients (page à partager par SMS / e-mail).
 * Mise en page fixe, tous les textes viennent de Notion : base Page_Paiement (titres, étapes, réassurance,
 * aide, encart) et base Informations_generales (phrase « Règlement », coordonnées Wero, autres moyens).
 * Ce qui n'est pas renseigné n'est pas affiché ; une section sans ligne dans Notion est masquée.
 */
export default async function PaiementPage({ params }: PageProps<"/[locale]/paiement">) {
  const content = await getSiteContent(await routeLocale(params));
  const { payment, consultation, locale } = content;
  const copy = getCopy(locale);
  const t = typography(locale);
  const { wero, page } = payment;

  return (
    <main id="contenu">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24 lg:px-8">
        <div className="max-w-3xl">
          {page.eyebrow && <Eyebrow>{t(page.eyebrow)}</Eyebrow>}
          <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-balance hyphens-auto wrap-break-word text-ink sm:text-5xl">
            {t(page.title)}
          </h1>
          <p className="mt-5 text-lg text-pretty text-slate-600">{t(payment.info)}</p>
          {page.intro && <p className="mt-2 text-lg text-pretty text-slate-600">{t(page.intro)}</p>}
        </div>

        {(wero.recipient || consultation.price) && (
          <dl className="mt-8 grid max-w-3xl gap-x-8 gap-y-4 rounded-2xl border border-sage-200 bg-sage-50 p-6 sm:grid-cols-2">
            {wero.recipient && (
              <div className="sm:col-span-2">
                <dt className="text-sm font-semibold text-sage-800">
                  {wero.recipient.kind === "email" ? page.labels.email : page.labels.phone}
                </dt>
                <dd className="mt-1 text-2xl font-bold tracking-tight text-ink wrap-anywhere select-all">
                  {wero.recipient.value.replace(/ /g, " ")}
                </dd>
              </div>
            )}
            {wero.recipient && wero.recipientName && (
              <div>
                <dt className="text-sm font-semibold text-sage-800">{t(page.labels.name)}</dt>
                <dd className="mt-1 font-semibold text-ink">{wero.recipientName}</dd>
              </div>
            )}
            {consultation.price && (
              <div>
                <dt className="text-sm font-semibold text-sage-800">{t(page.labels.price)}</dt>
                <dd className="mt-1 font-semibold text-ink">{consultation.price.replace(/ /g, " ")}</dd>
              </div>
            )}
          </dl>
        )}

        {page.steps && (
          <section aria-labelledby="etapes-title" className="mt-16">
            <h2 id="etapes-title" className="text-3xl font-bold tracking-tight text-balance text-ink md:text-4xl">
              {t(page.steps.title)}
            </h2>
            <ol className={cn("mt-8 grid gap-6 sm:grid-cols-2", stepColumns(page.steps.cards.length))}>
              {page.steps.cards.map((card, i) => (
                <li key={`${i}-${card.title}`} className="rounded-2xl border border-slate-200/80 bg-white p-6">
                  <span
                    aria-hidden="true"
                    className="grid size-10 place-items-center rounded-full bg-sage-700 font-bold text-white"
                  >
                    {i + 1}
                  </span>
                  <h3 className="mt-4 text-lg font-semibold text-ink">
                    <span className="sr-only">{copy.payment.step(i + 1)}</span>
                    {t(card.title)}
                  </h3>
                  <div className="mt-2 space-y-2 leading-relaxed text-slate-600 wrap-anywhere">
                    {paragraphs(card.text).map((line, j) => (
                      <p key={j}>{t(line)}</p>
                    ))}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        )}

        {page.caution && (
          <p
            className={cn(
              "flex gap-3 rounded-2xl border border-sage-200 bg-sage-50 p-5 text-slate-700",
              page.steps ? "mt-6" : "mt-16",
            )}
          >
            <Info aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-sage-700" />
            <span>
              <strong className="font-semibold text-ink">{t(withColon(page.labels.caution, locale))}</strong>{" "}
              {t(page.caution)}
            </span>
          </p>
        )}

        {page.reassurance && (
          <section aria-labelledby="securite-title" className="mt-16 rounded-3xl bg-sage-700 p-8 text-white md:p-12">
            <h2 id="securite-title" className="text-3xl font-bold tracking-tight text-balance md:text-4xl">
              {t(page.reassurance.title)}
            </h2>
            <ul className="mt-8 grid gap-8 md:grid-cols-2">
              {page.reassurance.cards.map((card, i) => {
                const Icon = REASSURANCE_ICONS[i % REASSURANCE_ICONS.length];
                return (
                  <li key={`${i}-${card.title}`} className="flex gap-4">
                    <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-white/10">
                      <Icon aria-hidden="true" className="size-6" />
                    </span>
                    <div>
                      <h3 className="text-lg font-semibold">{t(card.title)}</h3>
                      <div className="mt-1 space-y-2 leading-relaxed text-sage-100">
                        {paragraphs(card.text).map((line, j) => (
                          <p key={j}>{t(line)}</p>
                        ))}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {page.firstTime && (
          <section aria-labelledby="premiere-fois-title" className="mt-16">
            <h2
              id="premiere-fois-title"
              className="text-3xl font-bold tracking-tight text-balance text-ink md:text-4xl"
            >
              {t(page.firstTime.title)}
            </h2>
            <ul className="mt-8 grid gap-6 md:grid-cols-2">
              {page.firstTime.cards.map((card, i) => {
                const Icon = FIRST_TIME_ICONS[i % FIRST_TIME_ICONS.length];
                return (
                  <li key={`${i}-${card.title}`} className="rounded-2xl border border-slate-200/80 bg-white p-6 md:p-8">
                    <span className="grid size-12 place-items-center rounded-xl bg-sage-100 text-sage-700">
                      <Icon aria-hidden="true" className="size-6" />
                    </span>
                    <h3 className="mt-4 text-lg font-semibold text-ink">{t(card.title)}</h3>
                    <div className="mt-2 space-y-2 leading-relaxed text-slate-600">
                      {paragraphs(card.text).map((line, j) => (
                        <p key={j}>{t(line)}</p>
                      ))}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <section
          aria-labelledby="aide-title"
          className="mt-16 max-w-3xl rounded-2xl border border-slate-200/80 bg-white p-6 md:p-8"
        >
          <h2 id="aide-title" className="text-2xl font-bold tracking-tight text-ink">
            {t(page.help.title)}
          </h2>
          {payment.otherMethods && (
            <p className="mt-4 text-slate-600">
              <strong className="font-semibold text-ink">{t(withColon(page.labels.otherMethods, locale))}</strong>{" "}
              {t(payment.otherMethods)}
            </p>
          )}
          {page.help.text && <p className="mt-4 text-slate-600">{t(page.help.text)}</p>}
          <CallNumbers content={content} icon linkClassName="inline-flex items-center gap-2 font-semibold text-sage-700 underline underline-offset-4" />
          <p className="mt-6 flex gap-3 border-t border-slate-200/80 pt-6 text-sm text-slate-600">
            <Receipt aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-sage-700" />
            {consultation.reimbursement}
          </p>
        </section>

        <BackToHome locale={locale} className="mt-12" />
      </div>
    </main>
  );
}
