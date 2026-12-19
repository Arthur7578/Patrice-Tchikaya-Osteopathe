import { describe, expect, it } from "vitest";
import { COPY_FR as COPY } from "@/content/ui-copy";
import { FALLBACK_CONTENT as C } from "@/lib/content/fallback";
import type { SiteContent } from "@/lib/content/types";
import { bookingAnchors, expectSiteRules, render, visibleText } from "@/test/render";
import { CALL_CHOICE_ID } from "@/components/ui/call-action";
import { About } from "./about";
import { Faq } from "./faq";
import { Hero } from "./hero";
import { Motifs } from "./motifs";
import { PracticalInfo, splitHoursLine } from "./practical-info";
import { Reviews } from "./reviews";

const sections = { Hero, About, Motifs, Reviews, Faq, PracticalInfo };

/** Contenu à un seul cabinet (le premier), et variante de ce cabinet : rendu historique, sans titres par cabinet. */
const ONE: SiteContent = { ...C, locations: [C.locations[0]!] };
const withLocation = (patch: Partial<SiteContent["locations"][number]>, base: SiteContent = ONE): SiteContent => ({
  ...base,
  locations: [{ ...base.locations[0]!, ...patch }],
});

describe.each(Object.entries(sections))("section %s", (_name, Section) => {
  it("respecte les règles du site (pas de « médecin », alt présent, pas de script tiers)", () => {
    expectSiteRules(render(<Section content={C} />));
  });

  it("ne contient jamais deux <h1> (règle 8)", () => {
    expect(render(<Section content={C} />).querySelectorAll("h1").length).toBeLessThanOrEqual(1);
  });
});

describe("Hero", () => {
  const root = render(<Hero content={C} />);

  it("porte l'unique <h1>, avec la ville", () => {
    const h1 = root.querySelectorAll("h1");
    expect(h1).toHaveLength(1);
    expect(h1[0]!.text).toContain("Dudelange"); // Titre_SEO_H1 (Notion) : cite le cabinet principal
  });

  it("n'a aucune animation d'apparition (règle 4 : élément LCP)", () => {
    expect(root.querySelectorAll("[data-reveal]")).toHaveLength(0);
  });

  it("propose un CTA de RDV en vrai <a href> (règle 6)", () => {
    expect(bookingAnchors(root, C.booking.url).length).toBeGreaterThanOrEqual(1);
  });
});

describe("sections sous la ligne de flottaison", () => {
  it("About et Motifs utilisent Reveal (le Hero, jamais : voir plus haut)", () => {
    for (const S of [About, Motifs]) {
      expect(render(<S content={C} />).querySelectorAll("[data-reveal]").length, S.name).toBeGreaterThan(0);
    }
  });
});

describe("Faq", () => {
  it("affiche chaque réponse dans le HTML (contenu visible, requis par le JSON-LD FAQPage)", () => {
    const text = visibleText(render(<Faq content={C} />));
    for (const item of C.faq) {
      expect(text).toContain(item.question.slice(0, 30));
      expect(text).toContain(item.answer.slice(0, 30));
    }
  });

  it("cinq questions ou moins : pas de bouton « voir plus » vide", () => {
    const root = render(<Faq content={{ ...C, faq: C.faq.slice(0, 5) }} />);
    expect(root.querySelectorAll("details.faq-more")).toHaveLength(0);
    expect(visibleText(root)).not.toContain(COPY.faq.more(0));
  });

  it("n'affiche rien si la FAQ est vide", () => {
    const empty = { ...C, faq: [] } as SiteContent;
    const root = render(<Faq content={empty} />);
    expect(root.querySelector("#faq")).toBeNull();
    expect(root.text.trim()).toBe("");
  });
});

describe("Motifs", () => {
  it("affiche chaque motif ; ne lie que les pages publiées", () => {
    const root = render(<Motifs content={C} />);
    const text = visibleText(root);
    for (const m of C.motifs) expect(text).toContain(m.title);
    for (const m of C.motifs) {
      const linked = root.querySelectorAll(`a[href="/${m.slug}"]`).length > 0;
      expect(linked, m.slug).toBe(Boolean(m.page));
    }
  });
});

describe("PracticalInfo", () => {
  const root = render(<PracticalInfo content={C} />);

  it("lie le téléphone en tel: et propose le RDV en vrai <a href>", () => {
    expect(root.querySelectorAll(`a[href="tel:${C.contact.phoneE164}"]`).length).toBeGreaterThanOrEqual(1);
    expect(bookingAnchors(root, C.booking.url).length).toBeGreaterThanOrEqual(1);
  });

  it("masque le numéro mobile quand il n'est pas renseigné", () => {
    // Cabinets sur leur ligne fixe (l'instantané peut donner le mobile comme numéro d'un cabinet sans standard).
    const locations = C.locations.map((l) => ({ ...l, phone: l.phone && l.phone.e164.startsWith("+3526") ? { display: "+352 22 33 44", e164: "+35222334455" } : l.phone }));
    const without = { ...C, locations, contact: { ...C.contact, mobilePhone: null } } as SiteContent;
    expect(render(<PracticalInfo content={without} />).querySelectorAll('a[href^="tel:+3526"]')).toHaveLength(0);
  });

  it("affiche la ligne tarif seulement si le tarif est renseigné", () => {
    const priced = { ...C, consultation: { ...C.consultation, price: "60 €" } } as SiteContent;
    const free = { ...C, consultation: { ...C.consultation, price: null } } as SiteContent;
    expect(visibleText(render(<PracticalInfo content={priced} />))).toContain("60");
    expect(visibleText(render(<PracticalInfo content={free} />))).not.toContain("60 €");
  });
});

