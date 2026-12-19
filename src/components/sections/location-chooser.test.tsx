// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { COPY_FR as COPY } from "@/content/ui-copy";
import { LocationChooser, type ChooserLabels, type ChooserLocation } from "./location-chooser";

const LABELS: ChooserLabels = {
  nav: COPY.infos.chooseLabel,
  locate: COPY.infos.locate,
  locating: COPY.infos.locating,
  nearest: COPY.infos.nearest,
  distance: COPY.infos.distance,
  distanceNote: COPY.infos.distanceNote,
  error: COPY.infos.locateError,
  privacy: COPY.infos.locatePrivacy,
  mapLabel: COPY.infos.mapLabel(["Dudelange", "Luxembourg-Gare"]),
  countries: COPY.infos.countries,
};
const LOCATIONS: ChooserLocation[] = [
  { id: "osteopathe-dudelange", place: "Dudelange", geo: { latitude: 49.481194, longitude: 6.084361 } },
  { id: "osteopathe-luxembourg-gare", place: "Luxembourg-Gare", geo: { latitude: 49.605563, longitude: 6.125813 } },
];
const PANELS = [<p key="d">Fiche Dudelange</p>, <p key="g">Fiche Gare</p>];

type Success = (p: { coords: { latitude: number; longitude: number } }) => void;
function stubGeolocation() {
  const calls: { success: Success; error: () => void }[] = [];
  vi.stubGlobal("navigator", { ...navigator, geolocation: { getCurrentPosition: (success: Success, error: () => void) => calls.push({ success, error }) } });
  return calls;
}
// Variante « carte du pays » (gardée en réserve) par défaut dans ces tests : elle couvre aussi les onglets numérotés.
const renderChooser = (locations = LOCATIONS, locate = true, countryMap = true) =>
  render(<LocationChooser locations={locations} labels={LABELS} panels={PANELS} locate={locate} countryMap={countryMap} />);
const tabs = () => screen.getAllByRole("tab");
const shown = () => screen.getAllByRole("tabpanel").map((panel) => panel.textContent); // les fiches masquées (hidden) sont hors arbre a11y

