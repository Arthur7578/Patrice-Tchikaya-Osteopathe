# Mesurer l'effet de la prestation growth (SEO / GEO)

Cadrage du 19/12/2026, avant le démarrage de l'expert growth (prévu à partir du 21/12/2026). But : pouvoir dire dans
3 à 6 mois si sa prestation a **plausiblement** rapporté plus qu'elle n'a coûté, sans se raconter d'histoire.

Niveaux de confiance : **[Certain]** vérifié · **[Likely]** forte inférence · **[Guessing]** à vérifier.

## 1. Ce qu'on pourra et ne pourra pas dire

- On **ne pourra pas** prouver qu'un patient vient de l'expert. Un patient voit la fiche Google, demande à une IA,
  lit le site, réserve sur Doctena ou appelle : aucun outil ne relie ces étapes de bout en bout. [Certain]
- Les volumes sont petits : quelques nouveaux patients de plus ou de moins par mois, c'est souvent du hasard
  (vacances, météo, bouche-à-oreille). Un « +20 % » sur un mois ne prouve rien à lui seul. [Likely]
- Ce qu'on **pourra** dire : un **faisceau d'indices**. Les indicateurs SEO et GEO bougent sur ce que l'expert a
  travaillé, et pas ailleurs. Les patients qui disent venir de Google ou d'une IA sont plus nombreux. Les nouveaux
  patients venus progressent au-delà de la saison. Le tout est lu avec des règles **fixées avant le démarrage**
  (§ 7), pour ne pas interpréter après coup ce qui arrange.
- Conclusion attendue : une fourchette (« entre 0 et 3 patients par mois lui sont attribuables, rentable si ≥ 1 »),
  pas un ROI au centime.

## 2. Indicateurs

### Résultat : ce que veut Patrice

| Indicateur | Définition | Source |
|---|---|---|
| **Nouveaux patients venus / mois** (indicateur principal) | Premier RDV d'un patient jamais vu, effectivement honoré (ni annulé ni absent) | Agenda Google de Patrice, Doctena |
| RDV honorés / mois | Toutes séances effectuées | Agenda |
| Taux d'annulation et d'absence des nouveaux patients | Annulés + absents / RDV pris par de nouveaux patients | Agenda, Doctena |
| Taux de remplissage | Créneaux occupés / créneaux ouverts | Agenda |

Le **taux de remplissage** est indispensable. Si l'agenda est déjà plein, plus de demande ne crée pas plus de RDV :
l'effet de l'expert serait invisible dans les RDV, mais visible dans les délais d'attente ou les refus. [Likely]

### Ce que l'agenda de Patrice permet (lu le 19/12/2026, une semaine de novembre)

Agenda partagé avec Arthur en lecture seule. Constats sur l'échantillon, sans aucun nom recopié :

- **Deux formats de RDV patient** : un titre « Prénom Nom » seul, sans description (créé par une synchronisation,
  probablement Doctena [Guessing]) ; et « RDV (NOM) » avec la description « Réservé par … Consultation
  ostéopathique » (outil de réservation à identifier [Guessing]). Il faut savoir lequel vient de Doctena et lequel
  du téléphone ou du cabinet.
- **Évènements personnels dans le même agenda** (congés, rendez-vous privés). Il faut un tri pour ne compter que
  les patients. Il sera fiable à 90 % environ, pas à 100 % [Guessing].
- **Annulations invisibles** : un RDV annulé disparaît de l'agenda, et une absence n'y est pas notée [Likely].
  L'agenda donne donc les **RDV présents dans l'agenda**, pas exactement les « patients venus ». Les annulations et
  absences sont à prendre dans Doctena, ou à noter par Patrice (par exemple `[ABS]` dans le titre).
- **Cabinet non indiqué** dans les évènements : pas de répartition Dudelange / Luxembourg-Gare possible depuis
  l'agenda, sauf si le lieu est renseigné.
- **Historique court : premier évènement le 26/06/2026** [Certain]. Il n'y a donc pas de comparaison possible avec
  2025, ni de correction de saison depuis l'agenda. Point de départ possible : juillet à novembre 2026 (été atypique),
  ou septembre à novembre seulement.
- **Nouveau patient** : déductible, un nom jamais vu auparavant dans l'agenda. Avec 6 mois d'historique, d'anciens
  patients revenus seront comptés comme nouveaux, surtout sur les premiers mois. Le chiffre sera surestimé au
  début puis plus juste [Likely]. Les noms mal orthographiés d'un format à l'autre (majuscules, double espace)
  sont à normaliser.
- Les premiers évènements « Planning des RDV (NOM) » / « RDV (NOM) » ont été réservés depuis l'adresse d'un kiné du
  cabinet, avec le numéro du cabinet : ce format semble être celui des **réservations faites par le cabinet**
  (téléphone, accueil) via une page de réservation Google [Likely]. Le format « Prénom Nom » seul serait alors
  Doctena [Guessing]. À confirmer avec Patrice.
