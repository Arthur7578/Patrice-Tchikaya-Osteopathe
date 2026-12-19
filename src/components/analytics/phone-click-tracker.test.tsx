// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const trackPhoneClick = vi.fn();
vi.mock("@/components/booking/track", () => ({ trackPhoneClick }));

const { PhoneClickTracker, phoneLinkOf, trackZone } = await import("./phone-click-tracker");

const page = (html: string) => {
  document.body.innerHTML = html;
  render(<PhoneClickTracker />, { container: document.body.appendChild(document.createElement("div")) });
};
const click = (selector: string) => {
  const event = new MouseEvent("click", { bubbles: true, cancelable: true });
  document.querySelector(selector)!.dispatchEvent(event);
  return event;
};

describe("PhoneClickTracker", () => {
  beforeEach(() => {
    trackPhoneClick.mockReset();
  });
  afterEach(() => {
    cleanup();
    document.body.innerHTML = "";
  });

  it("compte un clic sur un lien tel: (même sur son icône), avec le numéro et la zone, sans bloquer l'appel", () => {
    page('<section id="infos"><div><a href="tel:+35251929200"><svg class="icone"></svg>Appeler</a></div></section>');
    const event = click(".icone");
    expect(trackPhoneClick).toHaveBeenCalledExactlyOnceWith("+35251929200", "infos");
    expect(event.defaultPrevented).toBe(false);
  });

  it("ignore les autres liens et les clics hors lien", () => {
    page('<a id="rdv" href="https://www.doctena.lu/">RDV</a><a id="mail" href="mailto:x@y.lu">E-mail</a><p id="texte">Texte</p>');
    click("#rdv");
    click("#mail");
    click("#texte");
    expect(trackPhoneClick).not.toHaveBeenCalled();
  });

  it("ne compte plus rien une fois retiré de la page", () => {
    page('<a href="tel:+352691044147">Mobile</a>');
    cleanup();
    click("a");
    expect(trackPhoneClick).not.toHaveBeenCalled();
  });
});

describe("trackZone", () => {
  afterEach(() => {
    document.body.innerHTML = "";
  });
  const zoneOf = (html: string) => {
    document.body.innerHTML = html;
    return trackZone(document.querySelector("a")!);
  };

  it("data-track-zone d'abord, puis l'id du parent le plus proche, puis header / footer, sinon « page »", () => {
    expect(zoneOf('<div id="x"><div data-track-zone="mobile-bar"><a href="tel:1">a</a></div></div>')).toBe("mobile-bar");
    expect(zoneOf('<section id="faq"><p><a href="tel:1">a</a></p></section>')).toBe("faq");
    expect(zoneOf('<footer><p><a href="tel:1">a</a></p></footer>')).toBe("footer");
    expect(zoneOf('<header><a href="tel:1">a</a></header>')).toBe("header");
    expect(zoneOf('<p><a href="tel:1">a</a></p>')).toBe("page");
  });

  it("l'id du lien lui-même ne compte pas comme zone", () => {
    expect(zoneOf('<section id="infos"><a id="lien" href="tel:1">a</a></section>')).toBe("infos");
  });
});

describe("phoneLinkOf", () => {
  it("rien pour une cible qui n'est pas un élément", () => {
    expect(phoneLinkOf(null)).toBeNull();
    expect(phoneLinkOf(document)).toBeNull();
  });
});
