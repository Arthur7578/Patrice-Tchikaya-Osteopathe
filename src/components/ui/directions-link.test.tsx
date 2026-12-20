// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const trackDirectionsClick = vi.fn();
vi.mock("@/components/booking/track", () => ({ trackDirectionsClick }));

const { DirectionsLink, detectPlatform } = await import("./directions-link");

const URLS = { web: "https://www.google.com/maps/dir/?api=1&destination=x", apple: "https://maps.apple.com/?daddr=x", android: "geo:0,0?q=x" };
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1";
const IPAD = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15";
const ANDROID = "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36";
const WINDOWS = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";

const link = (userAgent: string) => {
  vi.stubGlobal("navigator", { ...navigator, userAgent });
  render(
    <DirectionsLink urls={URLS} cabinet="dudelange" newTab="(nouvel onglet)">
      Itinéraire
    </DirectionsLink>,
  );
  return screen.getByRole("link");
};

describe("DirectionsLink", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it("détecte la plateforme : iPhone et iPad/Mac -> Plans, Android -> geo:, sinon le web", () => {
    expect([IPHONE, IPAD, ANDROID, WINDOWS].map(detectPlatform)).toEqual(["apple", "apple", "android", "web"]);
  });

  it("iPhone : Plans, dans l'application (pas de nouvel onglet)", () => {
    const a = link(IPHONE);
    expect(a).toHaveAttribute("href", URLS.apple);
    expect(a).not.toHaveAttribute("target");
    expect(a.textContent).toBe("Itinéraire");
  });

  it("Android : lien geo: (l'application choisie par le visiteur)", () => {
    const a = link(ANDROID);
    expect(a).toHaveAttribute("href", URLS.android);
    expect(a).not.toHaveAttribute("rel");
  });

  it("ordinateur : Google Maps dans un nouvel onglet, annoncé aux lecteurs d'écran", () => {
    const a = link(WINDOWS);
    expect(a).toHaveAttribute("href", URLS.web);
    expect(a).toHaveAttribute("target", "_blank");
    expect(a).toHaveAttribute("rel", "noopener");
    expect(a.textContent).toBe("Itinéraire(nouvel onglet)");
  });

  it("icône de navigation par défaut ; sans icône sur demande (plan du quartier)", () => {
    expect(link(WINDOWS).querySelector("svg")).not.toBeNull();
    cleanup();
    render(
      <DirectionsLink urls={URLS} cabinet="dudelange" newTab="(nouvel onglet)" icon={false}>
        Plan
      </DirectionsLink>,
    );
    expect(screen.getByRole("link").querySelector("svg")).toBeNull();
  });

  it("compte chaque clic avec l'identifiant du cabinet, sans empêcher l'ouverture", () => {
    trackDirectionsClick.mockReset();
    const a = link(IPHONE);
    const event = new MouseEvent("click", { bubbles: true, cancelable: true });
    a.dispatchEvent(event);
    expect(trackDirectionsClick).toHaveBeenCalledExactlyOnceWith("dudelange");
    expect(event.defaultPrevented).toBe(false);
  });
});
