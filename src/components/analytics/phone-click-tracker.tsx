"use client";

import { useEffect } from "react";
import { trackPhoneClick } from "@/components/booking/track";

/**
 * Zone de la page d'un lien : `data-track-zone` le plus proche, sinon l'`id` du plus proche parent qui en a un
 * (« infos », « faq », « choix-appel »…), sinon « header » / « footer », sinon « page ».
 */
export function trackZone(link: Element): string {
  const parent = link.parentElement?.closest("[data-track-zone], [id], header, footer");
  if (!parent) return "page";
  return parent.getAttribute("data-track-zone") || parent.id || parent.tagName.toLowerCase();
}

/** Lien `tel:` cliqué (le lien lui-même ou un de ses enfants), ou null. */
export function phoneLinkOf(target: EventTarget | null): HTMLAnchorElement | null {
  if (!(target instanceof Element)) return null;
  const link = target.closest("a[href]");
  return link instanceof HTMLAnchorElement && link.getAttribute("href")!.startsWith("tel:") ? link : null;
}

/**
 * Compte les clics sur tous les liens `tel:` de la page, par un seul écouteur sur le document : les liens restent de
 * vrais `<a href="tel:…">` rendus par des Server Components (règle 1), sans gestionnaire chacun. Ne rend rien.
 * Écart assumé à la règle 1, voir docs/DECISIONS.md (19/12/2026).
 */
export function PhoneClickTracker() {
  useEffect(() => {
    function onClick(event: MouseEvent) {
      const link = phoneLinkOf(event.target);
      if (link) trackPhoneClick(link.getAttribute("href")!.slice("tel:".length), trackZone(link));
    }
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);
  return null;
}
