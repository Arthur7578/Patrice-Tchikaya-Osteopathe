import { describe, expect, it } from "vitest";
import { validateTranslation, type Problem } from "./validate";

/** Problèmes résumés « clé type » (ex. « a doctor »). */
const summary = (problems: Problem[]) => problems.map((p) => `${p.key ?? "*"} ${p.code}`);
const check = (source: Record<string, string>, translated: unknown, names?: string[]) => summary(validateTranslation(source, translated, names));

describe("validateTranslation", () => {
  const source = { a: "Bonjour <b>vous</b>", b: 'Voir <a n="0">ici</a>' };

  it("accepte une traduction complète qui garde les balises (déplacées)", () => {
    expect(check(source, { a: "<b>You</b>, hello", b: 'See <a n="0">here</a>' })).toEqual([]);
  });

  it.each([
    ["réponse non JSON", null, ["* json"]],
    ["clé manquante", { a: "<b>x</b>" }, ["b missing"]],
    ["texte vide", { a: " ", b: '<a n="0">x</a>' }, ["a missing"]],
    ["balise perdue", { a: "Hello you", b: '<a n="0">x</a>' }, ["a tags"]],
    ["lien renuméroté", { a: "<b>x</b>", b: '<a n="1">x</a>' }, ["b tags"]],
  ])("rejette : %s", (_label, translated, problems) => {
    expect(check(source, translated)).toEqual(problems);
  });

  it("règle 10 : un médecin cité comme profession se traduit fidèlement, dans chaque langue", () => {
    const source = { a: "Consultez un médecin en cas d'urgence.", b: "Consultez un docteur si la douleur persiste." };
    expect(check(source, { a: "See a doctor in an emergency.", b: "See a doctor if the pain persists." })).toEqual([]);
    expect(check(source, { a: "Im Notfall einen Arzt aufsuchen.", b: "Gehen Sie zum Arzt, wenn der Schmerz anhält." })).toEqual([]);
    expect(check(source, { a: "Am Noutfall bei en Dokter goen.", b: "Gitt bei en Dokter." })).toEqual([]);
    expect(check(source, { a: "Em caso de urgência, consulte um médico.", b: "Consulte um médico." })).toEqual([]);
    expect(check({ a: "Suivi médical" }, { a: "Acompanhamento médico" })).toEqual([]); // adjectif portugais
  });

  it("règle 10 : les spécialités françaises traduites par un composé allemand en « -arzt » sont permises", () => {
    expect(check({ a: "Parlez-en à votre généraliste ou à un pédiatre." }, { a: "Sprechen Sie mit Ihrem Hausarzt oder einem Kinderarzt." })).toEqual([]);
    expect(check({ a: "Un dentiste peut vérifier la mâchoire." }, { a: "Ein Zahnarzt kann den Kiefer untersuchen." })).toEqual([]);
  });

  it("règle 10 : refuse une traduction qui présente l'ostéopathe comme médecin, en nommant le mot ajouté", () => {
    expect(check({ a: "Votre ostéopathe" }, { a: "Your doctor" })).toEqual(["a doctor"]);
    expect(check({ a: "Votre ostéopathe" }, { a: "Ären Dokter" })).toEqual(["a doctor"]);
    expect(check({ a: "Au cabinet" }, { a: "In der Arztpraxis" })).toEqual(["a doctor"]);
    expect(check({ a: "Votre ostéopathe" }, { a: "O seu médico" })).toEqual(["a doctor"]);
    // Un médecin cité dans le français n'autorise pas à en ajouter un second (l'ostéopathe).
    const problems = validateTranslation({ a: "Votre ostéopathe, ou un médecin" }, { a: "Your doctor, or a physician" });
    expect(summary(problems)).toEqual(["a doctor"]);
    expect(problems[0]!.reason).toContain('"physician"');
  });

  it("règle 10 : refuse un titre de docteur ajouté devant le nom du praticien, même si le français cite un médecin", () => {
    const names = ["Patrice", "Tchikaya"];
    expect(check({ a: "Patrice Tchikaya vous reçoit. Consultez un médecin si fièvre." }, { a: "Dr Tchikaya will see you. If fever, see a physician." }, names))
      .toEqual(["a doctor", "a title"]);
    expect(check({ a: "Le docteur Martin vous a orienté vers Patrice" }, { a: "Dr Martin referred you to Patrice" }, names)).toEqual([]);
    // Titre déjà dans le français (avis d'un patient cité tel quel) : la traduction le garde.
    expect(check({ a: "Merci au docteur Tchikaya !" }, { a: "Thank you Dr Tchikaya!" }, names)).toEqual([]);
  });
});

describe("validateTranslation : cas limites", () => {
  it("plusieurs mentions ajoutées : toutes citées, séparées par des virgules", () => {
    const [problem] = validateTranslation({ a: "Bonjour" }, { a: "Hallo Arzt und Doktor" });
    expect(problem!.reason).toMatch(/^it mentions a doctor \("Arzt", "Doktor"\) /);
  });

  it("réponse qui n'est pas un objet (texte) : une seule erreur « json », expliquée", () => {
    expect(validateTranslation({ a: "x" }, "texte")).toEqual([{ key: null, code: "json", reason: "the reply was not a JSON object" }]);
  });

  it("balises dans un autre ordre : acceptées ; numéro de lien à deux chiffres changé : refusé", () => {
    expect(check({ a: "<b>un</b> <i>deux</i>" }, { a: "<i>two</i> <b>one</b>" })).toEqual([]);
    expect(check({ a: '<a n="10">x</a>' }, { a: '<a n="11">x</a>' })).toEqual(["a tags"]);
  });

  it("chaque problème est expliqué au traducteur (raison renvoyée avec la demande de correction)", () => {
    const problems = validateTranslation(
      { a: "x", b: "<b>y</b>", c: "Bonjour", d: "Patrice Tchikaya" },
      { a: " ", b: "y", c: "Hallo Arzt", d: "Dr Tchikaya" },
      ["Tchikaya"],
    );
    const doctor = (word: string) =>
      `it mentions a doctor ("${word}") more often than the French text does; the osteopath must never be presented as a doctor, so translate without that mention`;
    expect(problems.map((p) => [p.key, p.code, p.reason])).toEqual([
      ["a", "missing", "the translation is missing or empty"],
      ["b", "tags", "the inline tags differ from the French text; keep exactly the same tags"],
      ["c", "doctor", doctor("Arzt")],
      ["d", "doctor", doctor("Dr")],
      ["d", "title", "it gives the practitioner a doctor title; remove it"],
    ]);
  });
});
