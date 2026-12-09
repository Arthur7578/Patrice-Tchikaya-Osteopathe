# Suivi quotidien des opérations Vercel Blob

Workflow `.github/workflows/blob-usage.yml`, script `scripts/blob-usage-check.ts` (`npm run blob:check`),
logique testée dans `src/lib/monitoring/blob-usage.ts`. Décision : `docs/DECISIONS.md` (21/11/2026).

- **Secret requis** : `VERCEL_TOKEN` (Vercel → Account Settings → Tokens, portée **tout le compte** : limité au projet, la facturation répond « Plan not found » ; date d'expiration conseillée, jeton réservé à cet usage), à ajouter dans
  GitHub → Settings → Secrets and variables → Actions. Le script ne fait que des lectures et n'affiche jamais le jeton.
- **Tester** : Actions → « Suivi des opérations Vercel Blob » → Run workflow. Le résumé de l'exécution montre la ligne
  de verdict (`Blob OK : ~N ops le JJ/MM, X builds (seuil S)` ou
  `Blob : ~N ops avancées le JJ/MM, X builds, seuil dépassé (S)`, où S vaut 20), les 7 derniers jours
  et, en lancement manuel, quelques lignes brutes de l'API. Case « test_alerte » : ouvre l'issue `blob-usage` même sous
  le seuil (une seule issue ouverte à la fois ; le contrôle normal suivant la ferme).
- **Changer le seuil** : `DAILY_LIMIT` dans `src/lib/monitoring/blob-usage.ts` (20 par jour, avec ou sans déploiement), puis
  adapter `blob-usage.test.ts`.
- **En cas d'échec** : le message est en tête de l'exécution (annotation) et dans l'issue. Il nomme la variable
  manquante ou explique le code HTTP de Vercel (401 jeton refusé, 403 portée insuffisante, 404 identifiant faux…).
- **En local** : `VERCEL_TOKEN=… VERCEL_TEAM_ID=team_… VERCEL_PROJECT_ID=prj_… BLOB_DEBUG=1 npm run blob:check`.
