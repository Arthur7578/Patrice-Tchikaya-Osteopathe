import { describe, expect, it } from "vitest";
import { COPY_FR as COPY } from "@/content/ui-copy";
import { FALLBACK_CONTENT as C } from "@/lib/content/fallback";
import { render, visibleText } from "@/test/render";
import { CALL_CHOICE_ID, CallAction, CallChoice, CallNumbers, hasCallChoice } from "./call-action";

const [dudelange, gare] = C.locations;
const one = { ...C, locations: [dudelange!] };
const mobile = C.contact.mobilePhone!;
// Chaque cabinet avec sa propre ligne fixe : vérifie que le mobile n'est jamais ajouté d'office (l'instantané réel
// peut donner le mobile comme numéro d'un cabinet sans standard, cas testé à part).
const fixedGare = { ...gare!, phone: { display: "+352 22 33 44", e164: "+35222334455" } };
const FIXED = { ...C, locations: [dudelange!, fixedGare] };

describe("CallAction", () => {
  it("plusieurs cabinets avec un numéro : bouton qui ouvre le choix du cabinet, aucun lien tel: direct", () => {
    expect(hasCallChoice(C)).toBe(true);
    const root = render(<CallAction content={C} className="x" />);
    const button = root.querySelector("button")!;
    expect(button.getAttribute("type")).toBe("button");
    expect(button.getAttribute("popovertarget")).toBe(CALL_CHOICE_ID);
    expect(visibleText(button)).toBe(COPY.cta.callChoose);
    expect(root.querySelector("a")).toBeNull();
  });

  it("un seul cabinet, ou un seul cabinet avec une ligne : lien tel: vers le numéro principal", () => {
    for (const content of [one, { ...C, locations: [dudelange!, { ...gare!, phone: null }] }]) {
      expect(hasCallChoice(content)).toBe(false);
      const link = render(<CallAction content={content} />).querySelector("a")!;
      expect(link.getAttribute("href")).toBe(`tel:${C.contact.phoneE164}`);
      expect(visibleText(link)).toBe(COPY.cta.call(C.contact.phoneDisplay));
    }
  });
});

describe("CallChoice", () => {
  it("fenêtre native (popover) : un lien par cabinet, du nord au sud, jamais le mobile ; bouton de fermeture", () => {
    const root = render(<CallChoice content={FIXED} />);
    const sheet = root.querySelector(`#${CALL_CHOICE_ID}`)!;
    expect(sheet.getAttribute("popover")).toBe("auto");
    expect(root.querySelector(`#${sheet.getAttribute("aria-labelledby")}`)?.text).toBe(COPY.cta.callSheetTitle);
    const links = sheet.querySelectorAll('a[href^="tel:"]');
    expect(links.map((a) => a.getAttribute("href"))).toEqual([`tel:${fixedGare.phone.e164}`, `tel:${dudelange!.phone!.e164}`]);
    expect(visibleText(links[0]!)).toBe(`Luxembourg-Gare${fixedGare.phone.display}`);
    expect(sheet.querySelector(`a[href="tel:${mobile.e164}"]`)).toBeNull();
    const close = sheet.querySelector('button[popovertargetaction="hide"]')!;
    expect(close.getAttribute("popovertarget")).toBe(CALL_CHOICE_ID);
    expect(visibleText(close)).toBe(COPY.cta.callSheetClose);
  });

  it("un seul numéro : rien", () => {
    expect(render(<CallChoice content={one} />).querySelector(`#${CALL_CHOICE_ID}`)).toBeNull();
  });
});

describe("CallNumbers", () => {
  it("plusieurs cabinets : un lien par cabinet, « lieu : numéro » ; en ligne, « lieu numéro » séparés par « · »", () => {
    const list = render(<CallNumbers content={FIXED} linkClassName="l" />);
    expect(list.querySelectorAll("a").map((a) => visibleText(a))).toEqual([
      `Luxembourg-Gare : ${fixedGare.phone.display}`,
      `Dudelange : ${dudelange!.phone!.display}`,
    ]);
    const inline = render(<CallNumbers content={FIXED} linkClassName="l" inline />);
    expect(visibleText(inline)).toBe(`Luxembourg-Gare ${fixedGare.phone.display} · Dudelange ${dudelange!.phone!.display}`);
    expect(inline.querySelector(`a[href="tel:${mobile.e164}"]`)).toBeNull();
  });

  it("cabinet sans standard dont le numéro saisi est le mobile : ce numéro est proposé pour ce cabinet", () => {
    const onMobile = { ...C, locations: [dudelange!, { ...gare!, phone: mobile }] };
    const list = render(<CallNumbers content={onMobile} linkClassName="l" />);
    expect(list.querySelectorAll("a").map((a) => visibleText(a))).toEqual([`Luxembourg-Gare : ${mobile.display}`, `Dudelange : ${dudelange!.phone!.display}`]);
  });

  it("un seul cabinet : le numéro principal", () => {
    const root = render(<CallNumbers content={one} linkClassName="l" />);
    expect(root.querySelectorAll("a").map((a) => a.getAttribute("href"))).toEqual([`tel:${C.contact.phoneE164}`]);
  });
});

describe("CallNumbers : options", () => {
  it("sans icône par défaut ; icône sur demande ; en ligne : numéros séparés par « · »", () => {
    const plain = render(<CallNumbers content={FIXED} linkClassName="x" />);
    expect(plain.querySelectorAll("svg")).toHaveLength(0);
    const withIcon = render(<CallNumbers content={FIXED} linkClassName="x" icon />);
    expect(withIcon.querySelectorAll("a svg")).toHaveLength(2);
    const inline = render(<CallNumbers content={FIXED} linkClassName="x" inline />);
    expect(visibleText(inline)).toBe(`Luxembourg-Gare ${fixedGare.phone.display} · Dudelange ${dudelange!.phone!.display}`);
  });
});
