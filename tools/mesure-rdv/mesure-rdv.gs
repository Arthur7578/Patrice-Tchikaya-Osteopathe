/**
 * Mesure des RDV de Patrice : totaux mensuels, sans aucun nom (docs/mesure-growth.md, tools/mesure-rdv/README.md).
 *
 * Google Apps Script, à installer dans le compte Google de Patrice (il lit SA boîte et SON agenda). Écrit dans un
 * Google Sheet de ce même compte, une ligne par mois :
 * - e-mails Doctena (noreply@doctena.com) : réservations, nouveaux patients, annulations, reprogrammations, cabinet,
 *   langue de réservation ;
 * - agenda : RDV pris par le cabinet (titres « RDV (NOM) » ou « Planning des RDV (NOM) »), nouveaux noms, codes de
 *   source notés par Patrice dans les titres ([G], [IA], [D], [BAO], [K], [?]) et absences ([ABS]).
 * Les noms ne servent qu'en mémoire, le temps de repérer un nom jamais vu ; ils ne sont jamais écrits ni journalisés.
 *
 * Les fonctions « pures » (sans Gmail, Agenda ni Sheets) sont testées par tools/mesure-rdv/mesure-rdv.test.ts.
 */

// --- Réglages -------------------------------------------------------------------------------------------------

var MESURE_CONFIG = {
  /** Premier jour pris en compte (Doctena : bascule fin octobre 2026 ; agenda : premier évènement le 26/06/2026). */
  doctenaStart: "2026-10-01",
  agendaStart: "2026-06-01",
  timeZone: "Europe/Luxembourg",
  doctenaSender: "noreply@doctena.com",
  /** Code postal de l'adresse du cabinet dans l'e-mail Doctena → nom du cabinet. */
  cabinets: { "3440": "Dudelange", "2546": "Luxembourg-Gare" },
  spreadsheetName: "Mesure RDV (totaux, sans nom)",
  sheetName: "Mois",
};

var SOURCE_CODES = ["G", "IA", "D", "BAO", "K", "?"];
var LANGUAGES = ["FR", "DE", "EN", "PT", "LB"];

var HEADER = [
  "Mois",
  "Doctena : réservations",
  "dont nouveaux patients",
  "Doctena : annulations",
  "dont nouveaux patients",
  "Doctena : reprogrammations",
  "Réservations Dudelange",
  "Réservations Luxembourg-Gare",
  "Réservations cabinet inconnu",
  "Langue FR",
  "Langue DE",
  "Langue EN",
  "Langue PT",
  "Langue LB",
  "Langue autre ou absente",
  "E-mails Doctena non classés",
  "Agenda : RDV pris par le cabinet",
  "dont nouveaux noms",
  "Source [G] Google",
  "Source [IA]",
  "Source [D] Doctena",
  "Source [BAO] bouche-à-oreille",
  "Source [K] kiné / médecin traitant",
  "Source [?] inconnue",
  "Absences [ABS]",
];

// --- Fonctions pures (testées) ---------------------------------------------------------------------------------

