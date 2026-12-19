import { describe, expect, it } from "vitest";
import { joinPlaces } from "@/content/places";
import { FALLBACK_CONTENT as C } from "./fallback";
import { cabinetPhones, fullAddress, isMobileLine, googleBusinessUrls, northToSouth, hasPerLocationBooking, locationBooking, mainLocation, placeName, placeNames } from "./locations";
import type { SiteContent } from "./types";

const [dudelange, gare] = C.locations;

describe("lieux des cabinets", () => {
  it("nom de lieu : ville, ou ville-quartier ; liste sans doublon dans l'ordre des cabinets", () => {
    expect(placeName(dudelange!)).toBe("Dudelange");
    expect(placeName(gare!)).toBe("Luxembourg-Gare");
    expect(placeNames(C)).toEqual(["Dudelange", "Luxembourg-Gare"]);
    expect(placeNames({ ...C, locations: [dudelange!, { ...dudelange!, id: "bis" }] })).toEqual(["Dudelange"]);
  });

  it("ordre d'affichage du nord au sud ; sans GPS en dernier ; à égalité, ordre de Notion", () => {
    expect(northToSouth([dudelange!, gare!])).toEqual([gare, dudelange]);
    expect(northToSouth([gare!, dudelange!])).toEqual([gare, dudelange]);
    const noGeo = { ...gare!, id: "x", geo: null };
    expect(northToSouth([noGeo, dudelange!]).map((l) => l.id)).toEqual([dudelange!.id, "x"]);
    for (const order of [[noGeo, gare!, dudelange!], [gare!, noGeo, dudelange!], [dudelange!, gare!, noGeo], [dudelange!, noGeo, gare!]]) {
      expect(northToSouth(order).map((l) => l.id)).toEqual([gare!.id, dudelange!.id, "x"]);
    }
    const twin = { ...dudelange!, id: "twin" };
    expect(northToSouth([dudelange!, twin]).map((l) => l.id)).toEqual([dudelange!.id, "twin"]);
  });

  it("numéro de cabinet = mobile du praticien : reconnu (cabinet sans standard) ; autre numéro, absence ou pas de mobile : non", () => {
    const mobile = C.contact.mobilePhone!;
    expect(isMobileLine(C, { ...mobile })).toBe(true);
    expect(isMobileLine(C, dudelange!.phone)).toBe(false);
    expect(isMobileLine(C, null)).toBe(false);
    expect(isMobileLine({ ...C, contact: { ...C.contact, mobilePhone: null } }, mobile)).toBe(false);
  });

  it("numéros des cabinets : du nord au sud, jamais le mobile ; cabinet sans ligne ignoré", () => {
    expect(cabinetPhones(C).map((p) => [p.place, p.phone.e164])).toEqual([
      ["Luxembourg-Gare", gare!.phone!.e164],
      ["Dudelange", dudelange!.phone!.e164],
    ]);
    expect(cabinetPhones({ ...C, locations: [dudelange!, { ...gare!, phone: null }] }).map((p) => p.id)).toEqual([dudelange!.id]);
  });

  it("cabinet principal : le premier ; adresse complète sur une ligne", () => {
    expect(mainLocation(C)).toBe(dudelange);
    expect(fullAddress(gare!)).toBe("5 Rue Caspar-Mathias Spoo, 2546 Luxembourg, Luxembourg");
  });

  it("lien de RDV : celui du cabinet, sinon le lien général ; boutons par cabinet seulement si un lien diffère", () => {
    expect(locationBooking(C, gare!)).toBe(C.booking);
    expect(hasPerLocationBooking(C)).toBe(false);
    const own = { ...C.booking, url: "https://cal.eu/x/gare" };
    const same: SiteContent = { ...C, locations: [dudelange!, { ...gare!, booking: { ...C.booking } }] };
    expect(hasPerLocationBooking(same)).toBe(false); // même URL saisie deux fois : un seul bouton
    const differs: SiteContent = { ...C, locations: [dudelange!, { ...gare!, booking: own }] };
    expect(locationBooking(differs, differs.locations[1]!)).toBe(own);
    expect(hasPerLocationBooking(differs)).toBe(true);
  });

  it("fiches Google : celles qui existent, sans doublon", () => {
    expect(googleBusinessUrls(C)).toEqual([dudelange!.googleBusinessUrl, gare!.googleBusinessUrl]);
    const single = { ...C, locations: [dudelange!, { ...gare!, googleBusinessUrl: null }] };
    expect(googleBusinessUrls(single)).toEqual([dudelange!.googleBusinessUrl]);
    const both = { ...C, locations: [dudelange!, { ...gare!, googleBusinessUrl: dudelange!.googleBusinessUrl }] };
    expect(googleBusinessUrls(both)).toEqual([dudelange!.googleBusinessUrl]);
  });

  it("joinPlaces : « A », « A et B », « A, B et C »", () => {
    expect(joinPlaces(["A"], "et")).toBe("A");
    expect(joinPlaces(["A", "B"], "et")).toBe("A et B");
    expect(joinPlaces(["A", "B", "C"], "ou")).toBe("A, B ou C");
    expect(joinPlaces([], "et")).toBe("");
  });
});
