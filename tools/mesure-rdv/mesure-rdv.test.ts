import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { describe, expect, it } from "vitest";

/** Le script Apps Script n'a pas de modules : on l'exécute dans un contexte isolé et on lit ses fonctions. */
type Row = Record<string, number | string | Record<string, number>>;
type Script = {
  classifyDoctenaEmail(subject: string, body: string, cabinets: Record<string, string>): Record<string, unknown>;
  parseAgendaTitle(title: string): { cabinetName: string | null; codes: string[] };
  languageCode(label: string): string;
  normalizeName(name: string): string;
  aggregate(emails: { month: string; subject: string; body: string }[], events: { month: string; title: string }[], cabinets: Record<string, string>): Row[];
  toTable(rows: Row[]): (string | number)[][];
  HEADER: string[];
  MESURE_CONFIG: { cabinets: Record<string, string> };
};
const S = {} as Script;
runInNewContext(readFileSync(new URL("./mesure-rdv.gs", import.meta.url), "utf8"), S);
const CABINETS = S.MESURE_CONFIG.cabinets;

// E-mails fictifs, au format du texte brut attendu des e-mails Doctena (captures du 20/12/2026).
const booking = (profile: string, postal = "2546") =>
  `Nouveau rendez-vous réservé\nDétails du rendez-vous\nmar. 15 déc.\n18:45\nPatient\nX. Y.\nMotif de la visite\nConsultation d'ostéopathie\nProfil\n${profile}\nPatrice Tchikaya\n5 Rue Exemple\nL-${postal} Luxembourg`;
const NEW_FR = "Nouveau patient · Femme · Langue de réservation : Français";
const cancel = (profile: string) => `X. Y. a annulé son rendez-vous\nDétails du rendez-vous\nProfil\n${profile}\nL-3440 Dudelange`;
const reschedule = "Le rendez-vous de X. Y. a été déplacé\nCe qui a changé\nCONFIRMÉ\nL-2546 Luxembourg";

describe("classifyDoctenaEmail", () => {
  it("réservation d'un nouveau patient : cabinet d'après le code postal, langue", () => {
    expect(S.classifyDoctenaEmail("Nouveau rendez-vous réservé", booking(NEW_FR), CABINETS)).toEqual({
      type: "booking",
      newPatient: true,
      language: "FR",
      cabinet: "Luxembourg-Gare",
    });
    expect(S.classifyDoctenaEmail("Nouveau rendez-vous réservé", booking(NEW_FR, "3440"), CABINETS).cabinet).toBe("Dudelange");
  });

  it("sans la mention « Nouveau patient » : non précisé ; code postal inconnu ou absent : cabinet inconnu", () => {
    const info = S.classifyDoctenaEmail("Nouveau rendez-vous réservé", booking("Homme · Langue de réservation : Deutsch", "9999"), CABINETS);
    expect(info).toMatchObject({ newPatient: false, language: "DE", cabinet: "inconnu" });
    expect(S.classifyDoctenaEmail("Nouveau rendez-vous réservé", "Nouveau rendez-vous réservé", CABINETS)).toMatchObject({ language: null, cabinet: "inconnu" });
  });

  it("annulation et reprogrammation, par l'objet ou par le texte", () => {
    expect(S.classifyDoctenaEmail("Un rendez-vous a été annulé", cancel(NEW_FR), CABINETS)).toMatchObject({ type: "cancel", newPatient: true });
    expect(S.classifyDoctenaEmail("(objet inconnu)", cancel("Homme"), CABINETS).type).toBe("cancel");
    expect(S.classifyDoctenaEmail("Un rendez-vous a été reprogrammé", reschedule, CABINETS).type).toBe("reschedule");
    expect(S.classifyDoctenaEmail("(objet inconnu)", reschedule, CABINETS).type).toBe("reschedule");
    expect(S.classifyDoctenaEmail("(objet inconnu)", booking(NEW_FR), CABINETS).type).toBe("booking");
  });

  it("autre e-mail Doctena (newsletter, facture…) : other", () => {
    expect(S.classifyDoctenaEmail("Votre facture Doctena", "Merci de votre confiance", CABINETS).type).toBe("other");
  });
});

describe("languageCode", () => {
  it.each([
    ["Français", "FR"], ["Deutsch", "DE"], ["English", "EN"], ["Português", "PT"], ["Lëtzebuergesch", "LB"],
    ["Luxembourgeois", "LB"], ["Allemand", "DE"], ["Anglais", "EN"], ["Portugais", "PT"], ["Italiano", "autre"],
  ])("%s → %s", (label, code) => expect(S.languageCode(label)).toBe(code));
});

