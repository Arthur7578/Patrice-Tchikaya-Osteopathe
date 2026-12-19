# Pages d'information : brouillons à valider

Trois pages rédigées par l'agent le 30/09/2026. Elles vivent dans la base Notion **Motifs_Consultation**, comme les motifs,
avec la colonne `Type` = **Page d'information** (un motif de consultation = `Type` vide ou `Motif`). Elles ne sont publiées
que si `Page_Validée` est **cochée** : Patrice relit dans Notion (le corps de chaque ligne est le texte de la page), corrige,
puis coche. La page apparaît à la revalidation suivante (≤ 1 h, ou tout de suite via `/api/revalidate`), liée depuis
l'accueil (« Bon à savoir »), le pied de page, le sitemap et `llms.txt`. Seuil : 300 mots minimum.

Les fichiers `.md` de ce dossier sont la copie des brouillons au 30/09/2026 ; **Notion fait foi** ensuite.

| Fichier | Adresse | Titre (h1) |
|---|---|---|
| `osteopathe-kinesitherapeute-difference.md` | `/osteopathe-kinesitherapeute-difference` | Ostéopathe ou kiné : quelle différence ? |
| `osteopathe-sans-ordonnance-dudelange.md` | `/osteopathe-sans-ordonnance-dudelange` | Ostéopathe sans ordonnance à Dudelange |
| `osteopathe-pres-de-dudelange.md` | `/osteopathe-pres-de-dudelange` | Ostéopathe près de Dudelange |

Colonnes Notion : titre de la ligne (= h1 et début du `<title>`), `slug URL`, `Description_Courte` (= meta description, 70–160 caractères),
`Icone_Lucide` (liste de `src/lib/icons.ts`), `Type`, `Page_Validée`. Une ligne ajoutée et validée devient une page, sans code.

## Points à faire valider par Patrice

**Toutes les pages**
- Les descriptions de séance (questions, examen, traitement manuel, conseils ; 45 minutes) correspondent-elles à sa pratique ?
- Les signaux d'alerte (avis médical d'abord) : les juge-t-il justes et suffisants ?
- Ton et vocabulaire. Aucune promesse de guérison ; le mot « médecin » et « Dr » sont volontairement absents.

**Ostéopathe ou kiné**
- Le résumé du rôle du kinésithérapeute (rééducation, exercices, suivi sur plusieurs séances) : à corriger s'il le formule autrement.
- « Si une rééducation plus longue est nécessaire, Patrice vous en parle à la fin de la séance » : est-ce bien ce qu'il fait ?

**Sans ordonnance**
- Cohérent avec la FAQ existante (« praticien de première intention »). À confirmer : liste de ce qu'il demande d'apporter.
- Quand il refuse/oriente avant toute manipulation : la formulation reflète-t-elle sa pratique ?
- Reçoit-il les enfants / bébés ? (Question volontairement non traitée.)

**Près de Dudelange**
- Communes citées : Bettembourg, Kayl, Rumelange, Esch-sur-Alzette, Volmerange-les-Mines, Zoufftgen. À ajuster selon sa patientèle réelle.
- **Aucun temps de trajet ni distance** n'est écrit : non vérifiés. Il peut en ajouter (par ex. depuis Bettembourg, Esch, la frontière).
- Langues parlées au cabinet : non mentionnées (clé `Langues_Parlees` vide dans Notion). À ajouter si utile aux frontaliers.
- Les infos train / bus / stationnement renvoient vers « Infos pratiques » (`/#acces`) au lieu d'être recopiées.

## Près de Dudelange : version élargie (validée par Patrice, collée dans Notion le 12/12/2026)

Demande d'Arthur : être visible sur une douzaine de communes autour de Dudelange. Une seule page enrichie, pas une
page par commune (pages satellites, PLAN §10.1). Le fichier `osteopathe-pres-de-dudelange.md` contient la nouvelle
version, identique au corps de la page Notion depuis le 12/12/2026 (`Description_Courte` mise à jour aussi).

- **Vérifié** (recherche web du 09/12) : communes qui touchent Dudelange = Bettembourg (nord), Kayl (ouest), Frisange
  (est), Volmerange-les-Mines et Zoufftgen (France). La ligne CFL Bettembourg – Dudelange – Volmerange-les-Mines dessert
  Dudelange-Ville. Le cabinet est à 280 m de cette gare (déjà dans Notion).
- **Confirmé par Patrice (10/12)** : les communes plus éloignées (Rumelange, Esch-sur-Alzette, Schifflange, Mondercange,
  Roeser ; Ottange, Kanfen, Hettange-Grande, Thionville).
- **Validés avec la liste** : la phrase sur le cabinet de Luxembourg-Gare (« plus pratique depuis Luxembourg-Ville ») et la
  nouvelle question « Je viens de Bettembourg ou de Kayl : quel cabinet choisir ? ».
- 13/12 (Arthur) : « Tout patient est le bienvenu. De passage, résident de proximité, ou résident lointain. » remplacée
  par « Le cabinet reçoit tous les patients, d'où qu'ils viennent. » (plus court, même sens).
- Aucun temps de trajet ni distance depuis les communes : toujours non vérifiés.

## Enfant et nourrisson : brouillons du 13/12/2026 (issue #80), validés par Patrice le 19/12/2026

Deux lignes créées dans Notion (`Motifs_Consultation`, `Type` = Page d'information, `Page_Validée` **décochée**) :
`osteopathe-enfant-dudelange.md` (`/osteopathe-enfant-dudelange`, icône `PersonStanding`) et
`osteopathe-nourrisson-dudelange.md` (`/osteopathe-nourrisson-dudelange`, icône `Baby`). Validés par Patrice (accord transmis par Arthur le
19/12/2026) : `Page_Validée` cochée, publiés avec leurs traductions (de, en, lb, pt) le même jour. Points ci-dessous
restés tels que rédigés.

Points à faire valider par Patrice :
- **Les deux pages** : déroulement de séance décrit (questions, examen, gestes doux, conseils). Durée et tarif volontairement
  absents : sont-ils les mêmes que pour un adulte (45 min, même tarif) ? « Des créneaux sont souvent disponibles le jour même » :
  d'accord pour l'écrire ?
- **Enfant** : motifs listés (cartable, écrans, sport, croissance, suites d'entorse après avis médical). Présence d'un parent
  pendant toute la séance pour un mineur : est-ce sa règle ? Signaux d'alerte : justes et suffisants ?
- **Nourrisson** : motifs listés (tête toujours du même côté, tête qui s'aplatit, inconfort, naissance difficile). Coliques,
  reflux et sommeil volontairement non cités comme motifs (preuves faibles, risque de promesse). Formation spécifique à
  l'ostéopathie du nourrisson : à mentionner s'il en a une. Signaux d'alerte et renvoi vers le pédiatre et le 112 : justes ?
- Type : « Page d'information » (listée dans « Bon à savoir », pas de carte sur l'accueil). Passer en « Motif » si Patrice
  veut une carte sur l'accueil.

## Hors périmètre (décision d'Arthur, 30/09/2026)
Aucune page sur le remboursement ou la prise en charge : sujet jugé trop incertain. Les pages n'en parlent pas.
