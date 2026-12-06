"use client";

import { LocateFixed } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { KeyboardEvent, ReactNode } from "react";
import type { Geo } from "@/lib/content/types";
import { distanceKm, LUXEMBOURG_OUTLINE, projectLuxembourg } from "@/lib/luxembourg-map";
import { cn } from "@/lib/utils";

export type ChooserLocation = { id: string; place: string; geo: Geo | null };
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
  mapLabel: string;
  countries: { belgium: string; germany: string; france: string };
};

/** Cabinet le plus proche (plus petite distance). */
const closestId = (distances: Record<string, number>) => Object.entries(distances).sort((a, b) => a[1] - b[1])[0]?.[0];

const COUNTRY = "fill-slate-600 text-[9px] font-semibold uppercase tracking-wider";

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
 * Choix du cabinet (plusieurs cabinets) : carte du pays avec un repère numéroté par cabinet, un onglet par cabinet,
 * puis la fiche du cabinet choisi (adresse et itinéraire, téléphone, horaires, accès), rendue par le serveur
 * (`panels`). Les deux cabinets restent visibles en permanence dans les onglets et sur la carte ; seule la fiche change.
 * « Le plus proche de moi » : distance à vol d'oiseau de chaque cabinet, et sélection du plus proche. La position ne
 * quitte jamais l'appareil (calcul local, aucune requête) et n'est demandée qu'au clic (DECISIONS 06/12/2026).
 * Sans JS (et au rendu serveur) : liens vers chaque fiche, toutes affichées les unes sous les autres.
 */
export function LocationChooser({
  locations,
  labels,
  panels,
}: {
  locations: ChooserLocation[];
  labels: ChooserLabels;
  panels: ReactNode[];
}) {
  const interactive = useSyncExternalStore(noSubscribe, isClient, isServer);
  const supported = useSyncExternalStore(noSubscribe, canLocate, isServer);
  const hash = useSyncExternalStore(subscribeHash, currentHash, noHash);
  const [state, setState] = useState<State>({ status: "idle" });
  // Choix du visiteur ; un nouveau lien vers une ancre (#id d'un cabinet) l'annule.
  const [picked, setPicked] = useState<number | null>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const located = locations.filter((l): l is ChooserLocation & { geo: Geo } => l.geo !== null);

  const hashIndex = locations.findIndex((l) => `#${l.id}` === hash);
  const selected = picked ?? Math.max(0, hashIndex);
  const select = (index: number) => setPicked(index);

  useEffect(() => {
    const reset = () => setPicked(null);
    window.addEventListener("hashchange", reset);
    return () => window.removeEventListener("hashchange", reset);
  }, []);

  // Arrivée par un lien vers un cabinet (#id) : sa fiche vient d'être affichée, on la ramène à l'écran.
  useEffect(() => {
    if (interactive && hashIndex > 0) document.getElementById(locations[hashIndex]!.id)?.scrollIntoView();
  }, [interactive, hashIndex, locations]);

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

  // Onglets verticaux (motif WAI-ARIA) : flèches, Début et Fin déplacent le focus et changent de fiche.
  const onKeyDown = (event: KeyboardEvent) => {
    const last = locations.length - 1;
    const next = { ArrowDown: selected + 1, ArrowRight: selected + 1, ArrowUp: selected - 1, ArrowLeft: selected - 1, Home: 0, End: last }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const index = (next + locations.length) % locations.length;
    select(index);
    tabs.current[index]?.focus();
  };

  const tabContent = (location: ChooserLocation, i: number) => {
    const km = distances?.[location.id];
    const active = interactive && i === selected;
    return (
      <>
        <PinNumber n={i + 1} active={active || !interactive} />
        <span className="flex min-w-0 flex-col">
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
      "flex min-h-14 w-full items-center gap-3 rounded-xl border px-3 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sage-700 motion-reduce:transition-none",
      active ? "border-sage-700 bg-white shadow-sm" : "border-transparent hover:border-sage-300 hover:bg-white/70",
    );

  const pins = located.map((l) => ({ id: l.id, n: locations.indexOf(l) + 1, place: l.place, ...projectLuxembourg(l.geo) }));
  // Carte recadrée au nord du cabinet le plus au nord (repères plus grands), sans couper le sud ni la frontière française.
  const top = Math.max(-4, Math.min(...pins.map((pin) => pin.y)) - 55);
  const mid = Math.round((top + 202) / 2);

  return (
    <div className="mt-6 overflow-hidden rounded-2xl border border-sage-200">
      <div className="bg-sage-50 p-4">
        <div className="flex flex-col gap-3">
          {pins.length > 1 && (
            <svg viewBox={`-24 ${top} 206 ${202 - top}`} role="img" aria-label={labels.mapLabel} className="mx-auto block w-full max-w-[340px]">
              <path d={LUXEMBOURG_OUTLINE} className="fill-white stroke-sage-300" strokeWidth={1.2} strokeLinejoin="round" />
              <text x={-12} y={mid} transform={`rotate(-90 -12 ${mid})`} textAnchor="middle" className={COUNTRY}>
                {labels.countries.belgium}
              </text>
              <text x={174} y={mid} transform={`rotate(90 174 ${mid})`} textAnchor="middle" className={COUNTRY}>
                {labels.countries.germany}
              </text>
              <text x={40} y={199} textAnchor="middle" className={COUNTRY}>
                {labels.countries.france}
              </text>
              {pins.map((pin) => {
                const active = !interactive || locations[selected]?.id === pin.id;
                return (
                  // Repère cliquable à la souris ou au doigt ; au clavier et au lecteur d'écran, ce sont les onglets.
                  <g key={pin.id} onClick={interactive ? () => select(pin.n - 1) : undefined} className={cn(interactive && "cursor-pointer")}>
                    <circle cx={pin.x} cy={pin.y} r={14} className="fill-transparent" />
                    <circle cx={pin.x} cy={pin.y} r={8} strokeWidth={2} className={active ? "fill-sage-700 stroke-white" : "fill-white stroke-sage-700"} />
                    <text x={pin.x} y={pin.y + 3.5} textAnchor="middle" className={cn("text-[10px] font-bold", active ? "fill-white" : "fill-sage-800")}>
                      {pin.n}
                    </text>
                    <text x={pin.x + 12} y={pin.y + 3.5} strokeWidth={3} className="fill-ink stroke-sage-50 text-[10px] font-semibold [paint-order:stroke]">
                      {pin.place}
                    </text>
                  </g>
                );
              })}
            </svg>
          )}
          {interactive ? (
            <div role="tablist" aria-label={labels.nav} aria-orientation="vertical" className="flex flex-col gap-2">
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
                  {tabContent(location, i)}
                </button>
              ))}
            </div>
          ) : (
            <nav aria-label={labels.nav}>
              <ul className="flex flex-col gap-2">
                {locations.map((location, i) => (
                  <li key={location.id}>
                    <a href={`#${location.id}`} className={tabClass(false)}>
                      {tabContent(location, i)}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )}
        </div>
        {supported && located.length > 1 && (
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

/** Pastille numérotée d'un cabinet, pleine pour le cabinet affiché (même numéro que son repère sur la carte). */
function PinNumber({ n, active }: { n: number; active: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex size-7 shrink-0 items-center justify-center rounded-full border-2 border-sage-700 text-sm font-bold",
        active ? "bg-sage-700 text-white" : "bg-white text-sage-800",
      )}
    >
      {n}
    </span>
  );
}
