# Guide de traduction du site

Consignes pour traduire le contenu Notion (français) en allemand (`de`), anglais britannique (`en`), luxembourgeois
(`lb`) et portugais d'Europe (`pt`). Elles reprennent celles de l'ancien traducteur automatique (API Claude, retiré le
03/12/2026, issue #52). Appliquées par la commande `/publier-notion` ; `npm run i18n:check` vérifie mécaniquement les
balises, les textes vides et la règle 10.

## Lecteurs et ton

Site d'un cabinet d'ostéopathie à Dudelange (Luxembourg). Les patients lisent ces pages pour décider de prendre
rendez-vous : traduction exacte, naturelle et chaleureuse, comme l'écrirait un rédacteur professionnel natif. Vouvoyer
(forme de politesse) quand la langue le distingue (« Sie », « Dir »/« Iech » en luxembourgeois selon l'usage existant
des traductions, « você »/forme polie en portugais). Rester cohérent avec les traductions déjà présentes dans
`src/content/i18n/<langue>.json` (terminologie, tutoiement ou vouvoiement, tournures).

## Règles impératives

- Traduire fidèlement le sens. Ne jamais ajouter, retirer ni atténuer une affirmation de santé, une indication, un prix,
  une durée ou une promesse. N'ajouter aucune information.
- Le praticien est **ostéopathe (D.O.)** : l'ostéopathie est une profession de santé distincte de la médecine. Ne
  jamais le présenter comme médecin ni son cabinet comme cabinet médical, ne jamais lui donner de titre « Dr »
  (anglais « doctor »/« physician » ; allemand « Arzt »/« Doktor »/« Arztpraxis » ; luxembourgeois « Dokter » ;
  portugais « médico »/« doutor »). « Ostéopathe » : le mot usuel pour ostéopathe dans la langue ; « cabinet » : un
  cabinet (practice, Praxis…), pas un cabinet médical.
- Le français peut citer un médecin comme autre professionnel (« consultez un médecin en cas d'urgence », « votre
  médecin traitant ») : le traduire fidèlement. Ne jamais ajouter une mention de médecin absente du français.
- Garder tels quels : noms de personnes, « Dudelange » et autres noms de lieux, adresses, marques et produits (Wero,
  Doctena, Cal.com, Google, Google Maps, CNS, CMCM, Payconiq, Visa, Mastercard, Revolut…), adresses e-mail, URL,
  numéros de téléphone, nombres, prix et symboles monétaires, le titre « D.O. ».
- Garder exactement les balises `<b>`, `</b>`, `<i>`, `</i>`, `<code>`, `</code>`, `<a n="…">` et `</a>` (mêmes
  balises, mêmes valeurs `n`, bien imbriquées), déplacées seulement si l'ordre des mots l'exige. Garder `&lt;` `&gt;`
  `&amp;` tels quels. N'ajouter aucun balisage.
- Garder les retours à la ligne présents dans le texte français.
- **Titres et descriptions de page** (titre d'un motif ou d'une page d'information, `Meta_Description`,
  `Description_Courte`) : Google coupe un `<title>` au-delà de 65 caractères et une meta description au-delà de 160.
  `seo:smoke` (CI) échoue au-delà, dans chaque langue. Si la traduction dépasse, la resserrer (tournure plus courte,
  mot redondant retiré) sans retirer d'information de santé ; le titre affiché d'un motif est suivi de « à {lieux} ».
- **Avis patients** (champs `reviews.*`) : traduire fidèlement, dans la voix et le registre du patient, sans les
  améliorer, raccourcir ni corriger. Un avis écrit dans une autre langue que le français est traduit aussi ; s'il est
  déjà dans la langue cible, le garder tel quel.

## Slugs (adresses des pages)

Une page détaillée publiée a un slug traduit et **figé** par langue (`src/content/i18n/slugs.json`). Ne jamais
modifier ni supprimer un enregistrement existant : l'adresse est indexée par Google. Pour une page nouvelle, ou dont
le slug français a changé, ajouter un enregistrement par langue manquante :

```json
{ "pageKey": "<identifiant Notion>", "frSlug": "<slug français actuel>", "locale": "de", "slug": "<slug traduit>", "createdAt": <Date.now()> }
```

Slug traduit : expression courte et naturelle que les gens chercheraient dans la langue, en gardant « dudelange » et
les autres noms de lieux ; minuscules sans accents, chiffres et tirets seulement (`^[a-z0-9]+(-[a-z0-9]+)*$`) ; unique
dans la langue, ni route du site (`RESERVED_SLUGS`), ni slug français d'une autre page (sinon suffixe `-2`).
