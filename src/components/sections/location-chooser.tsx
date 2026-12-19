"use client";

import { LocateFixed } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { KeyboardEvent, ReactNode } from "react";
import type { Geo } from "@/lib/content/types";
import { distanceKm } from "@/lib/distance";
import { cn } from "@/lib/utils";

/** `anchors` : autres ancres de la fiche (ex. `acces`), qui l'affichent aussi quand l'adresse les vise. */
export type ChooserLocation = { id: string; place: string; geo: Geo | null; anchors?: string[] };
/** Textes déjà traduits (règle 1 : ni getCopy ni fonction) ; `distance` contient « {km} ». */
export type ChooserLabels = {
  nav: string;
  locate: string;
  locating: string;
  nearest: string;
  distance: string;
  distanceNote: string;
  error: string;
  privacy: string;
};

/** Cabinet le plus proche (plus petite distance). */
const closestId = (distances: Record<string, number>) => Object.entries(distances).sort((a, b) => a[1] - b[1])[0]?.[0];

type State = { status: "idle" | "locating" | "error" } | { status: "done"; distances: Record<string, number> };

const noSubscribe = () => () => {};
const canLocate = () => "geolocation" in navigator;
const isClient = () => true;
const isServer = () => false;
const subscribeHash = (onChange: () => void) => {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
};
const currentHash = () => window.location.hash;
const noHash = () => "";

/**
 * Choix du cabinet (plusieurs cabinets) : un onglet par cabinet, côte à côte dans un sélecteur segmenté (les options
 * se voient d'un coup d'œil), puis la fiche du cabinet choisi (plan, adresse et itinéraire, téléphone, horaires,
 * accès), rendue par le serveur (`panels`). Seule la fiche change.
 * « Le plus proche de moi » (`locate`, masqué pour l'instant : DECISIONS 06/12/2026) : distance à vol d'oiseau de chaque
 * cabinet, et sélection du plus proche. La position ne quitte jamais l'appareil (calcul local, aucune requête) et n'est
 * demandée qu'au clic.
 * Sans JS (et au rendu serveur) : liens vers chaque fiche, toutes affichées les unes sous les autres.
 */
