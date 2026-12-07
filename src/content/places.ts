/** Lieux de consultation, déjà mis en forme (« Dudelange », « Luxembourg-Gare ») : voir `placeNames`. */
export type Places = readonly string[];

/** « Dudelange », « Dudelange et Luxembourg-Gare », « A, B et C » : conjonction de la langue (« et », « und »…). */
export const joinPlaces = (places: Places, conjunction: string) =>
  places.length < 2 ? (places[0] ?? "") : `${places.slice(0, -1).join(", ")} ${conjunction} ${places[places.length - 1]}`;
