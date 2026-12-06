import {
  Accessibility,
  Bus,
  CalendarDays,
  ChevronDown,
  Clock,
  Euro,
  Languages,
  MapPin,
  Navigation,
  Phone,
  Receipt,
  SquareParking,
  TrainFront,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { Fragment } from "react";
import type { ReactNode } from "react";
import { BookingInline } from "@/components/booking/booking-inline";
import { BookingLink } from "@/components/booking/booking-link";
import { buttonVariants } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/eyebrow";
import { ImagePlaceholder } from "@/components/ui/image-placeholder";
import { InfoRow } from "@/components/ui/info-row";
import { Section } from "@/components/ui/section";
import { SiteImage } from "@/components/ui/site-image";
import { localePath } from "@/config/i18n";
import { getCopy } from "@/content/ui-copy";
import { ACCESS_ROW_IDS, INFO_ROW_IDS, type AccessRowId, type InfoRowId } from "@/lib/content/rows";
import { hasPerLocationBooking, locationBooking, placeName } from "@/lib/content/locations";
import { LUXEMBOURG_OUTLINE, projectLuxembourg } from "@/lib/luxembourg-map";
import { LocationChooser } from "@/components/sections/location-chooser";
import { LocationNumber } from "@/components/ui/location-number";
import type { PracticeLocation, SiteContent } from "@/lib/content/types";
import { googleMapsDirectionsUrl, googleMapsSearchUrl } from "@/lib/maps";
import { cn } from "@/lib/utils";

const DL = "grid grid-cols-[auto_1fr] gap-x-4 gap-y-5";

/** Rubriques toujours visibles (`acces` = la ligne Adresse) ; les autres sont dans des blocs repliables (DECISIONS 2026-10-02). */
const ESSENTIAL_IDS = ["acces", "telephone", "duree", "tarif", "horaires"] as const satisfies readonly InfoRowId[];
type FoldedId = Exclude<InfoRowId, (typeof ESSENTIAL_IDS)[number]>;
const isEssential = (id: InfoRowId) => (ESSENTIAL_IDS as readonly InfoRowId[]).includes(id);

/** Rubriques propres à chaque cabinet : avec plusieurs cabinets, elles sont regroupées sous le nom de chacun. */
const LOCATION_IDS = ["acces", "telephone", "horaires"] as const satisfies readonly InfoRowId[];
type LocationRowId = (typeof LOCATION_IDS)[number];
const isLocationRow = (id: InfoRowId): id is LocationRowId => (LOCATION_IDS as readonly InfoRowId[]).includes(id);

/**
 * Infos pratiques : l'essentiel (adresse, téléphone, durée, tarif, horaires) reste visible ; transports et
 * « bon à savoir » sont repliés dans des <details> (présents dans le HTML, sans JS). Ordre des lignes fixé dans le
 * code (`INFO_ROW_IDS`, `ACCESS_ROW_IDS`), jamais par Notion.
 * Un seul cabinet : adresse, téléphone et horaires sont des lignes comme les autres. Plusieurs cabinets (DECISIONS
 * 06/12/2026) : annonce du nombre de cabinets, une carte de choix par cabinet (conseil Notion, lien vers son bloc), les
 * infos communes (durée, tarif), un bloc numéroté par cabinet (adresse, téléphone, horaires, « Venir au cabinet »
 * replié), puis le mobile du praticien en dernier recours.
 */
export function PracticalInfo({ content }: { content: SiteContent }) {
  const copy = getCopy(content.locale);
  const { contact, consultation, payment, languages, images, booking, locations } = content;
  const multi = locations.length > 1;
  const perLocationBooking = hasPerLocationBooking(content);
  const { labels } = copy.infos;
  const foldedLabels: Record<FoldedId, string> = {
    reglement: labels.payment,
    remboursement: labels.reimbursement,
    langues: labels.languages,
  };

  // Chaque bloc vaut false/null tant qu'il n'a rien à afficher.
  const blocks: Record<InfoRowId, ReactNode> = {
    acces: !multi && accessRow("adresse", content, locations[0]!, "acces"),
    // Un cabinet : son numéro (sinon le numéro principal), puis le mobile, présenté comme recours. Plusieurs : chaque
    // bloc de cabinet a son numéro, le mobile vient après les cabinets (MobileLine).
    telephone: multi ? null : (
      <InfoRow icon={Phone} label={labels.phone}>
        <p className="text-slate-500">
          {labels.phoneOffice}{" "}
          <a href={`tel:${locations[0]!.phone?.e164 ?? contact.phoneE164}`} className="whitespace-nowrap text-slate-600 hover:text-sage-700">
            {locations[0]!.phone?.display ?? contact.phoneDisplay}
          </a>
        </p>
        <MobileLine content={content} />
      </InfoRow>
    ),
    duree: (
      <InfoRow icon={Clock} label={labels.duration}>
        <p className="text-slate-600">{consultation.durationLabel}</p>
      </InfoRow>
    ),
    tarif: consultation.price && (
      <InfoRow icon={Euro} label={labels.price}>
        <p className="text-slate-600">{consultation.price}</p>
      </InfoRow>
    ),
    reglement: (
      <InfoRow icon={Wallet} label={labels.payment}>
        <p className="text-slate-600">{payment.info}</p>
        <Link
          href={localePath(content.locale, "/paiement")}
          className="mt-1 inline-block text-sm font-semibold text-sage-700 underline underline-offset-4"
        >
          {copy.infos.paymentLink}
        </Link>
      </InfoRow>
    ),
    remboursement: (
      <InfoRow icon={Receipt} label={labels.reimbursement}>
        <p className="text-slate-600">{consultation.reimbursement}</p>
      </InfoRow>
    ),
    horaires: !multi && hoursRow(content, locations[0]!),
    langues: languages.length > 0 && (
      <InfoRow icon={Languages} label={labels.languages}>
        <p className="text-slate-600">{languages.join(", ")}</p>
      </InfoRow>
    ),
  };

  return (
    <Section id="infos" labelledBy="infos-title">
      <div className="grid gap-8 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-6 md:p-8">
          {images.cabinet.src && (
            <div className="mb-6 aspect-[3/2] overflow-hidden rounded-2xl bg-sage-100">
              <SiteImage
                image={images.cabinet}
                sizes="(min-width: 1024px) 45vw, 100vw"
                placeholder={<ImagePlaceholder />}
              />
            </div>
          )}
          <Eyebrow>{copy.infos.eyebrow}</Eyebrow>
          <h2 id="infos-title" className="mt-3 text-3xl font-bold tracking-tight text-balance text-ink md:text-4xl">
            {copy.infos.title}
          </h2>
          {multi ? (
            <>
              <p className="mt-4 text-pretty text-slate-600">{copy.infos.locationsIntro(locations.length)}</p>
              {/* Aide au choix : carte du pays (où sont les cabinets), puis une carte par cabinet avec, à la demande, la
                  distance depuis la position du visiteur (LocationChooser). */}
              <LocationsMap content={content} />
              <LocationChooser
                locations={locations.map((l) => ({ id: l.id, place: placeName(l), hint: l.hint, geo: l.geo }))}
                labels={{
                  nav: copy.infos.chooseLabel,
                  link: copy.infos.chooseLink,
                  locate: copy.infos.locate,
                  locating: copy.infos.locating,
                  nearest: copy.infos.nearest,
                  distance: copy.infos.distance,
                  error: copy.infos.locateError,
                  privacy: copy.infos.locatePrivacy,
                }}
              />
              <h3 className="mt-8 font-semibold text-ink">{copy.infos.sharedTitle(locations.length)}</h3>
              <dl className={`mt-5 ${DL}`}>
                {INFO_ROW_IDS.filter(isEssential).map((id) => (
                  <Fragment key={id}>{blocks[id]}</Fragment>
                ))}
              </dl>
              {locations.map((location, i) => (
                <section
                  key={location.id}
                  id={location.id}
                  aria-labelledby={`${location.id}-title`}
                  className="mt-6 scroll-mt-20 rounded-xl border border-slate-200/80 p-5 md:p-6"
                >
                  <h3 id={`${location.id}-title`} className="flex items-center gap-2 text-xl font-semibold text-ink">
                    <LocationNumber n={i + 1} />
                    {location.name}
                  </h3>
                  <dl className={`mt-5 ${DL}`}>
                    {INFO_ROW_IDS.filter(isLocationRow).map((id) => (
                      <Fragment key={id}>{locationRow(id, content, location, i === 0)}</Fragment>
                    ))}
                  </dl>
                  <div className="mt-6 border-t border-slate-200/80">
                    <Folded title={copy.infos.transportTitle} headingLevel={4} rows={transportRows(content, location)} />
                  </div>
                </section>
              ))}
              {contact.mobilePhone && (
                <div className="mt-6 text-sm">
                  <MobileLine content={content} />
                </div>
              )}
            </>
          ) : (
            <dl className={`mt-8 ${DL}`}>
              {INFO_ROW_IDS.filter(isEssential).map((id) => (
                <Fragment key={id}>{blocks[id]}</Fragment>
              ))}
            </dl>
          )}
          <div className="mt-8 divide-y divide-slate-200/80 border-y border-slate-200/80">
            {!multi && <Folded title={copy.infos.transportTitle} rows={transportRows(content, locations[0]!)} />}
            <Folded
              title={copy.infos.moreTitle}
              rows={INFO_ROW_IDS
                .filter((id) => !isEssential(id))
                .map((id) => ({ id, label: foldedLabels[id as FoldedId], node: blocks[id] }))}
            />
          </div>
        </div>

        <div id="rendez-vous">
          <h3 className="text-lg font-semibold text-ink">{copy.infos.bookingTitle}</h3>
          {perLocationBooking ? (
            // Un lien de RDV par cabinet : un bouton par lieu, toujours un vrai lien (règle 6), sans agenda intégré.
            <div className="mt-4 rounded-2xl border border-slate-200/80 bg-white p-6 md:p-8">
              <p className="text-slate-600">{copy.infos.bookingExternalText}</p>
              <div className="mt-6 flex flex-col gap-3">
                {locations.map((location) => (
                  <BookingLink
                    key={location.id}
                    booking={locationBooking(content, location)}
                    placement="infos"
                    className={cn(buttonVariants({ size: "lg" }), "max-sm:whitespace-normal max-sm:text-center")}
                  >
                    <CalendarDays aria-hidden="true" />
                    {copy.cta.bookAt(placeName(location))}
                  </BookingLink>
                ))}
                <CallButton content={content} />
              </div>
            </div>
          ) : booking.provider === "cal" ? (
            <>
              <p className="mt-2 text-slate-600">{copy.infos.bookingText}</p>
              <div className="mt-4">
                <BookingInline booking={booking} copy={copy.bookingInline} />
              </div>
              <a
                href={booking.url}
                target="_blank"
                rel="noopener"
                className="mt-4 inline-block font-semibold text-sage-700 underline underline-offset-4"
              >
                {copy.infos.bookingFallback}
                <span className="sr-only">{copy.newTab}</span>
              </a>
            </>
          ) : (
            // Prestataire sans agenda intégrable (ex. Doctena) : un seul parcours, le lien vers sa page de réservation
            // (docs/DECISIONS.md, 21/10/2026). Jamais le message d'échec de l'agenda intégré.
            <div className="mt-4 rounded-2xl border border-slate-200/80 bg-white p-6 md:p-8">
              <p className="text-slate-600">{copy.infos.bookingExternalText}</p>
              <div className="mt-6 flex flex-col gap-3">
                <BookingLink
                  booking={booking}
                  placement="infos"
                  className={cn(buttonVariants({ size: "lg" }), "max-sm:whitespace-normal max-sm:text-center")}
                >
                  <CalendarDays aria-hidden="true" />
                  {copy.cta.book}
                </BookingLink>
                <CallButton content={content} />
              </div>
            </div>
          )}
        </div>
      </div>
    </Section>
  );
}

/**
 * Bloc repliable (<details> natif) : titre, puis en dessous les libellés des lignes renseignées, pour savoir ce qu'il
 * contient sans l'ouvrir. Rien n'est rendu si aucune ligne n'a de valeur (pas de <dl> vide).
 */
function Folded({
  title,
  rows,
  headingLevel = 3,
}: {
  title: string;
  rows: { id: string; label: string; node: ReactNode }[];
  headingLevel?: 3 | 4;
}) {
  const filled = rows.filter((row) => row.node);
  const Heading = headingLevel === 4 ? "h4" : "h3";
  if (filled.length === 0) return null;
  return (
    <details className="group py-4">
      <summary className="grid cursor-pointer list-none grid-cols-[1fr_auto] items-center gap-x-4 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sage-700 [&::-webkit-details-marker]:hidden">
        <Heading className="font-semibold text-ink">{title}</Heading>
        <ChevronDown
          aria-hidden="true"
          className="row-span-2 size-5 text-sage-700 transition-transform duration-300 group-open:rotate-180 motion-reduce:transition-none"
        />
        <span className="text-sm text-slate-500">{filled.map((row) => row.label).join(" · ")}</span>
      </summary>
      <dl className={`mt-5 ${DL}`}>
        {filled.map((row) => (
          <Fragment key={row.id}>{row.node}</Fragment>
        ))}
      </dl>
    </details>
  );
}

/** Bouton « Appeler » du bloc de réservation : numéro principal du praticien. */
function CallButton({ content }: { content: SiteContent }) {
  const { contact } = content;
  return (
    <a
      href={`tel:${contact.phoneE164}`}
      className={cn(buttonVariants({ variant: "secondary", size: "lg" }), "max-sm:whitespace-normal max-sm:text-center")}
    >
      <Phone aria-hidden="true" />
      {getCopy(content.locale).cta.call(contact.phoneDisplay)}
    </a>
  );
}

/**
 * « Mobile, si le cabinet ne répond pas : +352 … » : ligne directe du praticien, présentée comme dernier recours (il
 * préfère être appelé au cabinet) ; rien sans mobile.
 */
function MobileLine({ content }: { content: SiteContent }) {
  const { mobilePhone } = content.contact;
  if (!mobilePhone) return null;
  return (
    <p className="text-slate-500">
      {getCopy(content.locale).infos.mobileFallback}{" "}
      {/* Souligné : lien dans une phrase, à distinguer autrement que par la couleur (axe link-in-text-block). */}
      <a href={`tel:${mobilePhone.e164}`} className="whitespace-nowrap text-slate-600 underline underline-offset-4 hover:text-sage-700">
        {mobilePhone.display}
      </a>
    </p>
  );
}

/**
 * Carte schématique du Luxembourg avec un repère numéroté par cabinet (même numéro que sa carte et son bloc) et les
 * pays voisins : situe chaque cabinet d'un coup d'œil (sud et frontière française, capitale). SVG dessiné au rendu
 * serveur, sans script ni service tiers. Rien sans au moins deux cabinets géolocalisés.
 */
function LocationsMap({ content }: { content: SiteContent }) {
  const copy = getCopy(content.locale);
  const pins = content.locations.flatMap((location, i) =>
    location.geo ? [{ id: location.id, n: i + 1, place: placeName(location), ...projectLuxembourg(location.geo) }] : [],
  );
  if (pins.length < 2) return null;
  const { countries } = copy.infos;
  const label = "fill-slate-400 text-[9px] font-semibold uppercase tracking-widest";
  return (
    <svg viewBox="-30 -6 210 212" role="img" aria-labelledby="infos-map-title" className="mx-auto mt-6 block w-full max-w-[280px]">
      <title id="infos-map-title">{copy.infos.mapLabel(pins.map((p) => p.place))}</title>
      <path d={LUXEMBOURG_OUTLINE} className="fill-sage-50 stroke-sage-300" strokeWidth={1.2} strokeLinejoin="round" />
      <text x={-14} y={70} transform="rotate(-90 -14 70)" textAnchor="middle" className={label}>{countries.belgium}</text>
      <text x={146} y={60} transform="rotate(90 146 60)" textAnchor="middle" className={label}>{countries.germany}</text>
      <text x={30} y={202} textAnchor="middle" className={label}>{countries.france}</text>
      {pins.map((pin) => (
        <g key={pin.id}>
          <circle cx={pin.x} cy={pin.y} r={7} className="fill-sage-700 stroke-white" strokeWidth={1.5} />
          <text x={pin.x} y={pin.y + 3} textAnchor="middle" className="fill-white text-[8px] font-bold">{pin.n}</text>
          <text x={pin.x + 10} y={pin.y + 3.5} className="fill-ink stroke-white text-[10px] font-semibold [paint-order:stroke]" strokeWidth={3}>
            {pin.place}
          </text>
        </g>
      ))}
    </svg>
  );
}

/** Horaires d'un cabinet ; null s'il n'en a pas. */
function hoursRow(content: SiteContent, location: PracticeLocation): ReactNode {
  if (location.openingHoursLines.length === 0) return null;
  return (
    <InfoRow icon={CalendarDays} label={getCopy(content.locale).infos.labels.hours}>
      {location.openingHoursLines.map((line) => (
        <p key={line} className="text-slate-600">
          {line}
        </p>
      ))}
    </InfoRow>
  );
}

/** Rubrique d'un bloc de cabinet (plusieurs cabinets). L'ancre #acces (liens des guides) vise le premier cabinet. */
function locationRow(id: LocationRowId, content: SiteContent, location: PracticeLocation, first: boolean): ReactNode {
  switch (id) {
    case "acces":
      return accessRow("adresse", content, location, first ? "acces" : undefined);
    case "horaires":
      return hoursRow(content, location);
    case "telephone":
      // Cabinet sans ligne propre : pas de ligne (jamais le numéro d'un autre cabinet) ; le mobile suit les cabinets.
      return (
        location.phone && (
          <InfoRow icon={Phone} label={getCopy(content.locale).infos.labels.phone}>
            <a href={`tel:${location.phone.e164}`} className="whitespace-nowrap text-slate-600 hover:text-sage-700">
              {location.phone.display}
            </a>
          </InfoRow>
        )
      );
  }
}

/** Lignes de transport d'un cabinet (bloc replié « Venir au cabinet »), dans l'ordre `ACCESS_ROW_IDS`. */
function transportRows(content: SiteContent, location: PracticeLocation) {
  const { labels } = getCopy(content.locale).infos;
  const label: Record<Exclude<AccessRowId, "adresse">, string> = {
    train: labels.train, bus: labels.bus, parking: labels.parking, pmr: labels.accessibility,
  };
  return ACCESS_ROW_IDS
    .filter((id) => id !== "adresse")
    .map((id) => ({ id, label: label[id], node: accessRow(id, content, location) }));
}

/** Une ligne du bloc Accès d'un cabinet ; null tant que la valeur Notion est vide ou « [À …] ». */
function accessRow(id: AccessRowId, content: SiteContent, location: PracticeLocation, anchor?: string): ReactNode {
  const { access, googleBusinessUrl } = location;
  const copy = getCopy(content.locale);
  const { labels } = copy.infos;
  const text = (icon: typeof Bus, label: string, value: string | null) =>
    value && (
      <InfoRow icon={icon} label={label}>
        <p className="text-slate-600">{value}</p>
      </InfoRow>
    );

  switch (id) {
    case "adresse":
      return (
        <InfoRow icon={MapPin} label={labels.address} id={anchor}>
          <address className="not-italic text-slate-600">
            {location.street}
            <br />
            {location.postalCode} {location.locality}
          </address>
          <div className="mt-1 flex flex-wrap gap-x-4 text-sm">
            <a
              href={googleMapsDirectionsUrl(location)}
              target="_blank"
              rel="noopener"
              className="inline-flex items-center gap-1 font-semibold text-sage-700 underline underline-offset-4"
            >
              <Navigation aria-hidden="true" className="size-4" />
              {copy.infos.directions}
              <span className="sr-only">{copy.newTab}</span>
            </a>
            <a
              href={googleBusinessUrl ?? googleMapsSearchUrl(content.practitioner.name, location)}
              target="_blank"
              rel="noopener"
              className="font-semibold text-sage-700 underline underline-offset-4"
            >
              {copy.infos.map}
              <span className="sr-only">{copy.newTab}</span>
            </a>
          </div>
        </InfoRow>
      );
    case "train":
      return text(TrainFront, labels.train, access.train);
    case "bus":
      return text(Bus, labels.bus, access.bus);
    case "parking":
      return text(SquareParking, labels.parking, access.parking);
    case "pmr":
      return text(Accessibility, labels.accessibility, access.accessibility);
  }
}