- Le relevé doit être fait par un script qui ne sort **que des totaux**. Les noms restent dans l'agenda, jamais dans
  ce dépôt.

### Ce que les e-mails Doctena permettent (captures du 20/12/2026)

Doctena (`noreply@doctena.com`) envoie à Patrice un e-mail par évènement, avec les **initiales** du patient
seulement [Certain] :

- « Nouveau rendez-vous réservé », « Un rendez-vous a été annulé » (« X a annulé son rendez-vous »), « Un
  rendez-vous a été reprogrammé » (« … a été déplacé »).
- Profil : **« Nouveau patient »**, genre, **langue de réservation**. Le libellé d'un patient déjà connu n'a pas
  encore été vu.
- **Adresse du cabinet**, donc répartition Dudelange / Luxembourg-Gare.

Cela comble deux manques de l'agenda : les annulations et le repérage des nouveaux patients. Restent hors Doctena
les RDV pris par téléphone ou par le cabinet, et les absences.

**Relevé automatique** : script Google Apps Script installé dans le compte de Patrice (`tools/mesure-rdv/`). Chaque
jour, il écrit dans un Google Sheet de ce compte une ligne de **totaux** par mois, à partir des e-mails Doctena et de
l'agenda (RDV « RDV (NOM) », codes de source, `[ABS]`). Aucun nom n'est écrit, et rien ne quitte le compte de
Patrice. Mode d'emploi : `tools/mesure-rdv/README.md`.

### Contribution : ce que l'expert influence directement

| Indicateur | Source | Historique disponible |
|---|---|---|
| Clics et impressions Google **hors requêtes de marque** (sans « tchikaya », « patrice »), par page et par langue | Search Console | Depuis la mise en ligne, début octobre 2026 (Search Console garde 16 mois) [Certain] |
| Position sur la liste des requêtes ciblées par l'expert | Search Console | Oui |
| Fiche Google : appels, itinéraires, clics vers le site, recherches qui l'affichent | Fiche Google, onglet Performances | Oui, plusieurs mois [Likely] |
| Visites du site par source (google, chatgpt.com, perplexity.ai, gemini.google.com, bing.com…) et par UTM | Vercel Web Analytics | **Non** : rien avant son activation |
| Clics `booking_click` (RDV), `phone_click` (appel), `directions_click` (itinéraire) | Vercel Web Analytics (événements) | **Non** |
| Visibilité dans les IA : les **10 questions** de l'audit du 04/12/2026, même protocole | `docs/audits/2026-12-04-visibilite-ia-google.md` | Oui : point de départ déjà fait [Certain] |
| Vues du profil et RDV pris en ligne | Espace pro Doctena | À vérifier [Guessing] |

## 3. Point de départ (à figer avant le démarrage de l'expert)

Période de référence : **septembre à novembre 2026** (3 mois complets ; décembre est atypique avec les fêtes).
L'agenda ne remonte qu'au 26/06/2026 : pas de comparaison avec 2025 possible (§ 2).

| Indicateur | Sept. 2026 | Oct. 2026 | Nov. 2026 | Même période 2025 | Qui le relève |
|---|---|---|---|---|---|
| Nouveaux patients venus | | | | | Patrice (agenda) |
| RDV honorés | | | | | Patrice |
| Annulations et absences des nouveaux patients | | | | | Patrice |
| Taux de remplissage | | | | | Patrice |
| Clics Google hors marque | — (site pas en ligne) | | | — | Arthur (Search Console) |
| Impressions Google hors marque | — | | | — | Arthur |
| Fiche Google : appels / itinéraires / clics site | | | | | Arthur |
| Visibilité IA (cité / source, sur 200 réponses) | 88 % / 78 % au 04/12/2026 | | | — | Déjà relevé |

Le site n'a pas de mesure d'audience avant son activation. Elle démarrera le même jour que l'expert : il n'y aura
donc **pas** de point de départ « site » propre. On s'appuiera sur Search Console, la fiche Google et l'agenda, qui
ont un historique. [Certain]

**Données de santé.** L'agenda contient des noms de patients, donc des données de santé (RGPD, article 9). Patrice
ne relève que des **totaux** ; aucun nom ne sort de son agenda, ni dans ce dépôt, ni chez l'expert.

## 4. Facteurs qui brouillent la lecture

À noter dans le journal (§ 6), pour ne pas les attribuer à l'expert :

