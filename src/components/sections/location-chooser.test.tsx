// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { COPY_FR as COPY } from "@/content/ui-copy";
import { LocationChooser, type ChooserLabels, type ChooserLocation } from "./location-chooser";

const LABELS: ChooserLabels = {
  nav: COPY.infos.chooseLabel,
  link: COPY.infos.chooseLink,
  locate: COPY.infos.locate,
  locating: COPY.infos.locating,
  nearest: COPY.infos.nearest,
  distance: COPY.infos.distance,
  error: COPY.infos.locateError,
  privacy: COPY.infos.locatePrivacy,
};
const LOCATIONS: ChooserLocation[] = [
  { id: "osteopathe-dudelange", place: "Dudelange", hint: "Pratique en voiture.", geo: { latitude: 49.481194, longitude: 6.084361 } },
  { id: "osteopathe-luxembourg-gare", place: "Luxembourg-Gare", hint: null, geo: { latitude: 49.605563, longitude: 6.125813 } },
];

type Success = (p: { coords: { latitude: number; longitude: number } }) => void;
function stubGeolocation() {
  const calls: { success: Success; error: () => void }[] = [];
  vi.stubGlobal("navigator", { ...navigator, geolocation: { getCurrentPosition: (success: Success, error: () => void) => calls.push({ success, error }) } });
  return calls;
}
const cards = () => screen.getAllByRole("link");

describe("LocationChooser", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("une carte par cabinet, vers son bloc, avec son conseil ; sans géolocalisation : pas de bouton", () => {
    render(<LocationChooser locations={LOCATIONS} labels={LABELS} />);
    expect(screen.getByRole("navigation", { name: LABELS.nav })).toBeTruthy();
    expect(cards().map((a) => a.getAttribute("href"))).toEqual(["#osteopathe-dudelange", "#osteopathe-luxembourg-gare"]);
    expect(cards()[0]!.textContent).toContain("Pratique en voiture.");
    expect(screen.queryByRole("button")).toBeNull(); // jsdom : pas de navigator.geolocation
  });

  it("position trouvée : distance de chaque cabinet et « le plus proche » signalé ; position demandée au clic seulement", () => {
    const calls = stubGeolocation();
    render(<LocationChooser locations={LOCATIONS} labels={LABELS} />);
    expect(calls).toHaveLength(0);
    expect(screen.getByText(LABELS.privacy)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: LABELS.locate }));
    expect(screen.getByText(LABELS.locating)).toBeTruthy();
    expect((screen.getByRole("button") as HTMLButtonElement).disabled).toBe(true);
    act(() => calls[0]!.success({ coords: { latitude: 49.6058, longitude: 6.1262 } })); // à une cinquantaine de mètres du cabinet
    const [dudelange, gare] = cards();
    expect(gare!.textContent).toContain(LABELS.nearest);
    expect(dudelange!.textContent).not.toContain(LABELS.nearest);
    expect(gare!.textContent).toContain("À environ 1 km de vous"); // quelques mètres : jamais « 0 km »
    expect(dudelange!.textContent).toContain("À environ 14 km de vous");
  });

  it("position refusée ou indisponible : message d'aide, aucune distance", () => {
    const calls = stubGeolocation();
    render(<LocationChooser locations={LOCATIONS} labels={LABELS} />);
    fireEvent.click(screen.getByRole("button", { name: LABELS.locate }));
    act(() => calls[0]!.error());
    expect(screen.getByText(LABELS.error)).toBeTruthy();
    expect(cards().some((a) => a.textContent?.includes(LABELS.nearest))).toBe(false);
  });

  it("un seul cabinet géolocalisé : pas de bouton (rien à comparer)", () => {
    stubGeolocation();
    render(<LocationChooser locations={[LOCATIONS[0]!, { ...LOCATIONS[1]!, geo: null }]} labels={LABELS} />);
    expect(screen.queryByRole("button")).toBeNull();
  });
});
