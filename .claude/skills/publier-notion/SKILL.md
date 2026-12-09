---
name: publier-notion
description: Publier les modifications de Notion sur le site de Patrice : récupère Notion, traduit seulement les textes modifiés dans les 4 langues, vérifie et ouvre la PR. À lancer quand Patrice signale une modification dans Notion, ou quand l'issue « Modifications Notion non publiées » est ouverte.
---

# Publier les modifications de Notion

Le site est construit uniquement à partir du dépôt : l'instantané Notion (`src/content/notion/snapshot.ts`) et les
traductions (`src/content/i18n/*.json`). Aucune API de traduction : c'est toi qui traduis (issue #52). Suis les étapes
dans l'ordre, sans en sauter.

## 1. Préparer

- Partir d'une branche à jour de `main` (créer une branche `notion/<date du jour AAAA-MM-JJ>` si la session n'impose pas
  la sienne).
- `npm ci` si `node_modules` est absent.
- Accès à Notion : `npm run content:pull` lit `NOTION_TOKEN`. Dans l'environnement cloud `Patrice-Tchikaya-Osteopathe`,
  le jeton est injecté par le proxy pour `api.notion.com`. Node n'utilise pas le proxy par défaut : sans
  `NODE_USE_ENV_PROXY=1`, la requête part directement chez Notion avec le jeton factice (401 « API token is invalid »).
  Si `NOTION_TOKEN` est vide, exporter d'abord pour toute la session : `export NODE_USE_ENV_PROXY=1 NOTION_TOKEN=proxy`
  (vérifié le 06/12/2026 avec `notion:check`). Si la requête est refusée (403 du proxy, hôte bloqué, 401), **arrête-toi**
  et dis à Arthur ce qui manque (hôte `api.notion.com` autorisé et secret réseau Notion sur l'environnement) ; ne
  recopie jamais Notion à la main.

## 2. Récupérer Notion

```bash
npm run content:pull
```

« Instantané déjà à jour » : rien à publier, dis-le et arrête-toi. Sinon, lis la liste des écarts affichée et relis-la
avec `git diff src/content/notion/snapshot.ts` : un texte d'attente (« [À COMPLÉTER »), un champ vidé ou une page
dépubliée par erreur se signale à Arthur dans le résumé final (ne corrige pas : c'est Patrice qui corrige dans Notion).

## 2 bis. Plans de quartier

```bash
npm run maps:check
```

Si un plan manque ou date d'une ancienne position (adresse ou GPS d'un cabinet changés dans Notion), régénère-les :
`npm run maps:build` (tile.openstreetmap.org est autorisé dans cet environnement ; une erreur HTTP : arrête-toi et
signale-la, ne contourne pas). Regarde chaque image modifiée (`public/maps/<cabinet>.webp`) : plan de rues lisible,
centré sur l'adresse du cabinet. Un plan d'un cabinet qui n'est plus publié : supprime son fichier et relance
`maps:build`. Signale tout plan régénéré dans le corps de la PR.

## 3. Lister ce qu'il faut traduire

```bash
npm run i18n:todo
```

Lis `i18n-todo.json` :
- `texts` : chaque texte français sans traduction (`fr`), son champ (`field`), les langues manquantes (`missing`) et,
  si le champ existait déjà, l'ancien texte (`previous.fr`) et ses traductions (`previous.translations`) : pars de
  l'ancienne traduction et ne change que ce que le français a changé (cohérence et ton conservés).
- `slugs` : les pages publiées sans slug traduit dans une langue.

## 4. Traduire

Lis d'abord `docs/traduction.md` (règles impératives : règle 10, balises, noms propres, avis patients, slugs).

- Ajoute chaque traduction dans `src/content/i18n/<langue>.json` sous la clé **exacte** du texte français (copie-la
  depuis `i18n-todo.json`, balises comprises). Ne modifie aucune autre entrée.
- Ajoute les enregistrements de slugs manquants dans `src/content/i18n/slugs.json` (format dans `docs/traduction.md`) ;
  ne modifie ni ne supprime jamais un enregistrement existant.
- Pour de gros volumes, un script Node ponctuel qui fusionne un objet JSON dans les fichiers est plus sûr qu'une édition
  à la main ; ne le commite pas.

## 5. Vérifier

```bash
npm run i18n:check -- --strict --prune
npm run i18n:todo
npm run maps:check -- --strict
npm run lint && npm run typecheck && npm test && npm run build
```

- `i18n:check --strict` doit être vert (aucune traduction ni aucun slug manquant ou invalide) ; `--prune` retire les
  traductions devenues inutiles et trie les clés.
- `i18n:todo` doit annoncer 0 texte et 0 page ; `maps:check --strict` doit être vert.
- Puis `npm start` et `npm run seo:smoke` : longueurs des titres (≤ 65 car.) et descriptions (≤ 160) dans les 5
  langues. Une traduction trop longue : la resserrer (`docs/traduction.md`, règles impératives).
- Corrige toute erreur avant de continuer. Ne désactive jamais un test.

## 6. Commiter et ouvrir la PR

- Un commit `content: publication Notion du <date>` avec l'instantané, les traductions, les slugs et les plans
  régénérés s'il y en a (`public/maps/`, `src/content/street-maps.json`) (pas
  `i18n-todo.json`, ignoré par git).
- Pousse la branche et ouvre la PR vers `main` (REST : `gh api repos/Arthur7578/Patrice-Tchikaya-Osteopathe/pulls`).
  Corps : la liste des écarts Notion (résumée), le nombre de textes traduits par langue, les slugs ajoutés, et tout
  point à signaler à Arthur (texte d'attente, champ vidé, page dépubliée). Mentionne « Contribue à fermer l'issue
  « Modifications Notion non publiées » » si elle est ouverte (elle se ferme seule au contrôle du lendemain).
- Donne le lien de la PR à Arthur. Il la fusionne ; Vercel publie le site.
