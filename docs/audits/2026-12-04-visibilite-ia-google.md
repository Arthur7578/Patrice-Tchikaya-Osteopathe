# Audit de visibilité dans l'IA de Google : 04/12/2026

Résumé du rapport PDF « Audit de visibilité dans l'IA de Google · Patrice Tchikaya », transmis par Arthur le
12/12/2026. Sert de **point de départ** pour mesurer l'effet du plan d'action (issue #80). Le prochain audit doit
reprendre **les mêmes 10 questions** pour que la comparaison ait un sens.

## Méthode (d'après le rapport)

- 10 questions de futurs patients, qui ne contiennent pas le nom de Patrice, posées 20 fois chacune à l'IA de Google,
  recherche Google activée : 200 réponses.
- IA interrogée sans historique ni position géographique.
- « Cite » : le nom apparaît dans la réponse. « Source » : un lien de la réponse mène à un site de Patrice.
- L'audit ne porte que sur Dudelange : le cabinet de Luxembourg-Gare n'a pas été mesuré.
- Contexte : site en production depuis le 03/10/2026 environ (premier contrôle de production), soit environ 2 mois
  avant l'audit.

## Résultats globaux

- Nom cité : **88 %** des réponses (176 sur 200). Un site de Patrice en source : **78 %**.
- Position moyenne : **4,6**, soit **6e** du classement. Cités plus tôt en moyenne : Cabinet Osteolux (2,3 ; 70 %),
  Julien Rampazzo (2,6 ; 51 %), Nastassja Boban (3,3 ; 52 %), Sabrina Prestini (4,5 ; 42 %), David Miranda (4,5 ; 62 %).
  Cités après : Pôle Équilibre & Santé (5,0 ; 36 %), Pauline Corot (5,4 ; 47 %), Cabinet Novena (5,5 ; 30 %),
  Carla Zimmermann (5,7 ; 44 %), Valentin Mulier (6,3 ; 57 %).
- Recherche Google lancée par l'IA avant de répondre : 100 % des cas.

## Question par question (sur 20 réponses)

| # | Question (résumé) | Cite | Source | Le plus cité |
|---|---|---|---|---|
| 1 | Bon ostéopathe à Dudelange, RDV rapide | 14 | 8 | Cabinet Osteolux |
| 2 | Mal au dos depuis plusieurs semaines | 20 | 18 | Patrice Tchikaya |
| 3 | Enfant de 10 ans, mal au dos (cartable) | 11 | 9 | Pauline Corot |
| 4 | Footballeur, entorse de la cheville | 20 | 19 | Patrice Tchikaya |
| 5 | Remboursement CNS / CMCM | 20 | 17 | Patrice Tchikaya |
| 6 | Habite Volmerange-les-Mines, travaille au Luxembourg | 15 | 15 | Cabinet Osteolux |
| 7 | Kiné et ostéopathe au même endroit | 20 | 20 | Patrice Tchikaya |
| 8 | (EN) English-speaking osteopath | 20 | 20 | Patrice Tchikaya |
| 9 | (PT) dores nas costas | 16 | 14 | David Miranda |
| 10 | (DE) Nackenschmerzen | 20 | 17 | David Miranda |

## Sites cités comme sources

| Site | Présence | Position moyenne |
|---|---|---|
| doctena.lu | 100 % | 2,2 |
| dudelange-kine.lu (cabinet de Dudelange) | 66 % | 4,3 |
| editus.lu | 64 % | 3,1 |
| pes-luxembourg.lu | 45 % | 3,6 |
| sante-kine-dudelange.lu | 27 % | 5,1 |
| resaclick.net | 22 % | 5,5 |
| eso-suposteo.fr | 18 % | 3,8 |
| **osteopathe-tchikaya.lu** (ce site) | **18 %** | 2,3 |
| deltakinedudelange.com | 17 % | 3,6 |
| kinesitherapie-hardy.lu | 12 % | 2,9 |

Le rapport ne dit pas quelles pages de doctena.lu sont citées.

## Recherches Google lancées par l'IA

« osteopathe Dudelange doctena » 28 % · « osteopathe Dudelange » 22 % · « osteopathe Dudelange Luxembourg » 20 % ·
« osteopathe Dudelange Luxembourg doctena » 12 % · « cabinet osteopathie Dudelange doctena » 12 % ·
« cabinet kine osteopathe Dudelange » 8 % · « cabinet osteopathie Dudelange » 7 % · « osteopathe sport Dudelange » 6 % ·
« osteopath Dudelange Luxembourg English Doctena » 4 % · « remboursement osteopathie CNS Luxembourg » 4 %.

## Ce que l'IA dit de Patrice

- Horaires : **4 versions différentes**, toutes partielles (« certains matins dès 06:00 », « Sam matin »,
  « en semaine dès 06:00 », « samedi matin »). Notion n'indique pas d'ouverture avant 07:00 : « 06:00 » vient
  d'une autre source.
- Services les plus cités : ostéopathie (76), thérapie manuelle (48), kinésithérapie (41), manuelle Therapie (20),
  terapia manual (12), sports injuries (9).
- Prix : **jamais mentionné**.

## Suites

Plan d'action et décisions : issue #80 et `docs/DECISIONS.md` (entrées du 13/12/2026).
