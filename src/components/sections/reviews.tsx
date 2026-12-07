import { ArrowUpRight, ChevronDown } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/eyebrow";
import { GoogleMapsAttribution } from "@/components/ui/google-maps-attribution";
import { Reveal } from "@/components/ui/reveal";
import { Section } from "@/components/ui/section";
import { StarRating } from "@/components/ui/star-rating";
import { getCopy } from "@/content/ui-copy";
import { formatRating, formatReviewDate } from "@/lib/content/format";
import { placeName } from "@/lib/content/locations";
import type { SiteContent } from "@/lib/content/types";
import { cn } from "@/lib/utils";

const SHORT_LINK = "https://g.page/r/";

type PlaceItem = { id: string; place: string; url: string; name: string };

/**
 * Plusieurs fiches Google : un seul bouton par action, qui déplie le choix du cabinet (<details> natif, sans JS, comme
 * la FAQ). Un seul menu ouvert à la fois (même `name`). Chaque lien affiche le lieu ; son nom accessible reprend
 * l'action (« Voir les avis Google (Dudelange) ») pour rester clair hors contexte.
 */
function PlaceMenu({ label, items, newTab, summaryClassName }: { label: string; items: PlaceItem[]; newTab: string; summaryClassName: string }) {
  return (
    <details name="avis-google" className="group">
      <summary className={cn(summaryClassName, "cursor-pointer list-none [&::-webkit-details-marker]:hidden")}>
        {label}
        <ChevronDown aria-hidden="true" className="size-4 transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none" />
      </summary>
      <ul className="mt-3 flex flex-col gap-1 rounded-2xl border border-slate-200/80 bg-white p-2">
        {items.map((item) => (
          <li key={item.id}>
            <a
              href={item.url}
              target="_blank"
              rel="noopener"
              aria-label={`${item.name} ${newTab}`}
              className="flex min-h-11 items-center justify-between gap-4 rounded-xl px-4 font-semibold text-ink hover:bg-sage-50 focus-visible:outline-2 focus-visible:outline-sage-700"
            >
              {item.place}
              <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-sage-700" />
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}

export function Reviews({ content }: { content: SiteContent }) {
  const copy = getCopy(content.locale);
  const { reviews, rating } = content;
  if (reviews.length === 0) return null;

  // Une fiche Google par cabinet : avec plusieurs fiches, chaque lien porte le nom du lieu.
  const profiles = content.locations.flatMap((l) => (l.googleBusinessUrl ? [{ url: l.googleBusinessUrl, place: placeName(l), id: l.id }] : []));
  const named = profiles.length > 1;
  // « Laisser un avis » : seulement pour les liens courts g.page/r/…, qui ouvrent le formulaire avec « /review ».
  const reviewable = profiles.filter((p) => p.url.startsWith(SHORT_LINK));

  return (
    <Section id="avis" labelledBy="reviews-title">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <Eyebrow>{copy.reviews.eyebrow}</Eyebrow>
          <h2 id="reviews-title" className="mt-3 text-3xl font-bold tracking-tight text-balance text-ink md:text-4xl">
            {copy.reviews.title}
          </h2>
        </div>
        {rating && (
          <div className="flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-4">
            <p className="text-5xl font-extrabold text-ink">{formatRating(rating.value, content.locale)}</p>
            <div>
              <StarRating locale={content.locale} value={rating.value} />
              <p className="mt-1 text-sm text-slate-500">
                {rating.count ? copy.reviews.ratingCount(rating.count) : copy.reviews.ratingLabel} {copy.ratingOn}{" "}
                <GoogleMapsAttribution />
              </p>
            </div>
          </div>
        )}
      </div>

      <div
        tabIndex={0}
        aria-label={copy.reviews.listLabel}
        className="relative mt-10 -mx-4 flex gap-4 overflow-x-auto px-4 pb-4 snap-x snap-mandatory md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0 md:pb-0"
      >
        {reviews.map((review, i) => (
          <Reveal key={`${review.author}-${review.date}`} delay={i * 0.08} className="w-[85%] shrink-0 snap-start md:w-auto">
            <figure className="h-full rounded-2xl border border-slate-200/80 bg-white p-6 md:p-8">
              {review.rating !== null && <StarRating locale={content.locale} value={review.rating} showValue />}
              <blockquote className="mt-4 leading-relaxed text-slate-600">{review.text}</blockquote>
              <figcaption className="mt-4 text-sm text-slate-500">
                <span className="font-semibold text-ink">{review.author}</span>
                {formatReviewDate(review.date, content.locale) && <> · {formatReviewDate(review.date, content.locale)}</>}
                {" · "}
                {copy.reviews.source}
                {review.translated && <> · {copy.reviews.translated}</>}
              </figcaption>
            </figure>
          </Reveal>
        ))}
      </div>

      {profiles.length > 0 && (
        <div className="mt-8 flex flex-wrap items-start gap-x-6 gap-y-4">
          {named ? (
            <>
              <PlaceMenu
                label={copy.reviews.seeAll}
                newTab={copy.newTab}
                summaryClassName={cn(buttonVariants({ variant: "secondary" }))}
                items={profiles.map((p) => ({ id: p.id, place: p.place, url: p.url, name: copy.reviews.seeAllAt(p.place) }))}
              />
              {reviewable.length > 0 && (
                <PlaceMenu
                  label={copy.reviews.leaveReview}
                  newTab={copy.newTab}
                  summaryClassName="inline-flex h-11 items-center gap-2 font-semibold text-sage-700 underline underline-offset-4"
                  items={reviewable.map((p) => ({ id: p.id, place: p.place, url: `${p.url}/review`, name: copy.reviews.leaveReviewAt(p.place) }))}
                />
              )}
            </>
          ) : (
            profiles.map(({ url, id }) => (
              <div key={id} className="flex flex-wrap items-center gap-6">
                <a href={url} target="_blank" rel="noopener" className={cn(buttonVariants({ variant: "secondary" }))}>
                  {copy.reviews.seeAll}
                  <ArrowUpRight aria-hidden="true" />
                  <span className="sr-only">{copy.newTab}</span>
                </a>
                {url.startsWith(SHORT_LINK) && (
                  <a href={`${url}/review`} target="_blank" rel="noopener" className="font-semibold text-sage-700 underline underline-offset-4">
                    {copy.reviews.leaveReview}
                    <span className="sr-only">{copy.newTab}</span>
                  </a>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </Section>
  );
}
