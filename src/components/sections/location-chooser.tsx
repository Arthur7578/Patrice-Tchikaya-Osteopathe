"use client";

import { ChevronDown, LocateFixed } from "lucide-react";
import { useState, useSyncExternalStore } from "react";
import { buttonVariants } from "@/components/ui/button";
import { LocationNumber } from "@/components/ui/location-number";
import type { Geo } from "@/lib/content/types";
import { distanceKm } from "@/lib/luxembourg-map";
import { cn } from "@/lib/utils";

export type ChooserLocation = { id: string; place: string; hint: string | null; geo: Geo | null };
/** Textes déjà traduits (règle 1 : ni getCopy ni fonction) ; `distance` contient « {km} ». */
export type ChooserLabels = {
  nav: string;
  link: string;
  locate: string;
  locating: string;
  nearest: string;
  distance: string;
  error: string;
  privacy: string;
};

type State = { status: "idle" | "locating" | "error" } | { status: "done"; distances: Record<string, number> };

const noSubscribe = () => () => {};
const canLocate = () => "geolocation" in navigator;
const serverCannotLocate = () => false;

/**
 * Cartes de choix d'un cabinet (plusieurs cabinets) : numéro, lieu, conseil, lien vers le bloc du cabinet. Avec JS et
 * la géolocalisation du navigateur, un bouton « le plus proche de moi » affiche la distance à vol d'oiseau de chaque
 * cabinet et signale le plus proche : le visiteur choisit seul, sans connaître la géographie du pays. La position ne
 * quitte jamais l'appareil (calcul local, aucune requête) et n'est demandée qu'au clic (DECISIONS 06/12/2026). Sans JS
 * ou sans géolocalisation : les cartes seules, sans bouton.
 */
export function LocationChooser({ locations, labels }: { locations: ChooserLocation[]; labels: ChooserLabels }) {
  const supported = useSyncExternalStore(noSubscribe, canLocate, serverCannotLocate);
  const [state, setState] = useState<State>({ status: "idle" });
  const located = locations.filter((l): l is ChooserLocation & { geo: Geo } => l.geo !== null);

  const locate = () => {
    setState({ status: "locating" });
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const here = { latitude: coords.latitude, longitude: coords.longitude };
        setState({ status: "done", distances: Object.fromEntries(located.map((l) => [l.id, distanceKm(here, l.geo)])) });
      },
      () => setState({ status: "error" }),
      { maximumAge: 600_000, timeout: 15_000 },
    );
  };

  const distances = state.status === "done" ? state.distances : null;
  const nearest = distances ? Object.entries(distances).sort((a, b) => a[1] - b[1])[0]?.[0] : undefined;
  const message = { idle: labels.privacy, locating: labels.locating, error: labels.error, done: null }[state.status];

  return (
    <nav aria-label={labels.nav} className="mt-6">
      {supported && located.length > 1 && (
        <div className="mb-4">
          <button
            type="button"
            onClick={locate}
            disabled={state.status === "locating"}
            className={cn(buttonVariants({ variant: "secondary", size: "md" }), "max-sm:h-auto max-sm:min-h-11 max-sm:w-full max-sm:whitespace-normal max-sm:py-2 max-sm:text-center")}
          >
            <LocateFixed aria-hidden="true" />
            {labels.locate}
          </button>
          <p aria-live="polite" className="mt-2 text-xs text-slate-500">
            {message}
          </p>
        </div>
      )}
      <ol className="grid gap-3 sm:grid-cols-2">
        {locations.map((location, i) => {
          const km = distances?.[location.id];
          const isNearest = location.id === nearest;
          return (
            <li key={location.id}>
              <a
                href={`#${location.id}`}
                className={cn(
                  "flex h-full flex-col rounded-xl border bg-sage-50 p-4 hover:border-sage-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage-700",
                  isNearest ? "border-sage-700 ring-1 ring-sage-700" : "border-sage-200",
                )}
              >
                <span className="flex flex-wrap items-center gap-2 font-semibold text-ink">
                  <LocationNumber n={i + 1} />
                  {location.place}
                  {isNearest && (
                    <span className="rounded-full bg-sage-700 px-2 py-0.5 text-xs font-semibold text-white">{labels.nearest}</span>
                  )}
                </span>
                {km !== undefined && (
                  <span className="mt-1 text-sm font-medium text-sage-800">{labels.distance.replace("{km}", String(Math.max(1, Math.round(km))))}</span>
                )}
                {location.hint && <span className="mt-2 text-sm text-pretty text-slate-600">{location.hint}</span>}
                <span className="mt-auto inline-flex items-center gap-1 pt-3 text-sm font-semibold text-sage-700">
                  {labels.link}
                  <ChevronDown aria-hidden="true" className="size-4" />
                </span>
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