export function LocationChooser({
  locations,
  labels,
  panels,
  locate: canOfferLocate = false,
}: {
  locations: ChooserLocation[];
  labels: ChooserLabels;
  panels: ReactNode[];
  locate?: boolean;
}) {
  const interactive = useSyncExternalStore(noSubscribe, isClient, isServer);
  const supported = useSyncExternalStore(noSubscribe, canLocate, isServer);
  const hash = useSyncExternalStore(subscribeHash, currentHash, noHash);
  const [state, setState] = useState<State>({ status: "idle" });
  // Choix du visiteur ; un nouveau lien vers une ancre (#id d'un cabinet) l'annule.
  const [picked, setPicked] = useState<number | null>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const located = locations.filter((l): l is ChooserLocation & { geo: Geo } => l.geo !== null);

  const hashIndex = locations.findIndex((l) => [l.id, ...(l.anchors ?? [])].some((id) => `#${id}` === hash));
  const selected = picked ?? Math.max(0, hashIndex);
  const select = (index: number) => setPicked(index);

  useEffect(() => {
    const reset = () => setPicked(null);
    window.addEventListener("hashchange", reset);
    return () => window.removeEventListener("hashchange", reset);
  }, []);

  // Arrivée par un lien vers un cabinet (#id ou une ancre de sa fiche) : sa fiche vient d'être affichée, on ramène la
  // cible à l'écran (les fiches qui la précèdent viennent d'être masquées).
  useEffect(() => {
    if (interactive && hashIndex > 0) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [interactive, hashIndex, hash]);

  const distances = state.status === "done" ? state.distances : null;
  const nearest = distances ? closestId(distances) : undefined;
  // Rien tant que le visiteur n'a rien demandé ; la confidentialité est rappelée pendant que le navigateur demande l'accord.
  const message = { idle: null, locating: `${labels.locating} ${labels.privacy}`, error: labels.error, done: labels.distanceNote }[state.status];

  const locate = () => {
    setState({ status: "locating" });
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const here = { latitude: coords.latitude, longitude: coords.longitude };
        const found = Object.fromEntries(located.map((l) => [l.id, distanceKm(here, l.geo)]));
        setState({ status: "done", distances: found });
        select(Math.max(0, locations.findIndex((l) => l.id === closestId(found))));
      },
      () => setState({ status: "error" }),
      { maximumAge: 600_000, timeout: 15_000 },
    );
  };

  // Onglets (motif WAI-ARIA) : flèches, Début et Fin déplacent le focus et changent de fiche.
  const onKeyDown = (event: KeyboardEvent) => {
    const last = locations.length - 1;
    const next = { ArrowDown: selected + 1, ArrowRight: selected + 1, ArrowUp: selected - 1, ArrowLeft: selected - 1, Home: 0, End: last }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const index = (next + locations.length) % locations.length;
    select(index);
    tabs.current[index]?.focus();
  };

  const tabContent = (location: ChooserLocation) => {
    const km = distances?.[location.id];
    return (
      <>
        <span className="flex min-w-0 flex-col items-center">
          <span className="font-semibold text-ink">{location.place}</span>
          {km !== undefined && (
            <span className="text-sm text-slate-600">
              {labels.distance.replace("{km}", String(Math.max(1, Math.round(km))))}
              {location.id === nearest && (
                <span className="ml-2 rounded-full bg-sage-700 px-2 py-0.5 text-xs font-semibold text-white">{labels.nearest}</span>
              )}
            </span>
          )}
        </span>
      </>
    );
  };
  const tabClass = (active: boolean) =>
    cn(
      "flex w-full items-center gap-3 rounded-xl border px-3 py-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage-700 motion-reduce:transition-none",
      "min-h-12 justify-center text-center text-balance",
      active ? "border-sage-700 bg-white shadow-sm" : "border-transparent hover:border-sage-300 hover:bg-white/70",
    );
  // Sélecteur segmenté : les cabinets côte à côte sur un rail teinté, le choisi en blanc et bordé.
  const listClass = "grid auto-cols-fr grid-flow-col gap-1 rounded-2xl bg-sage-100 p-1";

  return (
    <div className="mt-6 overflow-hidden rounded-2xl border border-sage-200">
      <div className="bg-sage-50 p-2">
        <div className="flex flex-col gap-3">
          {interactive ? (
            <div role="tablist" aria-label={labels.nav} aria-orientation="horizontal" className={listClass}>
              {locations.map((location, i) => (
                <button
                  key={location.id}
                  ref={(el) => {
                    tabs.current[i] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`${location.id}-tab`}
                  aria-selected={i === selected}
                  aria-controls={location.id}
                  tabIndex={i === selected ? 0 : -1}
                  onClick={() => select(i)}
                  onKeyDown={onKeyDown}
                  className={tabClass(i === selected)}
                >
                  {tabContent(location)}
                </button>
              ))}
            </div>
          ) : (
            <nav aria-label={labels.nav}>
              <ul className={listClass}>
                {locations.map((location) => (
                  <li key={location.id}>
                    <a href={`#${location.id}`} className={tabClass(false)}>
                      {tabContent(location)}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>
        {canOfferLocate && supported && located.length > 1 && (
          <div className="mt-2">
            <button
              type="button"
              onClick={locate}
              disabled={state.status === "locating"}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg text-left text-sm font-semibold text-sage-800 underline underline-offset-4 hover:text-sage-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage-700 disabled:opacity-60"
            >
              <LocateFixed aria-hidden="true" className="size-4 shrink-0" />
              {labels.locate}
            </button>
            <p aria-live="polite" className="text-xs text-slate-600">
              {message}
            </p>
          </div>
        )}
      </div>
      {locations.map((location, i) => (
        <div
          key={location.id}
          id={location.id}
          role={interactive ? "tabpanel" : undefined}
          aria-labelledby={interactive ? `${location.id}-tab` : undefined}
          hidden={interactive && i !== selected}
          // Avec les onglets, le titre de la fiche (h3) ne sert plus qu'aux lecteurs d'écran : l'onglet nomme le cabinet.
          className={cn("scroll-mt-20 bg-white p-5 md:p-6 [&[role=tabpanel]>h3]:sr-only", i > 0 && !interactive && "border-t border-sage-200")}
        >
          {panels[i]}
        </div>
      ))}
    </div>
  );
}