- **Cabinet de Luxembourg-Gare**, ajouté au site début décembre 2026 (date d'ouverture à préciser) : plus de créneaux et une nouvelle zone. Lire les
  indicateurs **par cabinet** quand c'est possible.
- **Plan d'action « visibilité dans l'IA de Google »** (issue #80) : actions hors site (Doctena, fiche Google,
  dudelange-kine.lu) et sur le site, en cours **avant** l'expert. Son effet se mélangera au sien.
- **Site jeune** (en ligne depuis début octobre 2026) : Google l'indexe et le classe progressivement, donc ses
  clics montent naturellement les premiers mois, expert ou pas. C'est la raison principale de la comparaison avec
  des pages témoins (§ 5.2). [Likely]
- Passage de Cal.com à Doctena (octobre 2026).
- Saison : janvier (bonnes résolutions, reprise du sport), vacances scolaires, été.
- Capacité de Patrice : congés, formations, créneaux ajoutés ou retirés.
- Avis Google reçus, bouche-à-oreille, partenariats avec des kinés ou des clubs.

## 5. Attribution : quatre méthodes croisées

1. **Avant / après, corrigé de la saison.** Comparer chaque mois au point de départ et au même mois de l'année
   précédente (agenda seulement : le site n'a pas d'année précédente).
2. **Pages travaillées contre pages témoins** (méthode la plus solide pour le SEO). L'expert **déclare à l'avance**
   les pages et requêtes qu'il travaille. Dans Search Console, on compare leur progression à celle des pages qu'il ne
   touche pas. Si tout monte pareil, ce n'est pas lui. [Likely]
3. **Source déclarée par le patient.** Au premier RDV, demander « Comment m'avez-vous trouvé ? » et noter un code
   dans le titre de l'évènement de l'agenda :
   - `[G]` Google (recherche ou fiche) · `[IA]` ChatGPT, Gemini… · `[D]` Doctena · `[BAO]` bouche-à-oreille ·
     `[K]` kiné ou médecin traitant · `[?]` inconnu.
   - Oublis attendus : suivre aussi le **taux de renseignement** (nouveaux patients avec un code / nouveaux patients).
     En dessous de 60 % [Guessing], cette source sert d'indication, pas de chiffre.
   - Patrice confond souvent Google et Doctena : c'est normal, `[G]` et `[D]` seront lus ensemble.
4. **Liens marqués (UTM)** pour tout lien que l'expert crée vers le site (annuaires, articles, réseaux, fiche
   Google). Format : `?utm_source=<site>&utm_medium=<referral|social|gbp>&utm_campaign=growth-2027`. La fiche Google
   utilise déjà `utm_source=google&utm_medium=organic&utm_campaign=gbp` (PLAN § 16). Vercel Web Analytics lit les UTM
   sans cookie. [Certain : `utmSource` est une dimension de son API]

## 6. Journal des changements

L'expert tient ce journal (condition à poser dès le départ). Arthur y ajoute les changements du site et Patrice
ceux du cabinet. Sans journal, impossible de relier une hausse à une action.

| Date | Action | Pages / requêtes / canal | Qui |
|---|---|---|---|
| | | | |

## 7. Règles de lecture, fixées avant le démarrage

- **Bilans : à convenir avec l'expert.** Position d'Arthur (19/12/2026) : bilan à **2 mois** (vers le
  21/02/2027), arrêt si l'impact n'est pas rentable.
- **Limite de ce bilan à 2 mois** : le SEO met en général 3 à 6 mois à se traduire en visites, puis en RDV [Likely].
  À 2 mois, la rentabilité ne sera presque jamais démontrable, même pour une bonne prestation. Ce bilan ne peut juger
  que les **signes avancés**. Proposition à négocier avec l'expert :
  - **à 2 mois, continuer** si au moins un signe avancé progresse nettement sur ce qu'il a travaillé, et pas
    ailleurs : impressions ou positions des pages et requêtes déclarées (comparées aux pages témoins), visibilité dans
    les 10 questions IA, actions de la fiche Google ;
  - **à 2 mois, arrêter** si rien ne bouge, même sur ces signes, ou si le journal des actions n'est pas tenu ;
  - **à 4 mois** (vers fin avril 2027) : bilan de rentabilité sur les patients (§ 8). Arrêt si le seuil n'est pas
    plausiblement atteint.
  - Aucune conclusion sur un seul mois.
- **Seuil de rentabilité** (§ 8) : la prestation est rentable si elle apporte au moins **N nouveaux patients venus
  par mois**, N étant calculé une fois le nombre moyen de séances connu.