describe("Hero : image, note et durée", () => {
  const image = (src: string | null, alt: string) => ({ src, alt, width: 800, height: 1000 });

  it("photo du hero si elle existe, sinon le portrait, sinon un emplacement vide ; toujours prioritaire (LCP)", () => {
    const withHero = { ...C, images: { ...C.images, hero: image("https://exemple.test/hero.jpg", "Le cabinet"), portrait: image("https://exemple.test/p.jpg", "Portrait") } };
    const portraitOnly = { ...C, images: { ...C.images, hero: image(null, "Le cabinet"), portrait: image("https://exemple.test/p.jpg", "Portrait") } };
    const none = { ...C, images: { ...C.images, hero: image(null, "Le cabinet"), portrait: image(null, "Portrait") } };

    const heroImg = render(<Hero content={withHero} />).querySelector("img")!;
    expect(heroImg.getAttribute("alt")).toBe("Le cabinet");
    expect(heroImg.getAttribute("fetchpriority")).toBe("high");
    expect(render(<Hero content={portraitOnly} />).querySelector("img")?.getAttribute("alt")).toBe("Portrait");
    expect(render(<Hero content={none} />).querySelectorAll("img")).toHaveLength(0);
  });

  it("badge de note « 4,7/5 sur Google Maps » seulement si une note existe", () => {
    expect(visibleText(render(<Hero content={{ ...C, rating: { value: 4.7, count: 12 } }} />))).toContain("4,7/5 sur Google Maps");
    expect(visibleText(render(<Hero content={{ ...C, rating: null }} />))).not.toContain("/5");
  });

  it("carte « Consultation N min » seulement si la durée est connue", () => {
    const known = { ...C, consultation: { ...C.consultation, durationMinutes: 45 } };
    const unknown = { ...C, consultation: { ...C.consultation, durationMinutes: null } };
    expect(visibleText(render(<Hero content={known} />))).toContain("Consultation 45 min");
    expect(visibleText(render(<Hero content={unknown} />))).not.toContain("Consultation ");
  });

  it("points Hero_Points : seuls ceux listés, dans l'ordre ; tarif précédé de « Tarif : », masqué s'il manque", () => {
    const points = (c: typeof C) =>
      [...render(<Hero content={c} />).querySelectorAll("ul li")].map((li) => li.textContent?.trim());
    const withPrice = {
      ...C,
      consultation: { ...C.consultation, price: "90 €", durationLabel: "45 minutes" },
      rowOrder: { ...C.rowOrder, hero: ["tarif", "duree", "confirmation"] as typeof C.rowOrder.hero },
    };
    expect(points(withPrice)).toEqual(["Tarif : 90 €", "Séance de 45 minutes", "Confirmation par e-mail"]);
    expect(points({ ...withPrice, consultation: { ...withPrice.consultation, price: null } })).toEqual([
      "Séance de 45 minutes",
      "Confirmation par e-mail",
    ]);
  });

  it("appel : choix du cabinet (plusieurs numéros) ; un seul cabinet : lien tel: direct", () => {
    const multi = render(<Hero content={C} />).querySelector("#hero-cta button[popovertarget]")!;
    expect(multi.getAttribute("popovertarget")).toBe(CALL_CHOICE_ID);
    expect(visibleText(multi)).toBe(COPY.cta.callChoose);
    const one = { ...C, locations: [C.locations[0]!] };
    expect(render(<Hero content={one} />).querySelector(`#hero-cta a[href="tel:${C.contact.phoneE164}"]`)).not.toBeNull();
  });
});

describe("About : biographie et formation", () => {
  it("biographie longue : un paragraphe par bloc séparé d'une ligne vide", () => {
    const c = { ...C, about: { ...C.about, longBio: "Premier paragraphe.\n\nDeuxième paragraphe." } };
    const text = render(<About content={c} />).querySelectorAll("p").map((p) => p.text);
    expect(text).toEqual(expect.arrayContaining(["Premier paragraphe.", "Deuxième paragraphe."]));
  });

  it("formation : masquée sans diplôme ni formation continue ; sinon diplôme d'abord, puis chaque formation", () => {
    const none = { ...C, about: { ...C.about, education: null, continuingEducation: [] } };
    const both = { ...C, about: { ...C.about, education: "D.O. (2015)", continuingEducation: ["Pédiatrie", "Sport"] } };
    const onlyContinuing = { ...C, about: { ...C.about, education: null, continuingEducation: ["Sport"] } };
    const training = (c: SiteContent) =>
      render(<About content={c} />)
        .querySelectorAll("h3")
        .find((h) => h.text === COPY.about.training)
        ?.nextElementSibling?.querySelectorAll("li")
        .map((li) => li.text.trim());
    expect(training(none)).toBeUndefined();
    expect(training(both)).toEqual(["D.O. (2015)", "Pédiatrie", "Sport"]);
    expect(training(onlyContinuing)).toEqual(["Sport"]);
  });
});