describe("parseAgendaTitle", () => {
  it("RDV pris par le cabinet, avec ou sans « Planning des », codes de source autour", () => {
    expect(S.parseAgendaTitle("RDV (JEAN DUPONT)")).toEqual({ cabinetName: "JEAN DUPONT", codes: [] });
    expect(S.parseAgendaTitle("Planning des RDV (JEAN  DUPONT)").cabinetName).toBe("JEAN DUPONT"); // espaces simplifiés
    expect(S.parseAgendaTitle("[g] RDV (JEAN DUPONT) [ABS]")).toEqual({ cabinetName: "JEAN DUPONT", codes: ["G", "ABS"] });
  });

  it("titre « Prénom Nom » ou évènement personnel : pas un RDV du cabinet, codes quand même lus", () => {
    expect(S.parseAgendaTitle("Jean Dupont [IA]")).toEqual({ cabinetName: null, codes: ["IA"] });
    expect(S.parseAgendaTitle("Off")).toEqual({ cabinetName: null, codes: [] });
    expect(S.parseAgendaTitle("[?] Marie Curie [BAO] [K] [D]").codes).toEqual(["?", "BAO", "K", "D"]);
  });
});

describe("aggregate et toTable", () => {
  const emails = [
    { month: "2026-11", subject: "Nouveau rendez-vous réservé", body: booking(NEW_FR) },
    { month: "2026-11", subject: "Nouveau rendez-vous réservé", body: booking("Homme · Langue de réservation : English", "3440") },
    { month: "2026-11", subject: "Nouveau rendez-vous réservé", body: booking("Femme", "0000") },
    { month: "2026-11", subject: "Un rendez-vous a été annulé", body: cancel(NEW_FR) },
    { month: "2026-11", subject: "Un rendez-vous a été annulé", body: cancel("Homme") },
    { month: "2026-12", subject: "Un rendez-vous a été reprogrammé", body: reschedule },
    { month: "2026-12", subject: "Votre facture", body: "Merci" },
  ];
  const events = [
    { month: "2026-10", title: "RDV (JEAN DUPONT)" },
    { month: "2026-10", title: "Off" },
    { month: "2026-11", title: "[G] Planning des RDV (jean  dupont)" },
    { month: "2026-11", title: "RDV (ÉLISE MARTIN) [ABS]" },
    { month: "2026-11", title: "Jean Dupont [IA]" },
  ];

  it("totaux par mois, triés ; nom déjà vu (même écrit autrement) : pas nouveau ; aucun nom dans le résultat", () => {
    const rows = S.aggregate(emails, events, CABINETS);
    expect(rows.map((r) => r.month)).toEqual(["2026-10", "2026-11", "2026-12"]);
    const [oct, nov, dec] = rows;
    expect(oct).toMatchObject({ agendaCabinet: 1, agendaCabinetNew: 1, bookings: 0 });
    expect(nov).toMatchObject({
      bookings: 3, bookingsNew: 1, cancels: 2, cancelsNew: 1, reschedules: 0, unclassified: 0,
      cabinetDudelange: 1, cabinetGare: 1, cabinetUnknown: 1, agendaCabinet: 2, agendaCabinetNew: 1, absences: 1,
    });
    expect(nov.languages).toMatchObject({ FR: 1, EN: 1, autre: 1 });
    expect(nov.sources).toMatchObject({ G: 1, IA: 1, D: 0 });
    expect(dec).toMatchObject({ reschedules: 1, unclassified: 1 });
    expect(JSON.stringify(rows)).not.toMatch(/DUPONT|MARTIN|X\. Y\./i);
  });

  it("tableau : en-tête puis une ligne par mois, autant de colonnes que l'en-tête", () => {
    const table = S.toTable(S.aggregate(emails, events, CABINETS));
    expect(table[0]).toEqual(S.HEADER);
    expect(table).toHaveLength(4);
    table.forEach((line) => expect(line).toHaveLength(S.HEADER.length));
    expect(table[2]!.slice(0, 9)).toEqual(["2026-11", 3, 1, 2, 1, 0, 1, 1, 1]);
    expect(table[2]!.slice(-9)).toEqual([2, 1, 1, 1, 0, 0, 0, 0, 1]);
  });

  it("normalizeName : majuscules, sans accents ni espaces doubles", () => {
    expect(S.normalizeName("  élise   Martin ")).toBe("ELISE MARTIN");
  });
});
