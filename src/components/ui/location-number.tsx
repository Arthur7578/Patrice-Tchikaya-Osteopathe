/** Pastille numérotée d'un cabinet (1, 2…) : relie la carte, les cartes de choix et le bloc du cabinet. */
export function LocationNumber({ n }: { n: number }) {
  return (
    <span aria-hidden="true" className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-sage-700 text-xs font-bold text-white">
      {n}
    </span>
  );
}