describe("Reviews : avis et note Google", () => {
  it("aucun avis : section absente", () => {
    expect(render(<Reviews content={{ ...C, reviews: [] }} />).text.trim()).toBe("");
  });

  it("chaque avis affiche auteur, texte et étoiles, dans une zone défilable au clavier", () => {
    const root = render(<Reviews content={C} />);
    const figures = root.querySelectorAll("figure");
    expect(figures).toHaveLength(C.reviews.length);
    for (const [i, review] of C.reviews.entries()) {
      expect(figures[i]!.text).toContain(review.author);
      expect(figures[i]!.text).toContain(review.text.slice(0, 30));
    }
    expect(root.querySelector('[aria-label="Avis patients"]')?.getAttribute("tabindex")).toBe("0");
  });

  it("note : « N avis » si le nombre est connu, sinon « Note » ; rien sans note", () => {
    expect(visibleText(render(<Reviews content={{ ...C, rating: { value: 4.8, count: 23 } }} />))).toContain("23 avis sur Google Maps");
    expect(visibleText(render(<Reviews content={{ ...C, rating: { value: 4.8, count: null } }} />))).toContain("Note sur Google Maps");
    expect(visibleText(render(<Reviews content={{ ...C, rating: null }} />))).not.toContain("Google Maps");
  });

  it("plusieurs fiches Google sans lien d'avis : pas de menu « Laisser un avis » vide ; aucune fiche : pas de bloc vide", () => {
    const [dudelange, gare] = C.locations;
    const two = { ...C, locations: [{ ...dudelange!, googleBusinessUrl: "https://maps.google.com/?cid=1" }, { ...gare!, googleBusinessUrl: "https://maps.google.com/?cid=2" }] };
    const root = render(<Reviews content={two} />);
    expect(visibleText(root)).toContain(COPY.reviews.seeAll);
    expect(visibleText(root)).not.toContain(COPY.reviews.leaveReview);
    const none = render(<Reviews content={withLocation({ googleBusinessUrl: null })} />);
    expect(none.querySelectorAll("div").filter((d) => d.childNodes.length === 0)).toHaveLength(0);
  });

  it("« Laisser un avis » seulement pour un lien d'avis Google (g.page/r/…)", () => {
    const review = render(<Reviews content={withLocation({ googleBusinessUrl: "https://g.page/r/ABC" })} />);
    expect(review.querySelector('a[href="https://g.page/r/ABC/review"]')).not.toBeNull();
    const profile = render(<Reviews content={withLocation({ googleBusinessUrl: "https://maps.google.com/?cid=1" })} />);
    expect(profile.querySelector('a[href="https://maps.google.com/?cid=1"]')).not.toBeNull();
    expect(profile.querySelector('a[href$="/review"]')).toBeNull();
    expect(render(<Reviews content={withLocation({ googleBusinessUrl: null })} />).querySelectorAll('a[target="_blank"]')).toHaveLength(0);
  });
});

describe("PracticalInfo : bloc de réservation selon le prestataire", () => {
  const doctena = { ...C, booking: { url: "https://www.doctena.lu/fr/rdv", provider: "generic", calLink: null, calOrigin: null } } as SiteContent;
  const cal = {
    ...C,
    booking: { url: "https://cal.eu/exemple/consultation", provider: "cal", calLink: "exemple/consultation", calOrigin: "https://app.cal.eu" },
  } as SiteContent;

  it("Cal.com : agenda intégré et lien de secours dans un nouvel onglet", () => {
    const root = render(<PracticalInfo content={cal} />);
    const text = visibleText(root.querySelector("#rendez-vous")!);
    expect(text).toContain(COPY.infos.bookingText);
    expect(text).toContain(COPY.infos.bookingFallback);
    expect(text).not.toContain(COPY.infos.bookingExternalText);
  });

  it("autre prestataire (Doctena) : un bouton de RDV et l'appel, jamais le message d'échec de l'agenda", () => {
    const root = render(<PracticalInfo content={doctena} />);
    const block = root.querySelector("#rendez-vous")!;
    const text = visibleText(block);
    expect(text).toContain(COPY.infos.bookingExternalText);
    expect(text).not.toContain(COPY.bookingInline.failed);
    expect(text).not.toContain(COPY.infos.bookingFallback);
    const links = bookingAnchors(block, doctena.booking.url);
    expect(links).toHaveLength(1);
    expect(links[0]!.getAttribute("target")).toBeUndefined(); // même onglet : le retour arrière ramène au site
    expect(links[0]!.text).toContain(COPY.cta.book);
    expect(block.querySelectorAll(`button[popovertarget="${CALL_CHOICE_ID}"]`)).toHaveLength(1); // choix du cabinet à appeler
    expectSiteRules(root);
  });
});

describe("PracticalInfo : horaires", () => {
  it("affiche chaque ligne d'horaires seulement si elles existent", () => {
    const withHours = withLocation({ openingHoursLines: ["Lundi : 8h – 19h", "Samedi : 9h – 12h"] });
    expect(visibleText(render(<PracticalInfo content={withHours} />))).toContain("Samedi 9h – 12h"); // jour et horaires en colonnes
    expect(visibleText(render(<PracticalInfo content={withLocation({ openingHoursLines: [] })} />))).not.toContain("Lundi");
  });
});

