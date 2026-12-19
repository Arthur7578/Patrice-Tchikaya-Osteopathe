"use client";

import { Navigation } from "lucide-react";
import { useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import { trackDirectionsClick } from "@/components/booking/track";

type Platform = "apple" | "android" | "web";

/** iPhone, iPad (qui se présente comme un Mac tactile) et Mac : Plans ; Android : application choisie ; sinon le site. */
export function detectPlatform(userAgent: string): Platform {
  if (/Android/i.test(userAgent)) return "android";
  return /iPhone|iPad|iPod|Macintosh/i.test(userAgent) ? "apple" : "web";
}

const noSubscribe = () => () => {};
const clientPlatform = () => detectPlatform(navigator.userAgent);
const serverPlatform = (): Platform => "web";

/**
 * Bouton « Itinéraire » qui ouvre l'application de navigation du visiteur : Plans sur iPhone, iPad et Mac (ou l'app de
 * navigation par défaut quand iOS le permet), le sélecteur d'applications d'Android (Google Maps, Waze…) via `geo:`,
 * Google Maps sur le web ailleurs. Sans JS (et au rendu serveur) : Google Maps dans un nouvel onglet, lien qui marche
 * partout (DECISIONS 06/12/2026). Reçoit des URL et des textes déjà prêts (règle 1). Chaque clic est compté avec
 * l'identifiant du cabinet (`trackDirectionsClick`, docs/mesure-growth.md).
 */
export function DirectionsLink({
  urls,
  cabinet,
  newTab,
  className,
  icon = true,
  children,
}: {
  urls: Record<Platform, string>;
  /** Identifiant du cabinet (pas un texte affiché), envoyé avec le clic. */
  cabinet: string;
  newTab: string;
  className?: string;
  /** Icône de navigation avant le libellé (sans : le plan du quartier, qui est lui-même le lien). */
  icon?: boolean;
  children: ReactNode;
}) {
  const platform = useSyncExternalStore(noSubscribe, clientPlatform, serverPlatform);
  const web = platform === "web";
  return (
    <a href={urls[platform]} target={web ? "_blank" : undefined} rel={web ? "noopener" : undefined}
      className={className}
      onClick={() => trackDirectionsClick(cabinet)}
    >
      {icon && <Navigation aria-hidden="true" />}
      {children}
      {web && <span className="sr-only">{newTab}</span>}
    </a>
  );
}
