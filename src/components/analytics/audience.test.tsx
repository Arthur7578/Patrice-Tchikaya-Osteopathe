// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

type BeforeSend = (event: { type: "pageview" | "event"; url: string }) => unknown;
const analytics = vi.fn<(props: { beforeSend: BeforeSend }) => null>(() => null);
vi.mock("@vercel/analytics/next", () => ({ Analytics: analytics }));

const { Audience } = await import("./audience");

const exclude = () => (document.cookie = "hors-mesure=1");
const view = <Audience excludedLabel="Non compté" undoLabel="Compter" />;
const sent = (type: "pageview" | "event") => analytics.mock.lastCall![0].beforeSend({ type, url: "/" });

describe("Audience", () => {
  afterEach(() => {
    cleanup();
    document.cookie = "hors-mesure=; max-age=0";
  });

  it("visiteur : visites et clics envoyés, aucun bandeau", () => {
    const { container } = render(view);
    expect(container).toBeEmptyDOMElement();
    expect(sent("pageview")).toEqual({ type: "pageview", url: "/" });
    expect(sent("event")).toEqual({ type: "event", url: "/" });
  });

  it("appareil de l'équipe : rien n'est envoyé, le bandeau le dit et permet d'annuler", () => {
    exclude();
    render(view);
    expect(sent("pageview")).toBeNull();
    expect(sent("event")).toBeNull();
    expect(screen.getByText("Non compté")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Compter" })).toHaveAttribute("href", "/api/hors-mesure?annuler");
  });

  it("la page du serveur ne contient jamais le bandeau", () => {
    exclude();
    expect(renderToString(view)).toBe("");
  });
});
