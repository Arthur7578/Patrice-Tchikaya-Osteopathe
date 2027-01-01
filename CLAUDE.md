@AGENTS.md

# Site Patrice Tchikaya — Ostéopathe D.O. à Dudelange

Landing page SEO local : Next.js 16 (App Router) + TypeScript + Tailwind CSS v4, contenu Notion (lecture seule),
prise de RDV Cal.com (compte UE `cal.eu`) ou Doctena, déploiement Vercel. Site 100 % statique construit depuis le dépôt :
instantané Notion commité (`src/content/notion/snapshot.ts`, fichier **généré**), pas d'appel à Notion ni d'API de
traduction au build. Site en 5 langues : français (source, sans préfixe), `/de`, `/en`, `/lb`, `/pt`. Traductions
commitées, indexées par le texte français (`src/content/i18n/<langue>.json` ; texte non traduit : affiché en français) ;
slugs des pages détaillées figés dans `src/content/i18n/slugs.json` (anciennes adresses redirigées).
Publier une modification Notion : commande `/publier-notion` dans une session Claude Code (`.claude/skills/publier-notion`,
guide `docs/traduction.md`). Voir `docs/DECISIONS.md` (02/12 et 03/12/2026, issue #52).

**Source de vérité : `docs/PLAN.md`.** Relire la section de la phase en cours avant d'écrire du code.
Toute décision non couverte par le plan va dans `docs/DECISIONS.md` (date, décision, raison).
`AGENTS.md` (importé ci-dessus) est créé par `create-next-app` en phase 0.

## Commandes

- `npm run dev` : serveur de dev (http://localhost:3000)
- `npm run lint` · `npm run typecheck` · `npm test` · `npm run build` : **tous verts avant chaque commit**
- `npm run notion:check` : diagnostic Notion (nécessite `NOTION_TOKEN` dans `.env.local`) ; signale aussi, en avertissement,
  les écarts entre Notion et l'instantané publié (modifications pas encore publiées par `/publier-notion`)
- `npm run content:pull` : réécrit `src/content/notion/snapshot.ts` d'après Notion (nécessite `NOTION_TOKEN` ; en cloud,
  injecté par le proxy : `NODE_USE_ENV_PROXY=1 NOTION_TOKEN=proxy`, sinon Node contourne le proxy et Notion répond 401). `npm run i18n:todo` : textes et slugs à traduire (`i18n-todo.json`).
  `npm run i18n:check [-- --strict] [-- --prune]` : traductions (balises, texte vide, règle 10) et slugs ; `--strict`
  échoue s'il manque une traduction, `--prune` retire les traductions inutilisées. Lancé en CI (sans `--strict`)
- `npm run maps:build` : plans de quartier des cabinets (`public/maps/`, `src/content/street-maps.json`, à commiter) depuis
  les tuiles OpenStreetMap (hôte autorisé dans l'environnement `Patrice-Tchikaya-Osteopathe`, bloqué ailleurs).
  `npm run maps:check [-- --strict]` : plans manquants ou faits pour une ancienne position ; lancé en CI (avertissement)
  et par `/publier-notion` (qui régénère les plans si besoin)
- `npm run seo:smoke` : contrôles SEO sur un serveur lancé (`npm run build && npm start`), y compris chaque langue
  annoncée en hreflang (`<h1>` réellement traduit) et, sur chaque URL du sitemap, `<title>` 30–65 car., description
  70–160, uniques par langue, Open Graph complet (og:url = canonical, og:locale, image versionnée `?v=`) ; signale aussi les textes
  d'attente « [À COMPLÉTER …] » visibles (avertissement). Avec `SMOKE_CHECK_BOOKING=1` (production seulement),
  vérifie que le lien de RDV répond chez le prestataire (404 ou 410 : échec ; autre réponse hors 2xx : avertissement)
- `npm run test:coverage` : couverture v8 (rapport HTML dans `coverage/`, seuils dans `vitest.config.mts`)
- `npm run test:e2e` : Playwright + axe sur le build (`npm run build` d'abord ; en cloud,
  `PLAYWRIGHT_CHROMIUM_PATH=/opt/pw-browsers/chromium`). Parcourt chaque URL du sitemap, dans les 5 langues.
- `npm run test:mutants` : casse volontairement ~160 règles critiques, au moins un test doit échouer à chaque fois
  (`scripts/mutation-check.ts` ; ajouter une entrée quand on ajoute une règle ; 4 en parallèle, chacun dans une copie du
  dossier de travail et un processus qui garde vitest ouvert, `MUTANT_JOBS` pour changer ; ~1 min)
- `npm run test:mutation [-- <groupe>]` : Stryker (runner `command` + `vitest related`), groupes dans
  `stryker/groups.json` ; long (voir `docs/DECISIONS.md`), lancé chaque nuit par `.github/workflows/mutation.yml`.
  Ne pas ajouter Stryker à `package.json` (version épinglée dans `scripts/stryker.ts`). Pour revérifier des survivants,
  plages `fichier:début-fin` couvrant tout le mutant : une plage d'une ligne ignore les mutants sur plusieurs lignes.
- `tools/mesure-rdv/` : script Google Apps Script (compte de Patrice) qui relève les RDV Doctena et de l'agenda en
  totaux mensuels sans nom (mesure growth, `docs/mesure-growth.md`) ; testé par `npm test`, à recoller à la main dans Apps Script.
- Tests de pages/sections : `src/test/render.tsx` (rendu statique + `expectSiteRules`) ; toute nouvelle page a son test.
  `src/test/architecture.test.ts` : règles 1 et 2, aucun gestionnaire `on…={}` dans un Server Component.
- CI : `.github/workflows/ci.yml` (lint, typecheck, couverture, build, `seo:smoke`, e2e desktop ; jobs à part : `e2e-mobile`
  (Chromium Pixel 7), `e2e-iphone` (WebKit), `mutants`) ; `mutation.yml` : Stryker et `mutants-verify` chaque nuit (échec d'un job, pas des survivants : issue `mutation-nightly`
  assignée au propriétaire, fermée au premier passage vert) ;
  `smoke-production.yml` lance `seo:smoke` chaque matin sur la production (secret `NOTION_TOKEN` recommandé) ; en cas
  d'échec, issue assignée au propriétaire du dépôt (étiquette `production-smoke`), fermée au premier contrôle vert.
  Notion modifié mais pas encore publié : issue à part (étiquette `notion-non-publie`), mise à jour chaque jour, sans
  échec, fermée une fois la publication fusionnée. C'est le filet de sécurité si Patrice oublie de prévenir.
  Plans de quartier à régénérer (`maps:check`) : issue à part (étiquette `plans-quartier`), même principe.
  `blob-usage.yml` (`npm run blob:check`, secret `VERCEL_TOKEN`) : opérations Blob avancées du dernier jour, issue
  `blob-usage` au-delà de 20 par jour. Depuis le 03/12/2026, Blob ne sert plus qu'aux photos.

## Environnement cloud

- Environnement `Patrice-Tchikaya-Osteopathe` : `api.notion.com` autorisé, jeton Notion en secret réseau (injecté par
  le proxy, jamais dans une variable) : c'est lui que `/publier-notion` utilise. Ailleurs, `api.notion.com` est bloqué.
- Bloqués par la politique réseau : `cal.eu`, `app.cal.eu`, `app.cal.com`, `ui.shadcn.com`, `www.doctena.lu`.
  Tester Cal.com sur la preview Vercel. Le build ne lit que le dépôt : aucun accès réseau à Notion n'est nécessaire.
- `*.vercel.app` et `osteopathe-tchikaya.lu` sont aussi bloqués (proxy, 403). Le connecteur Vercel
  (`web_fetch_vercel_url`) lit la production, mais pas les previews protégées par l'authentification Vercel.
- Pas de CLI shadcn : écrire les composants à la main (PLAN §6.14 et §7.6).
- Chromium : `/opt/pw-browsers` ; Lighthouse via la variable `CHROME_PATH` (PLAN §15.2).

## Règles non négociables (détail : PLAN §2.3)

1. Server Components par défaut ; `"use client"` seulement pour `BookingLink`, `BookingInline`,
   `MobileActionBar`, `MobileMenu`, `Reveal`, `CookieConsent` (écart GTM du 27/09, `docs/DECISIONS.md`),
   `LanguageSwitcher` (21/10), `LocationChooser` (06/12, choix du cabinet), `DirectionsLink` (06/12, app GPS du téléphone)
   et `PhoneClickTracker` (19/12, compte les clics sur les liens `tel:`, voir `docs/mesure-growth.md`) et `Audience`
   (01/01, mesure Vercel sauf sur les appareils de l'équipe : ouvrir `/api/hors-mesure`). Un composant client reçoit des chaînes déjà traduites (jamais `getCopy`, ni fonctions).
   Liste vérifiée par `src/test/architecture.test.ts`.
2. Aucun contenu éditorial en dur hors de l'instantané Notion (`src/content/notion/snapshot.ts`, généré par
   `content:pull`, ne jamais le modifier à la main) et de `src/content/ui-copy*.ts` ; tout passe par
   `getSiteContent(locale)` et `getCopy(locale)`. Modifier `ui-copy.ts` = mettre à jour `ui-copy.de/en/lb/pt.ts` dans le
   même commit (le typage et `ui-copy.test.ts` le vérifient). Liens internes via `localePath(locale, …)` ; vers une page
   détaillée, toujours `m.slug` du contenu de la langue (slug traduit), hreflang via `pagePaths(m)`.
   Vérifié sur le JSX par `src/test/architecture.test.ts` (exceptions listées : outil d'upload, icône).
3. Images Notion : colonne `URL` uniquement, jamais les fichiers Notion ; toujours l'`alt` Notion ; placeholder
   si pas d'URL (composant `SiteImage`).
4. Aucune animation sur le hero / l'élément LCP ; respecter `prefers-reduced-motion`.
5. Aucun script tiers au chargement (pas de GA/GTM/Pixel/iframe Maps) ; Cal.com chargé à l'intention.
6. Tout CTA de RDV est un vrai `<a href="https://cal.eu/…">` (fonctionne sans JS).
7. JSON-LD : jamais `Physician`, jamais `AggregateRating`/`Review`.
8. Un seul `<h1>` par page.
9. `alternates` défini dans chaque page avec `localeAlternates(locale, chemin)` (canonical + hreflang), jamais dans le
   layout racine (`src/app/[locale]/layout.tsx`).
10. Ne jamais écrire « médecin » ni « Dr » (ni « doctor », « Arzt », « Dokter »…) dans les textes du code : l'ostéopathie
    est une profession de santé distincte. Le contenu Notion peut citer un médecin comme autre professionnel
    (« consultez un médecin en cas d'urgence ») : la traduction le garde, mais n'en ajoute jamais et n'accole jamais de
    titre au praticien (`src/lib/i18n/rules.ts`, vérifié par `i18n:check` en CI).

## Pièges Next.js 16 (vérifiés sur 16.3.6)

- `<Image preload>` : `priority` est déprécié. `images.qualities` est obligatoire. `images.domains` → `remotePatterns`.
- `params` / `searchParams` sont des Promises (`await params`) ; types globaux `PageProps<"/[slug]">`,
  `LayoutProps<"/">`, générés dans `.next/types` : sur un clone neuf, lancer `npx next typegen` avant `tsc`
  (c'est ce que fait `npm run typecheck`).
- `revalidateTag(tag, profile)` exige 2 arguments ; ici on utilise `revalidatePath("/", "layout")`.
- `middleware.ts` est devenu `proxy.ts` : `src/proxy.ts` fait le routage par langue (logique testée dans
  `src/lib/i18n/routing.ts`). `next lint` n'existe plus : `npm run lint` lance ESLint.
- Layout racine sous `[locale]` : une page ne doit pas exporter autre chose que les noms prévus par Next ; la langue
  vient de `params` (`routeLocale`) ou, dans `not-found.tsx`, de `next/root-params`. Pas de `dynamicParams = false`
  dans le layout (il s'appliquerait aux pages motifs). Une 404 est rendue à l'hydratation (DECISIONS 21/10).
- Notion SDK v5 : `notion.dataSources.query` (il n'y a plus de `databases.query`).
- Cal.com UE : `calOrigin="https://app.cal.eu"` ; namespaces distincts popup / inline (PLAN §9).

## Conventions

- Interface et documentation en français ; identifiants de code en anglais.
- Tailwind v4 : jetons dans `src/app/globals.css` (`@theme`), pas de `tailwind.config.js`.
- Imports via l'alias `@/`.
- Commits conventionnels (`feat:`, `fix:`, `chore:`, `docs:`), au moins un par phase.
