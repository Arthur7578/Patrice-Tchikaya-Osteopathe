import { Phone, X } from "lucide-react";
import type { ReactNode } from "react";
import { getCopy } from "@/content/ui-copy";
import { withColon } from "@/lib/content/format";
import { cabinetPhones } from "@/lib/content/locations";
import type { SiteContent } from "@/lib/content/types";
import { cn } from "@/lib/utils";

/** Identifiant de la fenêtre « Quel cabinet appeler ? », rendue une fois par page (layout). */
export const CALL_CHOICE_ID = "choix-appel";

/** Plusieurs cabinets avec chacun leur numéro : un bouton « Appeler » doit laisser choisir le cabinet. */
export const hasCallChoice = (content: SiteContent) => cabinetPhones(content).length > 1;

/**
 * Bouton « Appeler » : un seul numéro, lien `tel:` direct (numéro principal) ; plusieurs cabinets avec un numéro,
 * bouton qui ouvre « Quel cabinet appeler ? » (`CallChoice`). Fenêtre en `popover` natif du navigateur : aucun
 * JavaScript, fermeture par Échap ou en touchant à côté (DECISIONS 06/12/2026).
 */
export function CallAction({ content, className, iconClassName }: { content: SiteContent; className?: string; iconClassName?: string }) {
  const copy = getCopy(content.locale);
  const { contact } = content;
  const icon = <Phone aria-hidden="true" className={iconClassName} />;
  if (hasCallChoice(content))
    return (
      <button type="button" popoverTarget={CALL_CHOICE_ID} className={className}>
        {icon}
        {copy.cta.callChoose}
      </button>
    );
  return (
    <a href={`tel:${contact.phoneE164}`} className={className}>
      {icon}
      {copy.cta.call(contact.phoneDisplay)}
    </a>
  );
}

/**
 * Numéro(s) à appeler dans un texte d'aide (FAQ, motifs, paiement) : le numéro principal, ou ceux de chaque cabinet
 * (« Luxembourg-Gare : … », ou « Luxembourg-Gare … » en ligne), jamais le mobile. `inline` : sur une ligne, séparés par « · » ; sinon un par ligne.
 */
export function CallNumbers({
  content,
  linkClassName,
  inline = false,
  icon = false,
}: {
  content: SiteContent;
  linkClassName: string;
  inline?: boolean;
  icon?: boolean;
}) {
  const phones = cabinetPhones(content);
  const { contact } = content;
  const items: { key: string; label: ReactNode; e164: string }[] =
    phones.length > 1
      ? phones.map((p) => ({
          key: p.id,
          // Dans une phrase qui finit déjà par « : », pas de second deux-points : « Dudelange +352 … ».
          label: `${inline ? p.place : withColon(p.place, content.locale)} ${p.phone.display}`,
          e164: p.phone.e164,
        }))
      : [{ key: "main", label: contact.phoneDisplay, e164: contact.phoneE164 }];
  const links = items.map((item) => (
    <a key={item.key} href={`tel:${item.e164}`} className={linkClassName}>
      {icon && <Phone aria-hidden="true" className="size-4 shrink-0" />}
      {item.label}
    </a>
  ));
  if (inline) return <>{links.flatMap((link, i) => (i === 0 ? [link] : [<span key={`sep-${i}`}>{" · "}</span>, link]))}</>;
  return <span className="mt-4 flex flex-col gap-2">{links}</span>;
}

/**
 * Fenêtre « Quel cabinet appeler ? » (une par page, dans le layout) : un grand bouton par cabinet avec son numéro.
 * Panneau en bas d'écran sur mobile, centré au-delà. Rien avec un seul numéro.
 */
export function CallChoice({ content }: { content: SiteContent }) {
  if (!hasCallChoice(content)) return null;
  const copy = getCopy(content.locale);
  return (
    <div
      id={CALL_CHOICE_ID}
      popover="auto"
      aria-labelledby={`${CALL_CHOICE_ID}-title`}
      className="fixed inset-x-0 top-auto bottom-0 m-0 w-full max-w-none rounded-t-3xl border-0 bg-white p-0 text-ink shadow-2xl backdrop:bg-ink/40 sm:inset-0 sm:m-auto sm:h-fit sm:max-w-sm sm:rounded-3xl"
    >
      <div className="p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between gap-4">
          <p id={`${CALL_CHOICE_ID}-title`} className="text-lg font-semibold">
            {copy.cta.callSheetTitle}
          </p>
          <button
            type="button"
            popoverTarget={CALL_CHOICE_ID}
            popoverTargetAction="hide"
            className="inline-flex size-11 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-sage-700"
          >
            <X aria-hidden="true" className="size-5" />
            <span className="sr-only">{copy.cta.callSheetClose}</span>
          </button>
        </div>
        <ul className="mt-3 flex flex-col gap-3">
          {cabinetPhones(content).map((p) => (
            <li key={p.id}>
              <a
                href={`tel:${p.phone.e164}`}
                className={cn(
                  "flex min-h-14 items-center gap-4 rounded-2xl border border-sage-200 bg-sage-50 px-4 py-3 hover:border-sage-400",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage-700",
                )}
              >
                <Phone aria-hidden="true" className="size-5 shrink-0 text-sage-700" />
                <span className="flex flex-col">
                  <span className="font-semibold">{p.place}</span>
                  <span className="text-slate-600 tabular-nums">{p.phone.display}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
