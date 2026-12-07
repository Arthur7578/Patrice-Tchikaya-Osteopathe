import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Reveal } from "@/components/ui/reveal";
import { Section } from "@/components/ui/section";
import { Eyebrow } from "@/components/ui/eyebrow";
import { localePath } from "@/config/i18n";
import { getCopy } from "@/content/ui-copy";
import { MOTIF_ICONS, type MotifIconName } from "@/lib/icons";
import type { SiteContent } from "@/lib/content/types";
import { placeNames } from "@/lib/content/locations";
import { CallNumbers } from "@/components/ui/call-action";

export function Motifs({ content }: { content: SiteContent }) {
  const copy = getCopy(content.locale);
  const { motifs } = content;

  return (
    <Section id="motifs" labelledBy="motifs-title">
      <Eyebrow>{copy.motifs.eyebrow}</Eyebrow>
      <h2 id="motifs-title" className="mt-3 text-3xl font-bold tracking-tight text-balance text-ink md:text-4xl">
        {copy.motifs.title(placeNames(content))}
      </h2>
      <p className="mt-4 max-w-2xl text-lg text-pretty text-slate-600">{copy.motifs.intro(placeNames(content))}</p>

      <ul className="mt-10 grid gap-6 sm:grid-cols-2">
        {motifs.map((motif, i) => {
          const Icon = MOTIF_ICONS[motif.icon as MotifIconName];
          return (
            <li key={motif.slug}>
              <Reveal delay={i * 0.08}>
                <article className="flex h-full flex-col rounded-2xl border border-slate-200/80 bg-white p-6 transition hover:-translate-y-0.5 hover:border-sage-200 hover:shadow-md motion-reduce:transform-none md:p-8">
                  <span className="grid size-12 place-items-center rounded-xl bg-sage-100 text-sage-700">
                    <Icon aria-hidden="true" className="size-6" />
                  </span>
                  <h3 className="mt-4 text-lg font-semibold text-ink">{motif.title}</h3>
                  <p className="mt-2 leading-relaxed text-slate-600">{motif.description}</p>
                  {motif.page && (
                    <Link
                      href={localePath(content.locale, `/${motif.slug}`)}
                      className="mt-auto inline-flex items-center gap-1.5 self-start pt-5 font-semibold text-sage-700 underline-offset-4 hover:underline"
                    >
                      {copy.motifs.discover(motif.title)}
                      <ArrowRight aria-hidden="true" className="size-4" />
                    </Link>
                  )}
                </article>
              </Reveal>
            </li>
          );
        })}
      </ul>

      <p className="mt-8 text-slate-600">
        {copy.motifs.helpLine}{" "}
        <CallNumbers content={content} inline linkClassName="font-semibold whitespace-nowrap text-sage-700 underline underline-offset-4" />
      </p>
    </Section>
  );
}
