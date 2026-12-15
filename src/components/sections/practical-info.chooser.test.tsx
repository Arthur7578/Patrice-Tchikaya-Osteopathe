// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FALLBACK_CONTENT as C } from "@/lib/content/fallback";
import { PracticalInfo } from "./practical-info";

const [dudelange, gare] = C.locations;

describe("PracticalInfo avec JavaScript (plusieurs cabinets)", () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn(); // absent de jsdom
  });
  afterEach(() => {
    cleanup();
    window.location.hash = "";
  });

  it("lien vers #acces (guides) : la fiche du cabinet principal est affichée, même s'il n'est pas le premier onglet", () => {
    window.location.hash = "#acces";
    render(<PracticalInfo content={C} />);
    expect(screen.getAllByRole("tab").map((t) => t.id)).toEqual([`${gare!.id}-tab`, `${dudelange!.id}-tab`]);
    expect(screen.getAllByRole("tabpanel").map((p) => p.id)).toEqual([dudelange!.id]);
  });

  it("sans ancre : le premier onglet (cabinet le plus au nord)", () => {
    render(<PracticalInfo content={C} />);
    expect(screen.getAllByRole("tabpanel").map((p) => p.id)).toEqual([gare!.id]);
  });
});
