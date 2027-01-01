"use client";

import { Analytics } from "@vercel/analytics/next";
import { useSyncExternalStore } from "react";
import { EXCLUSION_PATH, isExcluded } from "@/lib/measure-exclusion";

const noChange = () => () => {};
const excludedNow = () => isExcluded(document.cookie);

/** Appareil de l'équipe ? Toujours « non » au rendu du serveur : la page reste statique. */
export const useExcluded = () => useSyncExternalStore(noChange, excludedNow, () => false);

/**
 * Mesure d'audience Vercel, sauf sur les appareils de l'équipe (src/lib/measure-exclusion.ts). Un bandeau, visible
 * sur ces seuls appareils, confirme l'exclusion : s'il n'est plus là, l'appareil est de nouveau compté.
 * Écart assumé à la règle 1, voir docs/DECISIONS.md (01/01/2027).
 */
export function Audience({ excludedLabel, undoLabel }: { excludedLabel: string; undoLabel: string }) {
  const excluded = useExcluded();
  return (
    <>
      <Analytics beforeSend={(event) => (excludedNow() ? null : event)} />
      {excluded && (
        <p className="bg-slate-800 px-4 py-2 text-center text-sm text-white">
          {excludedLabel}{" "}
          <a href={`${EXCLUSION_PATH}?annuler`} className="font-semibold underline">
            {undoLabel}
          </a>
        </p>
      )}
    </>
  );
}