describe("LocationChooser", () => {
  const scrollIntoView = vi.fn();
  beforeEach(() => {
    window.location.hash = "";
    scrollIntoView.mockReset();
    Element.prototype.scrollIntoView = scrollIntoView;
  });
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("un onglet par cabinet, toujours visibles ; le premier est choisi, seule sa fiche est affichée", () => {
    renderChooser();
    expect(screen.getByRole("tablist", { name: LABELS.nav })).toHaveAttribute("aria-orientation", "vertical");
    expect(tabs().map((t) => t.textContent)).toEqual(["1Dudelange", "2Luxembourg-Gare"]);
    expect(tabs().map((t) => t.getAttribute("aria-selected"))).toEqual(["true", "false"]);
    expect(tabs().map((t) => t.tabIndex)).toEqual([0, -1]);
    expect(tabs()[1]).toHaveAttribute("aria-controls", LOCATIONS[1]!.id);
    expect(shown()).toEqual(["Fiche Dudelange"]);
    expect(screen.getByRole("tabpanel")).toHaveAttribute("id", LOCATIONS[0]!.id);
    expect(screen.getByRole("tabpanel")).toHaveAttribute("aria-labelledby", `${LOCATIONS[0]!.id}-tab`);
    expect(screen.queryByRole("button")).toBeNull(); // jsdom : pas de navigator.geolocation, donc pas de bouton
  });

  it("clic sur un onglet ou sur un repère de la carte : la fiche de ce cabinet", () => {
    const { container } = renderChooser();
    fireEvent.click(tabs()[1]!);
    expect(shown()).toEqual(["Fiche Gare"]);
    expect(tabs()[1]).toHaveAttribute("aria-selected", "true");
    fireEvent.click(container.querySelectorAll("svg g")[0]!);
    expect(shown()).toEqual(["Fiche Dudelange"]);
    expect(screen.getByRole("img", { name: LABELS.mapLabel })).toBeTruthy();
  });

  it("clavier : flèches (en boucle), Début et Fin changent de fiche et déplacent le focus ; autre touche : rien", () => {
    renderChooser();
    fireEvent.keyDown(tabs()[0]!, { key: "ArrowDown" });
    expect(shown()).toEqual(["Fiche Gare"]);
    expect(tabs()[1]).toHaveFocus();
    fireEvent.keyDown(tabs()[1]!, { key: "ArrowDown" });
    expect(shown()).toEqual(["Fiche Dudelange"]);
    fireEvent.keyDown(tabs()[0]!, { key: "ArrowUp" });
    expect(shown()).toEqual(["Fiche Gare"]);
    fireEvent.keyDown(tabs()[1]!, { key: "Home" });
    expect(shown()).toEqual(["Fiche Dudelange"]);
    expect(tabs()[0]).toHaveFocus();
    fireEvent.keyDown(tabs()[0]!, { key: "End" });
    expect(shown()).toEqual(["Fiche Gare"]);
    fireEvent.keyDown(tabs()[1]!, { key: "Enter" });
    expect(shown()).toEqual(["Fiche Gare"]);
  });

  it("lien vers un cabinet (#id) : sa fiche est affichée et ramenée à l'écran, y compris après un choix", () => {
    window.location.hash = `#${LOCATIONS[1]!.id}`;
    renderChooser();
    expect(shown()).toEqual(["Fiche Gare"]);
    expect(scrollIntoView).toHaveBeenCalled();
    fireEvent.click(tabs()[0]!);
    expect(shown()).toEqual(["Fiche Dudelange"]);
    act(() => {
      window.location.hash = "#ailleurs";
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    });
    expect(shown()).toEqual(["Fiche Dudelange"]); // ancre étrangère aux cabinets : premier cabinet
    act(() => {
      window.location.hash = `#${LOCATIONS[1]!.id}`;
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    });
    expect(shown()).toEqual(["Fiche Gare"]);
  });

  it("ancre d'une fiche (#acces) : la fiche qui la porte est affichée et l'ancre ramenée à l'écran", () => {
    const withAnchor = [LOCATIONS[0]!, { ...LOCATIONS[1]!, anchors: ["acces"] }];
    window.location.hash = "#acces";
    render(
      <LocationChooser
        locations={withAnchor}
        labels={LABELS}
        panels={[<p key="d">Fiche Dudelange</p>, <p key="g" id="acces">Fiche Gare</p>]}
      />,
    );
    expect(shown()).toEqual(["Fiche Gare"]);
    expect(scrollIntoView.mock.contexts).toContain(document.getElementById("acces"));
  });

  it("par défaut : sélecteur segmenté horizontal, cabinets côte à côte sans numéro, sans carte du pays", () => {
    renderChooser(LOCATIONS, false, false);
    const list = screen.getByRole("tablist", { name: LABELS.nav });
    expect(list).toHaveAttribute("aria-orientation", "horizontal");
    expect(list.className).toContain("grid-flow-col");
    expect(tabs().map((t) => t.textContent)).toEqual(["Dudelange", "Luxembourg-Gare"]);
    expect(screen.queryByRole("img")).toBeNull();
    fireEvent.keyDown(tabs()[0]!, { key: "ArrowRight" });
    expect(shown()).toEqual(["Fiche Gare"]);
  });

  it("« Le plus proche de moi » masqué par défaut (DECISIONS 06/12/2026)", () => {
    stubGeolocation();
    renderChooser(LOCATIONS, false);
    expect(screen.queryByRole("button", { name: LABELS.locate })).toBeNull();
  });

  it("sans ancre de cabinet : pas de défilement forcé", () => {
    renderChooser();
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it("position trouvée : distance de chaque cabinet, « le plus proche » signalé et choisi ; position demandée au clic seulement", () => {
    const calls = stubGeolocation();
    renderChooser();
    expect(calls).toHaveLength(0);
    expect(screen.queryByText(LABELS.privacy, { exact: false })).toBeNull(); // rien à lire tant que rien n'est demandé
    fireEvent.click(screen.getByRole("button", { name: LABELS.locate }));
    expect(screen.getByText(`${LABELS.locating} ${LABELS.privacy}`)).toBeTruthy(); // rappel pendant la demande d'accord
    expect((screen.getByRole("button") as HTMLButtonElement).disabled).toBe(true);
    act(() => calls[0]!.success({ coords: { latitude: 49.6058, longitude: 6.1262 } })); // à une cinquantaine de mètres du cabinet
    const [dudelange, gare] = tabs();
    expect(gare!.textContent).toContain(LABELS.nearest);
    expect(dudelange!.textContent).not.toContain(LABELS.nearest);
    expect(gare!.textContent).toContain("à 1 km"); // quelques mètres : jamais « 0 km »
    expect(dudelange!.textContent).toContain("à 14 km");
    expect(shown()).toEqual(["Fiche Gare"]);
    expect(screen.getByText(LABELS.distanceNote)).toBeTruthy();
  });

  it("position refusée ou indisponible : message d'aide, aucune distance, choix inchangé", () => {
    const calls = stubGeolocation();
    renderChooser();
    fireEvent.click(screen.getByRole("button", { name: LABELS.locate }));
    act(() => calls[0]!.error());
    expect(screen.getByText(LABELS.error)).toBeTruthy();
    expect(tabs().some((t) => t.textContent?.includes(LABELS.nearest))).toBe(false);
    expect(shown()).toEqual(["Fiche Dudelange"]);
  });

  it("un seul cabinet géolocalisé : ni carte ni bouton (rien à comparer)", () => {
    stubGeolocation();
    const { container } = renderChooser([LOCATIONS[0]!, { ...LOCATIONS[1]!, geo: null }]);
    expect(screen.queryByRole("button")).toBeNull();
    expect(container.querySelector("svg")).toBeNull();
  });

  it("trois cabinets : chaque flèche avance ou recule d'un cran (en boucle), Fin va au dernier ; la touche ne fait pas défiler la page", () => {
    const three = [...LOCATIONS, { id: "osteopathe-esch", place: "Esch-sur-Alzette", geo: null }];
    render(<LocationChooser locations={three} labels={LABELS} panels={[...PANELS, <p key="e">Fiche Esch</p>]} />);
    expect(fireEvent.keyDown(tabs()[0]!, { key: "ArrowDown" })).toBe(false); // preventDefault
    expect(shown()).toEqual(["Fiche Gare"]);
    fireEvent.keyDown(tabs()[1]!, { key: "ArrowRight" });
    expect(shown()).toEqual(["Fiche Esch"]);
    fireEvent.keyDown(tabs()[2]!, { key: "ArrowUp" });
    expect(shown()).toEqual(["Fiche Gare"]);
    fireEvent.keyDown(tabs()[1]!, { key: "ArrowLeft" });
    expect(shown()).toEqual(["Fiche Dudelange"]);
    fireEvent.keyDown(tabs()[0]!, { key: "ArrowUp" });
    expect(shown()).toEqual(["Fiche Esch"]);
    fireEvent.keyDown(tabs()[2]!, { key: "Home" });
    fireEvent.keyDown(tabs()[0]!, { key: "End" });
    expect(shown()).toEqual(["Fiche Esch"]);
    expect(tabs()[2]).toHaveFocus();
    expect(tabs().map((t) => t.id)).toEqual(three.map((l) => `${l.id}-tab`));
  });

  it("lien vers un cabinet suivi après l'affichage (sans choix préalable) : sa fiche, ramenée à l'écran", () => {
    renderChooser();
    expect(scrollIntoView).not.toHaveBeenCalled();
    act(() => {
      window.location.hash = `#${LOCATIONS[1]!.id}`;
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    });
    expect(shown()).toEqual(["Fiche Gare"]);
    expect(scrollIntoView).toHaveBeenCalled();
  });

  it("lien vers le premier cabinet : déjà en tête, pas de défilement forcé ; ancre sans élément : rien ne casse", () => {
    window.location.hash = `#${LOCATIONS[0]!.id}`;
    renderChooser();
    expect(scrollIntoView).not.toHaveBeenCalled();
    cleanup();
    window.location.hash = "#absente";
    render(<LocationChooser locations={[LOCATIONS[0]!, { ...LOCATIONS[1]!, anchors: ["absente"] }]} labels={LABELS} panels={PANELS} />);
    expect(shown()).toEqual(["Fiche Gare"]);
  });

  it("démonté : n'écoute plus les changements d'ancre", () => {
    const remove = vi.spyOn(window, "removeEventListener");
    const { unmount } = renderChooser();
    unmount();
    expect(remove.mock.calls.filter(([type]) => type === "hashchange")).toHaveLength(2);
    remove.mockRestore();
  });

  it("« Le plus proche de moi » : absent si la prop n'est pas donnée ; position récente acceptée (10 min), délai de 15 s", () => {
    const calls: unknown[][] = [];
    vi.stubGlobal("navigator", { ...navigator, geolocation: { getCurrentPosition: (...args: unknown[]) => calls.push(args) } });
    render(<LocationChooser locations={LOCATIONS} labels={LABELS} panels={PANELS} />);
    expect(screen.queryByRole("button")).toBeNull();
    cleanup();
    renderChooser();
    fireEvent.click(screen.getByRole("button", { name: LABELS.locate }));
    expect(calls[0]![2]).toEqual({ maximumAge: 600_000, timeout: 15_000 });
  });
});