- **Verdict de rentabilité** (bilan à 4 mois proposé ; valeurs à valider avec l'expert) :
  - **Effet probable** : les pages travaillées progressent nettement plus que les pages témoins (clics hors
    marque) **et** les nouveaux patients `[G]` + `[IA]` dépassent le point de départ d'au moins N par mois en
    moyenne sur 3 mois **et** l'indicateur principal ne baisse pas.
  - **Effet possible** : seuls les indicateurs SEO / GEO progressent, sans hausse visible des patients.
    Continuer 3 mois au plus, ou renégocier sur un objectif mesurable.
  - **Pas d'effet visible** : pages travaillées comme pages témoins, aucune source déclarée en hausse.
- La qualité compte : une hausse des RDV accompagnée d'une hausse des annulations et absences des nouveaux patients
  n'est pas une réussite.

## 8. Modèle de ROI

- Coût : **200 € par mois** (à confirmer), soit 2 400 € par an.
- Valeur d'un nouveau patient = tarif (100 € la séance [Certain : Notion]) × nombre moyen de séances par nouveau
  patient sur 12 mois (**inconnu** : à relever dans l'agenda sur 2025).
- Seuil de rentabilité = 200 € ÷ valeur d'un nouveau patient. Exemples :

| Séances par nouveau patient | Valeur | Nouveaux patients / mois pour rentabiliser |
|---|---|---|
| 1 | 100 € | 2 |
| 2 | 200 € | 1 |
| 3 | 300 € | 0,7 |

C'est sur le **chiffre d'affaires** (sans les frais du cabinet). Le seuil est bas : 1 à 2 patients par mois. C'est
une bonne nouvelle pour la rentabilité, mais un tel écart est noyé dans les variations normales. D'où le faisceau
d'indices plutôt qu'un chiffre unique. [Likely]

## 9. Outils de mesure

| Option | Cookies / bannière | Événements (clics RDV, appel, itinéraire) | Coût | Avis |
|---|---|---|---|---|
| **Vercel Web Analytics** (déjà dans le code) | Aucun | Plan payant probablement requis [Likely] | Gratuit en visites ; Pro ~20 $/mois | Retenu pour démarrer : rien à coder |
| Umami Cloud ou Plausible | Aucun | Oui | Umami : offre gratuite [Likely] · Plausible : ~9 €/mois [Likely] | Alternative moins chère ; nouvel écart à la règle 5 (script tiers), à décider |
| GA4 via GTM (déjà en place, après consentement) | Oui, bannière | Oui (dataLayer déjà alimenté) | Gratuit | Ne voit que les visiteurs qui acceptent : bon pour les tendances, faux pour les volumes |
| Cloudflare Web Analytics | Aucun | Non [Likely] | Gratuit | Insuffisant sans événements |
| Contentsquare | Selon configuration | Oui | Offre gratuite limitée [Guessing] | Disproportionné pour ce site |

Le code envoie déjà chaque événement à Vercel **et**, si le visiteur a accepté, au dataLayer GTM
(`src/components/booking/track.ts`). Changer d'outil ne demande que de modifier `trackEvent`.

## 10. À faire avant le démarrage

**Arthur**
- [ ] Activer **Web Analytics** dans Vercel (projet `patrice-tchikaya-osteopathe`, onglet Analytics). Le connecteur
      n'a pas les droits (403 le 19/12/2026). Vérifier après une semaine, dans l'onglet Events, que
      `booking_click`, `phone_click` et `directions_click` remontent ; sinon, décider : Pro ou autre outil (§ 9).
- [ ] Search Console : vérifier l'accès, exporter les pages et requêtes d'octobre à mi-décembre 2026 (CSV),
      remplir le § 3.
- [ ] Fiche Google : relever les Performances de septembre à novembre, remplir le § 3.
- [ ] Donner à l'expert un accès **lecture seule** (Search Console « utilisateur restreint »), jamais l'agenda.

**Patrice**
- [ ] Installer le script de relevé dans son compte (ou laisser Arthur le faire), puis partager le tableau avec
      Arthur en lecture seule (`tools/mesure-rdv/README.md`). Il remplit seul la partie RDV du § 3.
- [ ] Estimer le nombre moyen de séances par nouveau patient (§ 8) : l'agenda ne remonte qu'à fin juin 2026.
- [ ] À partir du premier RDV après le démarrage : code de source dans le titre de l'évènement (§ 5.3), et `[ABS]`
      pour une absence. Le script les compte.

**Avec l'expert (au premier échange)**
- [ ] Son KPI principal, et l'objectif chiffré à 3 et 6 mois.
- [ ] La liste des pages et requêtes qu'il va travailler (pour les pages témoins).
- [ ] Le journal des actions (§ 6) et les UTM sur ses liens (§ 5.4).
- [ ] Les règles de lecture du § 7, connues de tous dès le départ.

## 11. Suivi mensuel

Le tableau « Mesure RDV » (`tools/mesure-rdv/`) donne chaque jour la partie RDV. Un tableau de suivi complet
reprendra chaque mois, vers le 5 : les indicateurs du § 2 (dont Search Console, fiche Google et Vercel), la
comparaison au point de départ, le taux de renseignement des sources, et le journal.
