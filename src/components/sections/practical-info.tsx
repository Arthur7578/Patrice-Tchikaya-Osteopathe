import {
  Accessibility,
  Bus,
  CalendarDays,
  ChevronDown,
  Clock,
  Euro,
  Languages,
  MapPin,
  Phone,
  Receipt,
  Smartphone,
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
import { hasPerLocationBooking, isMobileLine, locationBooking, northToSouth, placeName } from "@/lib/content/locations";
import { LocationChooser } from "@/components/sections/location-chooser";
import { LocationNumber } from "@/components/ui/location-number";
import type { PracticeLocation, SiteContent } from "@/lib/content/types";
import { appleMapsDirectionsUrl, geoDirectionsUri, googleMapsDirectionsUrl } from "@/lib/maps";
import { DirectionsLink } from "@/components/ui/directions-link";
import { cn } from "@/lib/utils";
import Image from "next/image";
import { streetMap, type StreetMapImage } from "@/lib/street-map";
import { CallAction } from "@/components/ui/call-action";

const DL = "grid grid-cols-[auto_1fr] gap-x-4 gap-y-5";

/** Rubriques toujours visibles (`acces` = la ligne Adresse) ; les autres sont dans des blocs repliables (DECISIONS 2026-10-02). */
const ESSENTIAL_IDS = ["acces", "telephone", "duree", "tarif", "horaires"] as const satisfies readonly InfoRowId[];
type FoldedId = Exclude<InfoRowId, (typeof ESSENTIAL_IDS)[number]>;
const isEssential = (id: InfoRowId) => (ESSENTIAL_IDS as readonly InfoRowId[]).includes(id);

/**
 * Infos pratiques : l'essentiel (adresse, téléphone, durée, tarif, horaires) reste visible ; transports et
 * « bon à savoir » sont repliés dans des <details> (présents dans le HTML, sans JS). Ordre des lignes fixé dans le
 * code (`INFO_ROW_IDS`, `ACCESS_ROW_IDS`), jamais par Notion.
 * Un seul cabinet : adresse, téléphone et horaires sont des lignes comme les autres. Plusieurs cabinets (DECISIONS
 * 06/12/2026) : annonce du nombre de cabinets, puis un seul bloc de choix (LocationChooser : carte, un onglet par
 * cabinet, fiche du cabinet choisi avec son itinéraire), les infos communes (durée, tarif), et le mobile du praticien
 * en dernier recours.
 */
export function PracticalInfo({ content }: { content: SiteContent }) {
  const copy = getCopy(content.locale);
  const { contact, consultation, payment, languages, images, booking, locations } = content;
  const multi = locations.length > 1;
  // Ordre de lecture de la carte : du nord au sud.
  const ordered = northToSouth(locations);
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
          {isMobileLine(content, locations[0]!.phone) ? labels.phoneMobile : labels.phoneOffice}{" "}
          <a href={`tel:${locations[0]!.phone?.e164 ?? contact.phoneE164}`} className="whitespace-nowrap text-slate-600 hover:text-sage-700">
            {locations[0]!.phone?.display ?? contact.phoneDisplay}
          </a>
        </p>
        {/* Numéro du cabinet = mobile : pas de « Mobile, si le cabinet ne répond pas » (même numéro). */}
        {!isMobileLine(content, locations[0]!.phone) && <MobileLine content={content} />}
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
      {/* Mobile : un seul bloc blanc (photo, titre, cabinets, infos communes), puis la réservation. Desktop (lg) : le
          bloc s'efface (`contents`), ses parties se placent sur deux colonnes : à gauche titre et cabinets, à droite
          photo, infos communes et réservation, empilées (la dernière rangée, 1fr, absorbe la hauteur de la colonne
          gauche). L'ordre du HTML reste celui du mobile. DECISIONS 08/12/2026. */}
      <div className="grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:grid-rows-[auto_auto_auto_1fr] lg:gap-x-12">
        <div className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-6 md:p-8 lg:contents">
          {images.cabinet.src && (
            <div className="mb-6 aspect-[3/2] overflow-hidden rounded-2xl bg-sage-100 lg:col-start-2 lg:mb-0">
              <SiteImage
                image={images.cabinet}
                sizes="(min-width: 1152px) 440px, (min-width: 1024px) 40vw, 100vw"
                placeholder={<ImagePlaceholder />}
              />
            </div>
          )}
          <div className="min-w-0 lg:col-start-1 lg:row-span-4 lg:row-start-1">
            <Eyebrow>{copy.infos.eyebrow}</Eyebrow>
            <h2 id="infos-title" className="mt-3 text-3xl font-bold tracking-tight text-balance text-ink md:text-4xl">
              {copy.infos.title}
            </h2>
            {multi ? (
              <>
                <p className="mt-4 text-pretty text-slate-600">{copy.infos.locationsIntro(locations.length)}</p>
                {/* Les cabinets restent visibles ensemble (carte et onglets) ; la fiche du cabinet choisi s'affiche dessous. */}
                <LocationChooser
                  locations={ordered.map((l) => ({ id: l.id, place: placeName(l), geo: l.geo, anchors: l === locations[0] ? ["acces"] : [] }))}
                  labels={{
                    nav: copy.infos.chooseLabel,
                    locate: copy.infos.locate,
                    locating: copy.infos.locating,
                    nearest: copy.infos.nearest,
                    distance: copy.infos.distance,
                    distanceNote: copy.infos.distanceNote,
                    error: copy.infos.locateError,
                    privacy: copy.infos.locatePrivacy,
                    mapLabel: copy.infos.mapLabel(locations.filter((l) => l.geo).map(placeName)),
                    countries: copy.infos.countries,
                  }}
                  panels={ordered.map((location) => (
                    <LocationPanel
                      key={location.id}
                      content={content}
                      location={location}
                      anchor={location === locations[0] ? "acces" : undefined}
                    />
                  ))}
                />
              </>
            ) : (
              <dl className={`mt-8 ${DL}`}>
                {INFO_ROW_IDS.filter(isEssential).map((id) => (
                  <Fragment key={id}>{blocks[id]}</Fragment>
                ))}
              </dl>
            )}
          </div>
          <div className="mt-8 min-w-0 lg:col-start-2 lg:mt-0 lg:rounded-2xl lg:border lg:border-slate-200/80 lg:bg-white lg:p-8">
            {multi && (
              <>
                <h3 className="font-semibold text-ink">{copy.infos.sharedTitle(locations.length)}</h3>
                <dl className={`mt-5 ${DL}`}>
                  {INFO_ROW_IDS.filter(isEssential).map((id) => (
                    <Fragment key={id}>{blocks[id]}</Fragment>
                  ))}
                </dl>
              </>
            )}
            <div className={cn("divide-y divide-slate-200/80 border-y border-slate-200/80", multi && "mt-8")}>
              {!multi && <Folded title={copy.infos.transportTitle} rows={transportRows(content, locations[0]!)} />}
              <Folded
                title={copy.infos.moreTitle}
                rows={[
                  ...INFO_ROW_IDS.filter((id) => !isEssential(id)).map((id) => ({ id, label: foldedLabels[id as FoldedId], node: blocks[id] })),
                  // Plusieurs cabinets : le mobile du praticien, dernier recours, rangé ici plutôt qu'entre les cabinets.
                  ...(multi ? [{ id: "mobile", label: copy.infos.mobileLabel, node: mobileRow(content) }] : []),
                ]}
              />
            </div>
          </div>
        </div>

        <div id="rendez-vous" className="min-w-0 lg:col-start-2">
          <h3 className="text-lg font-semibold text-ink">{copy.infos.bookingTitle}</h3>
          {perLocationBooking ? (
            // Un lien de RDV par cabinet : un bouton par lieu, toujours un vrai lien (règle 6), sans agenda intégré.
            <div className="mt-4 rounded-2xl border border-slate-200/80 bg-white p-6 md:p-8">
              <p className="text-slate-600">{copy.infos.bookingExternalText}</p>
              <div className="mt-6 flex flex-col gap-3">
                {ordered.map((location) => (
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

/** Bouton « Appeler » du bloc de réservation : numéro principal, ou choix du cabinet (CallAction). */
function CallButton({ content }: { content: SiteContent }) {
  return (
    <CallAction content={content} className={cn(buttonVariants({ variant: "secondary", size: "lg" }), "max-sm:whitespace-normal max-sm:text-center")} />
  );
}

/** Ligne « Mobile » du bloc « Bon à savoir » (plusieurs cabinets) ; null sans mobile. */
function mobileRow(content: SiteContent): ReactNode {
  const { mobilePhone } = content.contact;
  if (!mobilePhone) return null;
  const copy = getCopy(content.locale);
  return (
    <InfoRow icon={Smartphone} label={copy.infos.mobileLabel}>
      <p className="text-slate-600">
        {/* Souligné : lien dans un texte, à distinguer autrement que par la couleur (axe link-in-text-block). */}
        <a href={`tel:${mobilePhone.e164}`} className="whitespace-nowrap underline underline-offset-4 hover:text-sage-700">
          {mobilePhone.display}
        </a>
      </p>
      <p className="text-sm text-slate-500">{copy.infos.mobileHint}</p>
    </InfoRow>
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
 * Fiche d'un cabinet (plusieurs cabinets), affichée par LocationChooser. Le titre ne sert qu'aux lecteurs d'écran et
 * au rendu sans JS (l'onglet nomme déjà le cabinet). Puis le plan du quartier (s'il a été généré), l'adresse et, juste
 * dessous, « Itinéraire », le numéro et, juste dessous, « Appeler » : même règle pour les deux, boutons de même taille
 * alignés sur le texte (DECISIONS 07/12/2026). À partir de `md`, chaque bouton passe à droite de son information,
 * toujours (jamais selon la longueur de l'adresse) ; les deux boutons forment une colonne (DECISIONS 08/12/2026). Puis les horaires de la semaine et « Venir au cabinet » replié.
 * `n` : numéro du cabinet (carte du pays seulement) ; `anchor` : ancre #acces (liens des guides), sur le cabinet
 * principal. Le conseil de choix (Notion) n'est pas affiché pour l'instant (DECISIONS 06/12/2026).
 */
function LocationPanel({ content, location, n, anchor }: { content: SiteContent; location: PracticeLocation; n?: number; anchor?: string }) {
  const copy = getCopy(content.locale);
  const { phone } = location;
  // Cabinet sans standard (Luxembourg-Gare) : son numéro est le mobile du praticien, annoncé comme tel.
  const mobile = isMobileLine(content, phone);
  const line = "grid grid-cols-[auto_1fr] items-start gap-x-3 text-slate-700 md:items-center";
  const icon = "mt-0.5 size-5 shrink-0 text-sage-700 md:mt-0";
  // md+ : information à gauche (elle se replie dans sa colonne si besoin), bouton à droite, centré sur elle.
  const body = "min-w-0 md:grid md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:gap-x-6";
  const action = "mt-2 min-w-36 px-4 md:mt-0";
  const map = streetMap(location.id, location.geo);
  return (
    <>
      <h3 className="flex items-center gap-2 text-xl font-semibold text-ink">
        {n !== undefined && <LocationNumber n={n} />}
        {location.name}
      </h3>
      {map && <StreetMap content={content} location={location} map={map} />}
      <div id={anchor} className={cn("mt-4 scroll-mt-20 space-y-4", !map && "in-[[role=tabpanel]]:mt-0")}>
        {/* <div> et non <p> : <address> est un bloc, interdit dans un paragraphe (erreur d'hydratation). */}
        <div className={line}>
          <MapPin aria-hidden="true" className={icon} />
          <div className={body}>
            <span className="sr-only">{copy.infos.labels.address}</span>
            <address className="not-italic">
              {location.street}
              <br />
              {location.postalCode} {location.locality}
            </address>
            <Directions content={content} location={location} className={action} />
          </div>
        </div>
        {/* Cabinet sans ligne propre : ni numéro ni bouton (jamais le numéro d'un autre cabinet) ; le mobile suit. */}
        {phone && (
          <div className={line}>
            {mobile ? <Smartphone aria-hidden="true" className={icon} /> : <Phone aria-hidden="true" className={icon} />}
            <div className={body}>
              <span className="sr-only">{mobile ? copy.infos.mobileLabel : copy.infos.labels.phone}</span>
              <p className="tabular-nums">{phone.display}</p>
              <a href={`tel:${phone.e164}`} className={cn(buttonVariants({ variant: "secondary", size: "md" }), action)}>
                <Phone aria-hidden="true" />
                {copy.infos.callShort}
              </a>
            </div>
          </div>
        )}
      </div>
      <dl className={`mt-6 ${DL}`}>{hoursRow(content, location)}</dl>
      <div className="mt-6 border-t border-slate-200/80">
        <Folded title={copy.infos.transportTitle} headingLevel={4} rows={transportRows(content, location)} />
      </div>
    </>
  );
}

/**
 * Plan du quartier d'un cabinet (image fixe OpenStreetMap, `npm run maps:build`) avec son repère au centre ; un toucher
 * ouvre l'itinéraire, comme le bouton. Crédit OpenStreetMap dessous (licence ODbL).
 */
function StreetMap({ content, location, map }: { content: SiteContent; location: PracticeLocation; map: StreetMapImage }) {
  const copy = getCopy(content.locale);
  return (
    <figure>
      <DirectionsLink
        urls={directionsUrls(location)}
        cabinet={location.id}
        newTab={copy.newTab}
        icon={false}
        className="relative block overflow-hidden rounded-xl border border-slate-200/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage-700"
      >
        <Image
          src={map.src}
          width={map.width}
          height={map.height}
          alt={copy.infos.streetMapAlt(placeName(location))}
          // Déjà compressée (webp) ; pas de ré-encodage par l'optimiseur, qui rendait les noms de rues flous.
          unoptimized
          className="aspect-[2/1] h-auto w-full object-cover"
        />
        <MapPin
          aria-hidden="true"
          className="absolute top-1/2 left-1/2 size-9 -translate-x-1/2 -translate-y-full fill-sage-700 stroke-white drop-shadow"
          strokeWidth={1.5}
        />
      </DirectionsLink>
      <figcaption className="mt-1 text-right text-xs text-slate-500">{copy.infos.mapCredit}</figcaption>
    </figure>
  );
}

/** Liens d'itinéraire d'un cabinet, selon l'appareil (DirectionsLink). */
const directionsUrls = (location: PracticeLocation) => ({
  web: googleMapsDirectionsUrl(location),
  apple: appleMapsDirectionsUrl(location),
  android: geoDirectionsUri(location),
});

/** Bouton « Itinéraire » d'un cabinet : ouvre l'application de navigation du visiteur (DirectionsLink). */
function Directions({ content, location, className }: { content: SiteContent; location: PracticeLocation; className?: string }) {
  const copy = getCopy(content.locale);
  return (
    <DirectionsLink
      urls={directionsUrls(location)}
      cabinet={location.id}
      newTab={copy.newTab}
      className={cn(buttonVariants({ variant: "secondary", size: "md" }), className)}
    >
      {copy.infos.directions}
    </DirectionsLink>
  );
}

/** « Lundi : 08:30–19:00 » → jour et horaires ; null si la ligne n'a pas cette forme (« Fermé les jours fériés »). */
export const splitHoursLine = (line: string): { day: string; hours: string } | null => {
  const match = /^([^:]+?)\s?:\s+(.+)$/.exec(line);
  return match ? { day: match[1]!, hours: match[2]! } : null;
};

/**
 * Horaires d'un cabinet, toute la semaine (on réserve souvent pour dans quelques jours) : jours et horaires en deux
 * colonnes alignées, chiffres à chasse fixe. Une ligne sans « jour : horaires » occupe les deux colonnes. Null sans
 * horaires.
 */
function hoursRow(content: SiteContent, location: PracticeLocation): ReactNode {
  if (location.openingHoursLines.length === 0) return null;
  return (
    <InfoRow icon={CalendarDays} label={getCopy(content.locale).infos.labels.hours}>
      <div className="mt-1 grid grid-cols-[auto_1fr] gap-x-4 gap-y-0.5 text-slate-600">
        {location.openingHoursLines.map((line) => {
          const parts = splitHoursLine(line);
          return parts ? (
            <p key={line} className="col-span-2 grid grid-cols-subgrid">
              <span>{parts.day}</span>{" "}
              <span className="tabular-nums">{parts.hours}</span>
            </p>
          ) : (
            <p key={line} className="col-span-2">
              {line}
            </p>
          );
        })}
      </div>
    </InfoRow>
  );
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
  const { access } = location;
  const copy = getCopy(content.locale);
  const { labels } = copy.infos;
  const text = (icon: typeof Bus, label: string, value: string | null) =>
    value && (
      <InfoRow icon={icon} label={label}>
        <p className="text-slate-600">{value}</p>
      </InfoRow>
    );

  switch (id) {
    case "adresse": {
      const map = streetMap(location.id, location.geo);
      return (
        <InfoRow icon={MapPin} label={labels.address} id={anchor}>
          <address className="not-italic text-slate-600">
            {location.street}
            <br />
            {location.postalCode} {location.locality}
          </address>
          <Directions content={content} location={location} className="mt-3 max-sm:w-full" />
          {/* Un seul cabinet : le plan du quartier sous l'adresse (plusieurs : en tête de la fiche du cabinet). */}
          {map && (
            <div className="mt-4">
              <StreetMap content={content} location={location} map={map} />
            </div>
          )}
        </InfoRow>
      );
    }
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