/** Minuscules sans accents, espaces simplifiés : pour comparer des textes. */
function simplify(text) {
  return String(text || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** Nom normalisé pour repérer un patient déjà vu (MAJUSCULES, sans accents ni espaces doubles). */
function normalizeName(name) {
  return simplify(name).toUpperCase();
}

/** « Français », « Deutsch », « English »… → FR, DE, EN, PT, LB ; sinon "autre". */
function languageCode(label) {
  var s = simplify(label);
  if (/^(francais|french|franzosisch)/.test(s)) return "FR";
  if (/^(deutsch|allemand|german)/.test(s)) return "DE";
  if (/^(english|anglais|englisch)/.test(s)) return "EN";
  if (/^(portugues|portugais|portuguese)/.test(s)) return "PT";
  if (/^(letzebuergesch|luxembourgeois|luxembourgish|luxemburgisch)/.test(s)) return "LB";
  return "autre";
}

/**
 * Analyse un e-mail Doctena (objet + texte brut). type : "booking" (réservation), "cancel", "reschedule" ou
 * "other". newPatient : la mention « Nouveau patient » figure dans le profil. Jamais le nom du patient.
 */
function classifyDoctenaEmail(subject, body, cabinets) {
  var s = simplify(subject);
  var b = simplify(body);
  var type = "other";
  if (/annule/.test(s) || /a annule son rendez-vous/.test(b)) type = "cancel";
  else if (/reprogramme|deplace/.test(s) || /a ete deplace/.test(b)) type = "reschedule";
  else if (/nouveau rendez-vous/.test(s) || /nouveau rendez-vous reserve/.test(b)) type = "booking";
  var language = /langue de reservation\s*:\s*([a-z]+)/.exec(b);
  var postal = /\bl-(\d{4})\b/.exec(b);
  return {
    type: type,
    newPatient: /nouveau patient/.test(b),
    language: language ? languageCode(language[1]) : null,
    cabinet: postal ? (cabinets[postal[1]] || "inconnu") : "inconnu",
  };
}

/**
 * Analyse un titre d'évènement de l'agenda. cabinetName : nom du patient d'un RDV pris par le cabinet
 * (« RDV (NOM) », « Planning des RDV (NOM) »), sinon null. codes : codes de source et [ABS] notés par Patrice.
 */
function parseAgendaTitle(title) {
  var text = String(title || "");
  var codes = [];
  var re = /\[(G|IA|D|BAO|K|\?|ABS)\]/gi;
  var match;
  while ((match = re.exec(text)) !== null) codes.push(match[1].toUpperCase());
  var rest = text.replace(re, " ").replace(/\s+/g, " ").trim();
  var booking = /^(?:planning des )?rdv \((.+)\)$/i.exec(rest);
  return { cabinetName: booking ? booking[1] : null, codes: codes };
}

/** Ligne vide (tous les totaux à 0) d'un mois. */
function emptyRow(month) {
  var row = { month: month, sources: {}, languages: {} };
  [
    "bookings", "bookingsNew", "cancels", "cancelsNew", "reschedules", "unclassified",
    "cabinetDudelange", "cabinetGare", "cabinetUnknown", "agendaCabinet", "agendaCabinetNew", "absences",
  ].forEach(function (key) {
    row[key] = 0;
  });
  SOURCE_CODES.forEach(function (code) {
    row.sources[code] = 0;
  });
  LANGUAGES.concat(["autre"]).forEach(function (code) {
    row.languages[code] = 0;
  });
  return row;
}

/**
 * Totaux par mois. emails : [{ month, subject, body }] ; events : [{ month, title }] triés par date (pour repérer
 * le premier passage d'un nom). Renvoie les lignes triées par mois, sans aucun nom.
 */
function aggregate(emails, events, cabinets) {
  var rows = {};
  var row = function (month) {
    if (!rows[month]) rows[month] = emptyRow(month);
    return rows[month];
  };
  emails.forEach(function (email) {
    var r = row(email.month);
    var info = classifyDoctenaEmail(email.subject, email.body, cabinets);
    if (info.type === "booking") {
      r.bookings++;
      if (info.newPatient) r.bookingsNew++;
      if (info.cabinet === "Dudelange") r.cabinetDudelange++;
      else if (info.cabinet === "Luxembourg-Gare") r.cabinetGare++;
      else r.cabinetUnknown++;
      r.languages[info.language || "autre"]++;
    } else if (info.type === "cancel") {
      r.cancels++;
      if (info.newPatient) r.cancelsNew++;
    } else if (info.type === "reschedule") {
      r.reschedules++;
    } else {
      r.unclassified++;
    }
  });
  var seen = {};
  events.forEach(function (event) {
    var info = parseAgendaTitle(event.title);
    if (info.cabinetName === null && info.codes.length === 0) return;
    var r = row(event.month);
    if (info.cabinetName !== null) {
      r.agendaCabinet++;
      var key = normalizeName(info.cabinetName);
      if (!seen[key]) {
        seen[key] = true;
        r.agendaCabinetNew++;
      }
    }
    info.codes.forEach(function (code) {
      if (code === "ABS") r.absences++;
      else r.sources[code]++;
    });
  });
  return Object.keys(rows)
    .sort()
    .map(function (month) {
      return rows[month];
    });
}

/** Lignes du tableau (en-tête compris), dans l'ordre de HEADER. */
function toTable(rows) {
  return [HEADER].concat(
    rows.map(function (r) {
      return [r.month, r.bookings, r.bookingsNew, r.cancels, r.cancelsNew, r.reschedules, r.cabinetDudelange, r.cabinetGare, r.cabinetUnknown]
        .concat(LANGUAGES.concat(["autre"]).map(function (code) {
          return r.languages[code];
        }))
        .concat([r.unclassified, r.agendaCabinet, r.agendaCabinetNew])
        .concat(SOURCE_CODES.map(function (code) {
          return r.sources[code];
        }))
        .concat([r.absences]);
    }),
  );
}

// --- Gmail, Agenda, Sheets (exécuté dans le compte de Patrice) ---------------------------------------------------

/** Lance le relevé complet et réécrit le tableau. Appelé chaque jour par le déclencheur. */
function mettreAJour() {
  var table = toTable(aggregate(readDoctenaEmails_(), readAgendaEvents_(), MESURE_CONFIG.cabinets));
  var sheet = sheet_();
  sheet.clearContents();
  sheet.getRange(1, 1, table.length, HEADER.length).setValues(table);
  sheet.setFrozenRows(1);
  sheet.getRange(1, 1, 1, HEADER.length).setFontWeight("bold");
}

/** À lancer une fois : crée le tableau et le déclencheur quotidien (vers 6 h). */
function installer() {
  ScriptApp.getProjectTriggers().forEach(function (trigger) {
    if (trigger.getHandlerFunction() === "mettreAJour") ScriptApp.deleteTrigger(trigger);
  });
  ScriptApp.newTrigger("mettreAJour").timeBased().everyDays(1).atHour(6).create();
  mettreAJour();
  Logger.log("Tableau : " + SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty("SPREADSHEET_ID")).getUrl());
}

/** Vérification : classement des 10 derniers e-mails Doctena, sans nom ni initiales. */
function diagnostic() {
  readDoctenaEmails_().slice(-10).forEach(function (email) {
    var info = classifyDoctenaEmail(email.subject, email.body, MESURE_CONFIG.cabinets);
    Logger.log([email.month, email.subject, info.type, info.newPatient ? "nouveau" : "non précisé", info.language, info.cabinet].join(" | "));
  });
}

function monthOf_(date) {
  return Utilities.formatDate(date, MESURE_CONFIG.timeZone, "yyyy-MM");
}

function readDoctenaEmails_() {
  var start = new Date(MESURE_CONFIG.doctenaStart + "T00:00:00");
  var query = "from:" + MESURE_CONFIG.doctenaSender + " after:" + MESURE_CONFIG.doctenaStart.replace(/-/g, "/");
  var emails = [];
  var seenIds = {};
  for (var offset = 0; ; offset += 100) {
    var threads = GmailApp.search(query, offset, 100);
    threads.forEach(function (thread) {
      thread.getMessages().forEach(function (message) {
        if (seenIds[message.getId()]) return;
        if (message.getFrom().indexOf(MESURE_CONFIG.doctenaSender) === -1 || message.getDate() < start) return;
        seenIds[message.getId()] = true;
        emails.push({ date: message.getDate(), month: monthOf_(message.getDate()), subject: message.getSubject(), body: message.getPlainBody() });
      });
    });
    if (threads.length < 100) break;
  }
  return emails.sort(function (a, b) {
    return a.date - b.date;
  });
}

function readAgendaEvents_() {
  var start = new Date(MESURE_CONFIG.agendaStart + "T00:00:00");
  var end = new Date();
  end.setMonth(end.getMonth() + 3); // RDV déjà pris pour les semaines à venir
  return CalendarApp.getDefaultCalendar()
    .getEvents(start, end)
    .map(function (event) {
      return { date: event.getStartTime(), month: monthOf_(event.getStartTime()), title: event.getTitle() };
    })
    .sort(function (a, b) {
      return a.date - b.date;
    });
}

function sheet_() {
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty("SPREADSHEET_ID");
  var spreadsheet = id ? SpreadsheetApp.openById(id) : SpreadsheetApp.create(MESURE_CONFIG.spreadsheetName);
  if (!id) props.setProperty("SPREADSHEET_ID", spreadsheet.getId());
  return spreadsheet.getSheetByName(MESURE_CONFIG.sheetName) || spreadsheet.getSheets()[0].setName(MESURE_CONFIG.sheetName);
}
