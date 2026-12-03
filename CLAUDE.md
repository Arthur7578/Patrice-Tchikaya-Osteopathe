@AGENTS.md

# Site Patrice Tchikaya — Ostéopathe D.O. à Dudelange

Landing page SEO local : Next.js 16 (App Router) + TypeScript + Tailwind CSS v4, contenu Notion (lecture seule),
prise de RDV Cal.com (compte UE `cal.eu`) ou Doctena, déploiement Vercel. Site en 5 langues : français (source, sans
préfixe), `/de`, `/en`, `/lb`, `/pt`, traduites automatiquement depuis le français (`src/lib/i18n`, API Claude,
`ANTHROPIC_API_KEY` ; sans elle, français seul), effort bas, chaque texte traduit une seule fois (mémoire de traduction
dans Vercel Blob, `src/lib/i18n/memory.ts`, partagée par la production et les previews). Slugs des pages détaillées traduits une fois puis figés dans
Vercel Blob (`src/lib/i18n/slugs.ts` ; anciennes adresses redirigées) ; sans store Blob (dev, CI), slugs français.
Voir `docs/DECISIONS.md` (21/10/2026).

**Source de vérité : `docs/PLAN.md`.** Relire la section de la phase en cours avant d'écrire du code.
Toute décision non couverte par le plan va dans `docs/DECISIONS.md` (date, décision, raison).
`AGENTS.md` (importé ci-dessus) est créé par `create-next-app` en phase 0.

## Commandes

- `npm run dev` : serveur de dev (http://localhost:3000)
- `npm run lint` · `npm run typecheck` · `npm test` · `npm run build` : **tous verts avant chaque commit**
- `npm run notion:check` : diagnostic Notion (nécessite `NOTION_TOKEN` dans `.env.local`) ; signale aussi, en avertissement,
  les écarts entre Notion et `fallback.ts` (rattrapés chaque semaine par une PR, voir `fallback:sync`)
- `npm run seo:smoke` : contrôles SEO sur un serveur lancé (`npm run build && npm start`), y compris chaque langue
  annoncée en hreflang (`<h1>` réellement traduit, sauf `TRANSLATION_MODE=identity`) ; signale aussi les textes
  d'attente « [À COMPLÉTER …] » visibles (avertissement). Avec `SMOKE_CHECK_BOOKING=1` (production seulement),
  vérifie que le lien de RDV répond chez le prestataire (404 ou 410 : échec ; autre réponse hors 2xx : avertissement)
- `npm run fallback:sync` : réécrit `fallback.ts` (fichier **généré**, ne pas le modifier à la main) d'après Notion si aucune
  ligne n'a été modifiée depuis 3 jours (`FALLBACK_SYNC_BUFFER_DAYS`) ; nécessite `NOTION_TOKEN` dans l'environnement.
  `.github/workflows/fallback-sync.yml` le lance chaque lundi et ouvre une PR à relire (règle 2) s'il y a un écart, jamais deux ouvertes à la fois
- `npm run test:coverage` : couverture v8 (rapport HTML dans `coverage/`, seuils dans `vitest.config.mts`)
- `npm run test:e2e` : Playwright + axe sur le build (`TRANSLATION_MODE=identity npm run build` d'abord, pour publier
  les 5 langues sans appel API ; en cloud, `PLAYWRIGHT_CHROMIUM_PATH=/opt/pw-browsers/chromium-1194/chrome-linux*/chrome`).
  Parcourt chaque URL du sitemap ; `e2e/i18n.spec.ts` est ignoré si seules les pages françaises sont publiées.
- `npm run test:mutants` : casse volontairement ~50 règles critiques, au moins un test doit échouer à chaque fois
  (`scripts/mutation-check.ts` ; ajouter une entrée quand on ajoute une règle ; fichiers commités requis ; ~3 min)
- `npm run test:mutation [-- <groupe>]` : Stryker (runner `command` + `vitest related`), groupes dans
  `stryker/groups.json` ; long (voir `docs/DECISIONS.md`), lancé chaque nuit par `.github/workflows/mutation.yml`.
  Ne pas ajouter Stryker à `package.json` (version épinglée dans `scripts/stryker.ts`). Pour revérifier des survivants,
  plages `fichier:début-fin` couvrant tout le mutant : une plage d'une ligne ignore les mutants sur plusieurs lignes.
- Tests de pages/sections : `src/test/render.tsx` (rendu statique + `expectSiteRules`) ; toute nouvelle page a son test.
  `src/test/architecture.test.ts` : règles 1 et 2, aucun gestionnaire `on…={}` dans un Server Component.
- CI : `.github/workflows/ci.yml` (lint, typecheck, couverture, build, `seo:smoke`, e2e Chromium + WebKit, `test:mutants`) ;
  `smoke-production.yml` lance `seo:smoke` chaque matin sur la production (secret `NOTION_TOKEN` recommandé) ; en cas
  d'échec, issue assignée au propriétaire du dépôt (étiquette `production-smoke`), fermée au premier contrôle vert.
  Lien de RDV ou coordonnées de `fallback.ts` différents de Notion : issue à part (étiquette `fallback-drift`), sans échec.
  `blob-usage.yml` (`npm run blob:check`, secret `VERCEL_TOKEN`) : opérations Blob avancées du dernier jour, issue
  `blob-usage` au-delà de 30 (80 si déploiement ce jour-là).

## Environnement cloud

- Bloqués par la politique réseau : `api.notion.com`, `cal.eu`, `app.cal.eu`, `app.cal.com`, `ui.shadcn.com`.
  Sans `NOTION_TOKEN`, le build utilise `src/lib/content/fallback.ts` : c'est normal. Tester Notion et Cal.com
  sur la preview Vercel. `www.doctena.lu` est aussi bloqué. `api.anthropic.com` répond, mais aucune clé n'est fournie :
  `TRANSLATION_MODE=identity` (textes français sous chaque langue) pour tester les routes en local.
- `*.vercel.app` et `osteopathe-tchikaya.lu` sont aussi bloqués (proxy, 403). Le connecteur Vercel
  (`web_fetch_vercel_url`) lit la production, mais pas les previews protégées par l'authentification Vercel.
- Pas de CLI shadcn : écrire les composants à la main (PLAN §6.14 et §7.6).
- Chromium : `/opt/pw-browsers` ; Lighthouse via la variable `CHROME_PATH` (PLAN §15.2).

## Règles non négociables (détail : PLAN §2.3)

1. Server Components par défaut ; `"use client"` seulement pour `BookingLink`, `BookingInline`,
   `MobileActionBar`, `MobileMenu`, `Reveal`, `CookieConsent` (écart GTM du 27/09, `docs/DECISIONS.md`) et
   `LanguageSwitcher` (21/10). Un composant client reçoit des chaînes déjà traduites (jamais `getCopy`, ni fonctions).
   Liste vérifiée par `src/test/architecture.test.ts`.
2. Aucun contenu éditorial en dur hors `fallback.ts` et `src/content/ui-copy*.ts` ; tout passe par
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
    titre au praticien (`src/lib/i18n/rules.ts`, vérifié avant mise en cache).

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