describe("PracticalInfo : photo, langues, accès", () => {
  const image = (src: string | null) => ({ src, alt: "La salle de consultation", width: 1200, height: 800 });

  it("photo du cabinet seulement si une URL est renseignée (avec l'alt Notion)", () => {
    const withPhoto = { ...C, images: { ...C.images, cabinet: image("https://exemple.test/c.jpg") } };
    expect(render(<PracticalInfo content={withPhoto} />).querySelector('img[alt="La salle de consultation"]')).not.toBeNull();
    expect(render(<PracticalInfo content={{ ...C, images: { ...C.images, cabinet: image(null) } }} />).querySelector('img[alt="La salle de consultation"]')).toBeNull();
  });

  it("langues : ligne affichée seulement si des langues sont renseignées", () => {
    expect(visibleText(render(<PracticalInfo content={{ ...C, languages: ["Français", "Italien"] }} />))).toContain("Français, Italien");
    expect(visibleText(render(<PracticalInfo content={{ ...C, languages: [] }} />))).not.toContain(COPY.infos.labels.languages);
  });

  it("accès : chaque ligne (train, bus, stationnement, PMR) seulement si elle est renseignée", () => {
    const access = { train: "Gare à 280 m", bus: "Lignes 8, 9", parking: "Parking à 150 m", accessibility: "Ascenseur" };
    const all = withLocation({ access });
    const none = withLocation({ access: { train: null, bus: null, parking: null, accessibility: null } });
    const text = visibleText(render(<PracticalInfo content={all} />));
    for (const value of Object.values(access)) expect(text).toContain(value);
    const empty = visibleText(render(<PracticalInfo content={none} />));
    for (const label of [COPY.infos.labels.train, COPY.infos.labels.bus, COPY.infos.labels.parking, COPY.infos.labels.accessibility]) {
      expect(empty).not.toContain(label);
    }
  });

  it("adresse : un seul bouton « Itinéraire » (Google Maps dans un nouvel onglet sans JS), plus de liste d'applications", () => {
    const root = render(<PracticalInfo content={withLocation({ googleBusinessUrl: "https://g.page/r/ABC" })} />);
    // Hors plan du quartier (lui aussi un lien vers l'itinéraire, s'il a été généré).
    const directions = root.querySelectorAll('a[href^="https://www.google.com/maps/"]').filter((a) => !a.closest("figure"));
    expect(directions).toHaveLength(1);
    expect(directions[0]!.getAttribute("href")).toMatch(/^https:\/\/www\.google\.com\/maps\/dir\//);
    expect(directions[0]!.getAttribute("target")).toBe("_blank");
    expect(directions[0]!.getAttribute("rel")).toBe("noopener");
    expect(visibleText(directions[0]!)).toBe(COPY.infos.directions + COPY.newTab); // « nouvel onglet » : lecteurs d'écran
    expect(root.querySelector('a[href="https://g.page/r/ABC"]')).toBeNull(); // la fiche Google reste dans la section Avis
  });
});

describe("Faq : accordéon et aide", () => {
  it("première question ouverte au chargement, les autres fermées ; aide avec le téléphone du cabinet", () => {
    const root = render(<Faq content={C} />);
    const rows = root.querySelectorAll("#faq details.faq-item");
    expect(rows.map((d) => d.hasAttribute("open"))).toEqual(C.faq.map((_, i) => i === 0));
    // au-delà de 5 questions, le reste est replié derrière un <details> natif (réponses toujours dans le HTML)
    const more = root.querySelector("#faq details.faq-more");
    expect(more?.hasAttribute("open")).toBe(false);
    expect(more?.querySelectorAll("details.faq-item").length).toBe(Math.max(C.faq.length - 5, 0));
    expect(root.querySelector(`#faq a[href="tel:${C.contact.phoneE164}"]`)).not.toBeNull();
  });
});

describe("Motifs : ligne d'aide", () => {
  it("phrase d'aide puis le numéro de chaque cabinet (nord-sud, sans le mobile), en liens tel: ; un seul cabinet : son numéro", () => {
    const root = render(<Motifs content={C} />);
    const [dudelange, gare] = C.locations;
    expect(visibleText(root)).toContain(
      `${COPY.motifs.helpLine} Luxembourg-Gare ${gare!.phone!.display} · Dudelange ${dudelange!.phone!.display}`,
    );
    expect(root.querySelectorAll('a[href^="tel:"]').map((a) => a.getAttribute("href"))).toEqual([`tel:${gare!.phone!.e164}`, `tel:${dudelange!.phone!.e164}`]);
    const one = render(<Motifs content={{ ...C, locations: [dudelange!] }} />);
    expect(visibleText(one)).toContain(`${COPY.motifs.helpLine} ${C.contact.phoneDisplay}`);
    expect(one.querySelector(`a[href="tel:${C.contact.phoneE164}"]`)?.text).toBe(C.contact.phoneDisplay);
  });
});

describe("PracticalInfo : téléphones, tarif, horaires et structure des listes", () => {
  const mobile = { display: "+352 691 044 147", e164: "+352691044147" };
  const labelsOf = (root: ReturnType<typeof render>) => root.querySelectorAll("dd > p.font-semibold").map((p) => p.text);

  it("« Cabinet : » puis le numéro ; le mobile ensuite, présenté comme recours, en lien tel:", () => {
    const root = render(<PracticalInfo content={{ ...ONE, contact: { ...C.contact, mobilePhone: mobile } }} />);
    const text = visibleText(root);
    expect(text).toContain(`Cabinet : ${C.contact.phoneDisplay}`);
    expect(text).toContain(`${COPY.infos.mobileFallback.replace(/\u00a0/g, " ")} ${mobile.display}`);
    expect(root.querySelector(`a[href="tel:${mobile.e164}"]`)?.text).toBe(mobile.display);
    const without = render(<PracticalInfo content={{ ...ONE, contact: { ...C.contact, mobilePhone: null } }} />);
    expect(visibleText(without)).not.toContain(COPY.infos.labels.phoneMobile);
    expect(visibleText(without)).toContain(`Cabinet : ${C.contact.phoneDisplay}`);
  });

  it("un cabinet dont le numéro est le mobile : « Mobile : » puis le numéro, sans la ligne de recours (même numéro)", () => {
    const root = render(<PracticalInfo content={{ ...withLocation({ phone: mobile }), contact: { ...C.contact, mobilePhone: mobile } }} />);
    const text = visibleText(root);
    expect(text).toContain(`${COPY.infos.labels.phoneMobile.replace(/\u00a0/g, " ")} ${mobile.display}`);
    expect(text).not.toContain("Cabinet : ");
    expect(text).not.toContain(COPY.infos.mobileFallback.replace(/\u00a0/g, " "));
  });

  it("tarif et horaires : ligne avec son libellé si renseignés, aucune ligne sinon", () => {
    const full = render(<PracticalInfo content={{ ...withLocation({ openingHoursLines: ["Lundi : 8h – 19h"] }), consultation: { ...C.consultation, price: "60 €" } }} />);
    expect(labelsOf(full)).toEqual(expect.arrayContaining([COPY.infos.labels.price, COPY.infos.labels.hours]));
    const empty = render(<PracticalInfo content={{ ...withLocation({ openingHoursLines: [] }), consultation: { ...C.consultation, price: null } }} />);
    expect(labelsOf(empty)).not.toContain(COPY.infos.labels.price);
    expect(labelsOf(empty)).not.toContain(COPY.infos.labels.hours);
  });

  it("listes valides : chaque <dt> dans un <dl>, aucun <dl> imbriqué ni vide (y compris sans tarif)", () => {
    const root = render(<PracticalInfo content={{ ...C, consultation: { ...C.consultation, price: null } }} />);
    expect(root.querySelectorAll("dt").every((dt) => dt.parentNode?.rawTagName === "dl")).toBe(true);
    expect(root.querySelectorAll("dl dl")).toHaveLength(0);
    expect(root.querySelectorAll("dl").filter((dl) => dl.querySelectorAll("dt").length === 0)).toHaveLength(0);
  });
});

describe("PracticalInfo : essentiel visible, détails repliés", () => {
  const sumOf = (d: ReturnType<typeof render>) => d.querySelector("summary h3")?.text;
  const folded = (root: ReturnType<typeof render>) => root.querySelectorAll("#infos details");
  const essentialLabels = (root: ReturnType<typeof render>) =>
    root.querySelectorAll("#infos > div > div > div > div > dl > dd > p.font-semibold").map((p) => p.text);

  it("adresse, téléphone, durée, tarif et horaires (ordre du code, jamais de Notion) hors des blocs repliables ; transports et « bon à savoir » repliés", () => {
    const root = render(<PracticalInfo content={{ ...withLocation({ openingHoursLines: ["Lundi : 8h – 19h"] }), consultation: { ...C.consultation, price: "60 €" } }} />);
    const { labels } = COPY.infos;
    expect(essentialLabels(root)).toEqual([labels.address, labels.phone, labels.duration, labels.price, labels.hours]);
    const blocks = folded(root);
    expect(blocks.map(sumOf)).toEqual([COPY.infos.transportTitle, COPY.infos.moreTitle]);
    expect(blocks.every((d) => !d.hasAttribute("open"))).toBe(true);
    expect(blocks[0].querySelectorAll("dd > p.font-semibold").map((p) => p.text)).toEqual([labels.train, labels.bus, labels.parking, labels.accessibility]);
    expect(blocks[1].querySelectorAll("dd > p.font-semibold").map((p) => p.text)).toEqual([labels.payment, labels.reimbursement, labels.languages]);
  });

  it("sous chaque titre replié : les libellés des seules lignes renseignées", () => {
    const access = { ...ONE.locations[0]!.access, bus: null, accessibility: null };
    const root = render(<PracticalInfo content={{ ...withLocation({ access }), languages: [] }} />);
    const hints = folded(root).map((d) => d.querySelector("summary span")?.text);
    expect(hints).toEqual([
      `${COPY.infos.labels.train} · ${COPY.infos.labels.parking}`,
      `${COPY.infos.labels.payment} · ${COPY.infos.labels.reimbursement}`,
    ]);
  });

  it("bloc « Venir au cabinet » absent quand aucun transport n'est renseigné", () => {
    const none = { train: null, bus: null, parking: null, accessibility: null };
    const blocks = folded(render(<PracticalInfo content={withLocation({ access: none })} />));
    expect(blocks.map(sumOf)).toEqual([COPY.infos.moreTitle]);
  });

  it("un cabinet sans numéro propre : numéro principal du site", () => {
    const root = render(<PracticalInfo content={withLocation({ phone: null })} />);
    const link = root.querySelector(`#infos dl a[href="tel:${C.contact.phoneE164}"]`)!;
    expect(link.text).toBe(C.contact.phoneDisplay);
  });

  it("un cabinet : la liste visible ne contient que l'essentiel (règlement, remboursement et langues restent repliés)", () => {
    const root = render(<PracticalInfo content={ONE} />);
    const visible = root.querySelectorAll("#infos dl").filter((dl) => !dl.closest("details"));
    expect(visible).toHaveLength(1);
    expect(visibleText(visible[0]!)).not.toContain(COPY.infos.labels.payment);
    expect(visibleText(visible[0]!)).not.toContain(COPY.infos.labels.languages);
  });

  it("l'ancre #acces (liens des guides) vise la ligne Adresse, toujours visible", () => {
    const root = render(<PracticalInfo content={ONE} />);
    expect(root.querySelectorAll("#acces")).toHaveLength(1);
    expect(root.querySelector("#acces")?.closest("details")).toBeNull();
    expect(root.querySelector("#acces")?.nextElementSibling?.querySelector("address")).not.toBeNull();
  });
});

describe("About : paragraphes de la biographie", () => {
  it("un retour à la ligne simple reste dans le paragraphe ; lignes vides en fin ignorées", () => {
    const c = { ...C, about: { ...C.about, longBio: "Premier.\nsuite\n\nDeuxième.\n\n" } };
    const paragraphs = render(<About content={c} />).querySelectorAll("p").map((p) => p.text);
    expect(paragraphs).toEqual(expect.arrayContaining(["Premier.\nsuite", "Deuxième."]));
    expect(paragraphs).not.toContain("suite");
    expect(paragraphs.filter((t) => t.trim() === "")).toEqual([]);
  });
});

describe("Reviews : étoiles et date de chaque avis", () => {
  it("étoiles seulement si l'avis a une note ; « Auteur · mois année » seulement si l'avis est daté", () => {
    const reviews = [
      { author: "Anne S.", rating: 5, text: "Très bien.", date: "2026-03-01" },
      { author: "Paul S.", rating: null, text: "Correct.", date: null },
    ];
    const figures = render(<Reviews content={{ ...C, reviews }} />).querySelectorAll("figure");
    expect(figures[0]!.querySelector(".sr-only")?.text).toBe(COPY.starRating("5,0"));
    expect(figures[1]!.querySelectorAll("svg")).toHaveLength(0);
    const caption = (i: number) => visibleText(figures[i]!.querySelector("figcaption")!).trim();
    expect(caption(0)).toMatch(new RegExp(`^Anne S\\. · \\S+ 2026 · ${COPY.reviews.source}$`));
    expect(caption(1)).toBe(`Paul S. · ${COPY.reviews.source}`);
  });
});


describe("plusieurs cabinets", () => {
  const [dudelange, gare] = C.locations;
  const two = (patch: Partial<SiteContent["locations"][number]> = {}): SiteContent => ({ ...C, locations: [dudelange!, { ...gare!, ...patch }] });

  it("PracticalInfo : une fiche titrée par cabinet, du nord au sud (adresse et itinéraire, horaires, transports repliés) ; #acces sur le cabinet principal", () => {
    const noAccess = { train: null, bus: null, parking: null, accessibility: null };
    const root = render(<PracticalInfo content={two({ phone: { display: "+352 22 33 44", e164: "+35222334455" }, access: noAccess })} />);
    // Rendu serveur (et sans JS) : toutes les fiches, les unes sous les autres ; les onglets n'apparaissent qu'avec JS.
    // Luxembourg-Gare (au nord) d'abord : ordre de lecture de la carte.
    const blocks = root.querySelectorAll(`#${dudelange!.id}, #${gare!.id}`);
    expect(blocks.map((b) => b.getAttribute("id"))).toEqual([gare!.id, dudelange!.id]);
    expect(blocks.map((b) => b.querySelector("h3")?.text)).toEqual([gare!.name, dudelange!.name]); // sans numéro : pas de carte du pays
    expect(blocks.flatMap((b) => b.querySelector("h3")!.querySelectorAll("*"))).toHaveLength(0); // ni pastille de numéro vide
    const [gareBlock, dudelangeBlock] = blocks;
    expect(visibleText(dudelangeBlock!)).not.toContain(dudelange!.hint!); // conseil de choix masqué pour l'instant
    expect(visibleText(dudelangeBlock!)).toContain(dudelange!.street);
    expect(visibleText(gareBlock!)).toContain(gare!.street);
    expect(gareBlock!.querySelector('a[href="tel:+35222334455"]')).not.toBeNull(); // numéro propre au cabinet
    expect(gareBlock!.querySelector(`a[href="tel:${C.contact.phoneE164}"]`)).toBeNull(); // jamais le numéro d'un autre cabinet
    expect(dudelangeBlock!.querySelectorAll("details summary h4").map((h) => h.text)).toEqual([COPY.infos.transportTitle]);
    expect(gareBlock!.querySelectorAll("details")).toHaveLength(0); // aucun transport renseigné : pas de bloc vide
    expect(root.querySelectorAll("#acces")).toHaveLength(1);
    expect(root.querySelector("#acces")?.closest(`#${dudelange!.id}`)).not.toBeNull();
    expect(root.querySelectorAll("h1")).toHaveLength(0);
    expectSiteRules(root);
  });

  it("PracticalInfo : fiche d'un cabinet, « Itinéraire » à côté de l'adresse, « Appeler » à côté du numéro ; sans numéro : itinéraire seul", () => {
    const withPhone = render(<PracticalInfo content={two({ phone: { display: "+352 22 33 44", e164: "+35222334455" } })} />).querySelector(`#${gare!.id}`)!;
    const address = withPhone.querySelector("address")!.parentNode!;
    expect(address.querySelectorAll("a").map((a) => visibleText(a))).toEqual([COPY.infos.directions + COPY.newTab]);
    expect(address.querySelector("a")!.getAttribute("href")).toContain(encodeURIComponent(gare!.street));
    const call = withPhone.querySelector('a[href="tel:+35222334455"]')!;
    expect(visibleText(call)).toBe(COPY.infos.callShort);
    expect(visibleText(call.parentNode!)).toContain("+352 22 33 44"); // même ligne que le numéro
    expect(withPhone.querySelectorAll("p address, p div")).toHaveLength(0); // bloc dans un <p> : erreur d'hydratation React
    const noPhone = render(<PracticalInfo content={two({ phone: null })} />).querySelector(`#${gare!.id}`)!;
    expect(noPhone.querySelectorAll('a[href^="tel:"]')).toHaveLength(0);
    // Numéro du cabinet = mobile (cabinet sans standard) : annoncé « Mobile » aux lecteurs d'écran, bouton « Appeler » gardé.
    const mobile = C.contact.mobilePhone!;
    const onMobile = render(<PracticalInfo content={two({ phone: mobile })} />).querySelector(`#${gare!.id}`)!;
    expect(onMobile.querySelectorAll(".sr-only").map((e) => e.text)).toContain(COPY.infos.mobileLabel);
    expect(onMobile.querySelectorAll(".sr-only").map((e) => e.text)).not.toContain(COPY.infos.labels.phone);
    expect(visibleText(onMobile.querySelector(`a[href="tel:${mobile.e164}"]`)!)).toBe(COPY.infos.callShort);
    expect(withPhone.querySelectorAll(".sr-only").map((e) => e.text)).toContain(COPY.infos.labels.phone);
    expect(noPhone.querySelectorAll("a").map((a) => visibleText(a))).toContain(COPY.infos.directions + COPY.newTab);
  });

  it("PracticalInfo : horaires de la semaine en deux colonnes (jour, heures) ; ligne libre sur toute la largeur", () => {
    const lines = ["Lundi : 08:30–19:00", "Montag: 08:30–19:00", "Fermé les jours fériés"];
    const block = render(<PracticalInfo content={two({ openingHoursLines: lines })} />).querySelector(`#${gare!.id}`)!;
    const rows = block.querySelectorAll("dd p.col-span-2");
    expect(rows.map((p) => p.querySelectorAll("span").map((s) => s.text))).toEqual([
      ["Lundi", "08:30–19:00"],
      ["Montag", "08:30–19:00"],
      [],
    ]);
    expect(rows[2]!.text).toBe("Fermé les jours fériés");
  });

  it("PracticalInfo : annonce le nombre de cabinets, un lien par cabinet vers sa fiche, infos communes", () => {
    const root = render(<PracticalInfo content={two()} />);
    const text = visibleText(root);
    expect(text).toContain(COPY.infos.locationsIntro(2));
    const nav = root.querySelector(`nav[aria-label="${COPY.infos.chooseLabel}"]`)!;
    expect(nav.querySelectorAll("a").map((a) => a.getAttribute("href"))).toEqual([`#${gare!.id}`, `#${dudelange!.id}`]);
    expect(nav.querySelectorAll("a").map((a) => a.text)).toEqual(["Luxembourg-Gare", "Dudelange"]);
    // Durée et tarif une seule fois, sous « Dans les deux cabinets », après les fiches des cabinets.
    expect(text).toContain(COPY.infos.sharedTitle(2));
    expect(text.indexOf(COPY.infos.sharedTitle(2))).toBeGreaterThan(text.indexOf(dudelange!.street));
    expect(text.split(C.consultation.durationLabel)).toHaveLength(2);
    // Infos communes visibles : seulement l'essentiel ; paiement, remboursement, langues restent repliés.
    const shared = root.querySelectorAll("h3").find((h) => h.text === COPY.infos.sharedTitle(2))!;
    const dl = shared.nextElementSibling!;
    expect(dl.tagName).toBe("DL");
    const { labels } = COPY.infos;
    const sharedLabels = dl.querySelectorAll("dd > p.font-semibold").map((p) => p.text);
    expect(sharedLabels.length).toBeGreaterThan(0);
    for (const folded of [labels.payment, labels.reimbursement, labels.languages]) expect(sharedLabels).not.toContain(folded);
  });

  it("PracticalInfo : carte du pays gardée en réserve (pas affichée) ; sans plan de quartier généré, pas de plan", () => {
    const root = render(<PracticalInfo content={two({ id: "cabinet-sans-plan" })} />);
    expect(root.querySelector('#infos svg[role="img"]')).toBeNull();
    expect(root.querySelector("#cabinet-sans-plan figure")).toBeNull();
  });

  it("PracticalInfo : mobile rangé dans « Bon à savoir », en dernier recours ; cabinet sans ligne : aucun numéro d'un autre cabinet", () => {
    const root = render(<PracticalInfo content={two({ phone: null })} />);
    const mobile = C.contact.mobilePhone!;
    const more = root.querySelectorAll("details").find((d) => d.querySelector("summary h3")?.text === COPY.infos.moreTitle)!;
    expect(visibleText(more.querySelector("summary")!)).toContain(COPY.infos.mobileLabel);
    const row = more.querySelector(`a[href="tel:${mobile.e164}"]`)!.closest("dd")!;
    expect(visibleText(row)).toBe(`${COPY.infos.mobileLabel}${mobile.display}${COPY.infos.mobileHint}`);
    expect(visibleText(root)).not.toContain(COPY.infos.mobileFallback.replace(/\u00a0/g, " "));
    const gareBlock = root.querySelector(`#${gare!.id}`)!;
    expect(gareBlock.querySelectorAll('a[href^="tel:"]')).toHaveLength(0);
    expect(root.querySelectorAll(`a[href="tel:${mobile.e164}"]`)).toHaveLength(1);
  });

  it("PracticalInfo : un seul cabinet, ni carte de choix ni annonce", () => {
    const root = render(<PracticalInfo content={{ ...C, locations: [dudelange!] }} />);
    expect(root.querySelector(`nav[aria-label="${COPY.infos.chooseLabel}"]`)).toBeNull();
    expect(visibleText(root)).not.toContain(COPY.infos.locationsIntro(1));
  });

  it("PracticalInfo : un bouton de RDV par cabinet, seulement si leurs liens diffèrent (vrais liens, règle 6)", () => {
    expect(visibleText(render(<PracticalInfo content={C} />))).not.toContain(COPY.cta.bookAt("Dudelange"));
    const own = { url: "https://cal.eu/x/gare", provider: "cal" as const, calLink: "x/gare", calOrigin: "https://app.cal.eu" };
    const block = render(<PracticalInfo content={two({ booking: own })} />).querySelector("#rendez-vous")!;
    expect(bookingAnchors(block, C.booking.url).map((a) => a.text)).toEqual([expect.stringContaining(COPY.cta.bookAt("Dudelange"))]);
    expect(bookingAnchors(block, own.url).map((a) => a.text)).toEqual([expect.stringContaining(COPY.cta.bookAt("Luxembourg-Gare"))]);
    expect(visibleText(block)).not.toContain(COPY.infos.bookingText); // pas d'agenda intégré : il ne vise qu'un lien
  });

  it("Reviews : une fiche Google = liens directs ; plusieurs = un bouton par action qui déplie le choix du cabinet", () => {
    const single = render(<Reviews content={two({ googleBusinessUrl: null })} />); // seule Dudelange a une fiche
    expect(visibleText(single)).toContain(COPY.reviews.seeAll);
    expect(single.querySelector("details")).toBeNull();
    expect(single.querySelector(`a[href="${dudelange!.googleBusinessUrl}/review"]`)).not.toBeNull();

    const root = render(<Reviews content={two({ googleBusinessUrl: "https://g.page/r/GARE" })} />);
    const menus = root.querySelectorAll('details[name="avis-google"]');
    expect(menus.map((m) => m.querySelector("summary")?.text.trim())).toEqual([COPY.reviews.seeAll, COPY.reviews.leaveReview]);
    const links = (menu: (typeof menus)[number]) =>
      menu.querySelectorAll("a").map((a) => [a.getAttribute("href"), a.text.trim(), a.getAttribute("aria-label")]);
    expect(links(menus[0]!)).toEqual([
      [dudelange!.googleBusinessUrl, "Dudelange", `${COPY.reviews.seeAllAt("Dudelange")} ${COPY.newTab}`],
      ["https://g.page/r/GARE", "Luxembourg-Gare", `${COPY.reviews.seeAllAt("Luxembourg-Gare")} ${COPY.newTab}`],
    ]);
    expect(links(menus[1]!)).toEqual([
      [`${dudelange!.googleBusinessUrl}/review`, "Dudelange", `${COPY.reviews.leaveReviewAt("Dudelange")} ${COPY.newTab}`],
      ["https://g.page/r/GARE/review", "Luxembourg-Gare", `${COPY.reviews.leaveReviewAt("Luxembourg-Gare")} ${COPY.newTab}`],
    ]);
    expect(root.querySelectorAll('a[target="_blank"]').every((a) => a.getAttribute("rel") === "noopener")).toBe(true);
    // lien qui n'est pas un g.page/r/… : pas de formulaire d'avis, donc pas de menu « Laisser un avis » pour ce lieu
    const mixed = render(<Reviews content={two({ googleBusinessUrl: "https://maps.google.com/?cid=1" })} />);
    expect(mixed.querySelectorAll('details[name="avis-google"]')[1]!.querySelectorAll("a")).toHaveLength(1);
  });
});

describe("splitHoursLine", () => {
  it("« jour : horaires » ; espaces multiples après les deux-points ignorés ; jour sans deux-points seulement", () => {
    expect(splitHoursLine("Lundi :  08:30–19:00")).toEqual({ day: "Lundi", hours: "08:30–19:00" });
    expect(splitHoursLine("Sur RDV:samedi : 9h")).toBeNull();
    expect(splitHoursLine("Fermé les jours fériés")).toBeNull();
  });
});
