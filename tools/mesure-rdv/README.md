# Mesure des RDV : script Google Apps Script

Écrit chaque jour, dans un Google Sheet du compte de Patrice, **une ligne de totaux par mois** :

- d'après les e-mails Doctena (`noreply@doctena.com`) : réservations, nouveaux patients, annulations
  (et celles des nouveaux patients), reprogrammations, cabinet (d'après le code postal), langue de réservation ;
- d'après l'agenda : RDV pris par le cabinet (titres « RDV (NOM) » ou « Planning des RDV (NOM) ») et noms jamais vus,
  codes de source notés par Patrice dans les titres, absences `[ABS]`.

**Aucun nom n'est écrit** : le tableau ne contient que des nombres. Les e-mails et l'agenda restent dans le compte de
Patrice ; le script s'exécute dans ce compte, chez Google, et rien ne passe par ce dépôt ni par Claude.

Cadre et lecture des chiffres : `docs/mesure-growth.md`.

## Installation (une fois, 5 minutes)

À faire **connecté au compte Google de Patrice** (`patrice.tchikaya.pro@gmail.com`), sur ordinateur.

1. Ouvrir <https://script.google.com>, puis **Nouveau projet**. Le renommer « Mesure RDV ».
2. Effacer le contenu de `Code.gs`, puis y coller **tout** le fichier `tools/mesure-rdv/mesure-rdv.gs` de ce dépôt.
   Enregistrer (icône disquette).
3. En haut, choisir la fonction **`installer`**, puis **Exécuter**.
4. Google demande des autorisations : lire Gmail, lire l'agenda, créer un tableur, s'exécuter automatiquement.
   Comme le script n'est pas publié par Google, un écran « Google n'a pas validé cette application » s'affiche :
   **Paramètres avancés**, puis **Accéder à Mesure RDV (non sécurisé)**. C'est le script qu'on vient de coller,
   dans le compte de Patrice : il n'envoie rien ailleurs.
5. À la fin, le **Journal d'exécution** affiche le lien du tableau « Mesure RDV (totaux, sans nom) » (aussi visible
   dans Google Drive). Le partager avec Arthur **en lecture seule**.

Le tableau est ensuite recalculé chaque jour vers 6 h, depuis le 01/10/2026 (Doctena) et le 01/06/2026 (agenda).

## Vérifier que le classement est juste

Après l'installation, choisir la fonction **`diagnostic`** puis **Exécuter**. Le journal liste les 10 derniers
e-mails Doctena avec ce que le script en a compris : mois, objet, type (`booking`, `cancel`, `reschedule`, `other`),
« nouveau » ou « non précisé », langue, cabinet. Aucun nom ni initiale n'y figure.

À comparer avec la boîte de Patrice. Si une colonne paraît fausse, ou si « E-mails Doctena non classés » n'est pas à 0
dans le tableau, Doctena a peut-être changé ses e-mails : copier les lignes du journal (sans données de patient) dans
une session Claude Code pour corriger le script, puis recoller le fichier mis à jour.

## Limites connues

- **Doctena seulement depuis la bascule** (fin octobre 2026) ; les RDV pris par téléphone n'apparaissent que dans les
  colonnes « Agenda ».
- **« Nouveau patient »** = nouveau pour Doctena : un patient venu avant par téléphone peut y apparaître comme
  nouveau. Le libellé d'un patient déjà connu n'a pas été vu : il est compté « non précisé ».
- **Mois** : celui de l'e-mail (date de la réservation ou de l'annulation) pour Doctena ; celui du RDV pour l'agenda
  (les mois à venir sont donc partiels).
- **Nouveaux noms de l'agenda** : l'agenda commence le 26/06/2026, donc les premiers mois comptent comme nouveaux
  d'anciens patients revenus.
- Les absences ne sont connues que si Patrice note `[ABS]` dans le titre.
- Le format « Prénom Nom » seul de l'agenda (probablement Doctena) n'est pas compté, pour ne pas compter deux fois les
  RDV Doctena ni les évènements personnels.

## Codes à noter dans les titres de l'agenda

`[G]` Google (recherche ou fiche) · `[IA]` ChatGPT, Gemini… · `[D]` Doctena · `[BAO]` bouche-à-oreille ·
`[K]` kiné ou médecin traitant · `[?]` inconnu · `[ABS]` absent. Majuscules ou minuscules, n'importe où dans le titre.

## Modifier le script

Le fichier de référence est `tools/mesure-rdv/mesure-rdv.gs` ; ses fonctions de calcul sont testées par
`tools/mesure-rdv/mesure-rdv.test.ts` (`npm test`). Après une modification, recoller le fichier entier dans le projet
Apps Script.
