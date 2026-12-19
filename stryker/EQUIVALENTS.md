# Mutants Stryker survivants jugés équivalents

Un mutant « équivalent » change le code sans changer aucun comportement observable : aucun test ne peut le
tuer. S'y ajoutent, pour les pages (groupe `app`), des mutants qui ne changent que l'apparence (styles des images
générées, colonnes d'une grille) ou une configuration que seuls le build et l'e2e voient (`next/font`). Cette liste évite de refaire l'analyse à chaque rapport (`mutation.yml`, résumé du job). Elle est repérée
par le code d'origine plutôt que par numéro de ligne, qui change au fil des modifications.

Un survivant absent de cette liste est un trou de test à examiner. Dernière revue complète : 15/12/2026 (issue #79), après un
passage complet sans cache puis une relance de chaque survivant sur toute son étendue (plages `fichier:début-fin` :
une plage d'une seule ligne ignore les mutants écrits sur plusieurs lignes). Chaque ligne ci-dessous correspond à un
mutant qui a survécu aux deux passages.

## src/lib/content (groupe `content`)

| Fichier | Code d'origine → mutant | Pourquoi rien ne change |
| --- | --- | --- |
| `blocks.ts` | `/^(#{2,3}) (.+)$/` et `/^(?:-\|(\d+)\.) (.+)$/` sans `$` | Chaque ligne vient de `split("\n")` : `(.+)` va déjà jusqu'au bout. |
| `format.ts` | `r.days.length === 1 ? …` → `false` | Pour un seul jour, la branche suivante (`join(", ")`) donne le même nom de jour. |
| `parse.ts` | `(value ?? "").trim()` dans `cleanOptional`, `""` remplacé | `value` n'est jamais `null` ici : `isPlaceholder(null)` vaut `true`. |
| `parse.ts` | `parsePostalLine` : `\s+` → `\s`, `.trim()` du pays retiré | La ville est rognée ensuite ; le pays n'a plus d'espaces (texte rogné au départ, `\s*` avant). |
| `parse.ts` | `toE164` : `.replace(/\(0\)/g, …)` avec un autre texte, `.replace(/^00/, "")` | Tout ce qui n'est pas chiffre est retiré ensuite, et le « + » est ajouté s'il manque. |
| `parse.ts` | `new URL(value.trim())` → `new URL(value)` | L'analyseur d'URL retire lui-même les espaces autour. |
| `parse.ts` | `parseRating` : `n >= 0` → `true` | `n` vient de `\d+` : jamais négatif. |
| `parse.ts` | `split(/[\n;]+/)`, `split(/[;\n]+/)`, `split(/\s+/)` sans `+` ; `.trim()` retirés avant `split`/`filter(Boolean)` | Les morceaux vides sont filtrés juste après. |
| `parse.ts` | `normalizeSlug` : `/^-+\|-+$/g` → `/^-\|-+$/g` ou `/^-+\|-$/g`, `.trim()` retiré | Espaces et ponctuation deviennent un seul « - », retiré aux extrémités. |
| `parse.ts` | `normalize` : apostrophes typographiques supprimées au lieu d'être converties | L'apostrophe est facultative dans les connecteurs (« jusqu'?au »). |
| `parse.ts` | `RANGE_CONNECTOR` sans `^` ou sans `$` | Ne diffère que pour un texte entre deux jours qui commence ou finit par un connecteur sans en être un (« lundi au soir et jeudi ») : comportement non spécifié, aucun cas réel. |
| `parse.ts` | `isClosedDayLine` : `text.replace(CLOSED, "")` avec un autre texte | Le mot « fermé » ne contient aucun jour : le retirer ne change pas `parseDays`. |
| `parse.ts` | `Number(m[2] ?? "0")` → `Number(m[2] ?? "")` | `Number("")` vaut 0. |
| `payment-page.ts` | `keyOf` : `/^_+\|_+$/g` → `/^_\|_+$/g` ou `/^_+\|_$/g` ; `fold` : `.trim()` retiré | Les caractères non alphanumériques (espaces compris) deviennent un seul « _ », retiré aux extrémités ; `fold` ne sert qu'à `keyOf`. |
| `rows.ts` | `/[^a-z0-9]+/g` → `/[^a-z0-9]/g` ; `split(/[,;\n]+/)` sans `+` | Remplacement par une chaîne vide identique ; les morceaux vides sont ignorés. |
| `rows.ts` | `parseIds` : `!chosen.includes(id)` → `true` | Un doublon dans la liste choisie ne change rien : `resolveRowSelection` filtre `allowed` avec `includes`. |
| `snapshot-file.ts` | Comparateur du tri des clés (`a < b ? -1 : a > b ? 1 : 0`) : `<=`, `>=`, `true`, `false` | Les clés d'un objet sont uniques (jamais égales), et le tri de V8 ne distingue qu'un résultat négatif du reste : 0 et 1 donnent le même ordre. |
| `variables.ts` | `isTextVariable` : `name !== null` → `true` | `Object.hasOwn(TEXT_VARIABLES, null)` vaut déjà `false`. |

## src/lib/i18n et src/proxy.ts (groupe `i18n`)

| Fichier | Code d'origine → mutant | Pourquoi rien ne change |
| --- | --- | --- |
| `localize-content.ts` | `localizeBooking` : `parts[1] ?? ""` → autre texte | Le chemin d'une URL commence par « / » : `parts[1]` est toujours défini. |
| `localize-content.ts` | `applySlugs` : `t.href?.startsWith("/")` → `startsWith("")` | Un lien externe n'est pas dans la table des slugs : il est renvoyé tel quel. |
| `localize.ts` | `if (translated !== undefined)` → `if (true)` | `applyTranslations` retombe sur le français (`?? text`) pour une valeur `undefined`. |
| `rich-text.ts` | `n === undefined ? undefined : hrefs[Number(n)]` → `false ? …` | `hrefs[NaN]` vaut déjà `undefined`. |
| `routing.ts` | `preferredLocale` : `tag = ""` remplacé ; `part.trim()` retiré | `split` donne toujours un premier élément ; la balise est rognée ensuite (`tag.trim()`), les paramètres aussi. |
| `routing.ts` | `p.startsWith("q=")` → `startsWith("")` | Les navigateurs n'envoient pas d'autre paramètre que `q` dans Accept-Language. |
| `routing.ts` | Filtre `l.base && l.base !== "*"` (`true`, `\|\|`, `""`) | Une balise vide ou « * » n'est pas une langue : écartée ensuite par `isLocale`. |
| `routing.ts` | Tri à qualité égale : `a.index - b.index` → `a.index + b.index` | Le tri de V8 est stable et ne distingue qu'un résultat négatif du reste : l'ordre de l'en-tête est gardé. |
| `routing.ts` | `decideLocaleRoute` : `first = ""` remplacé | `pathname.split("/")` d'un chemin qui commence par « / » a toujours un 2e élément. |
| `routing.ts` | `user-agent ?? ""` → autre texte | Le texte de remplacement ne contient aucun mot de robot. |
| `routing.ts` | `req.cookie && isLocale(req.cookie) && …` (`true`, `\|\|`) | `enabled.includes(req.cookie)` suffit : seules les langues publiées passent. |
| `routing.ts` | `refererPath` : `if (!referer) return null` → `if (false)` | `new URL(null)` lève une erreur, rattrapée par `return null`. |
| `todo.ts` | Comparateur de `pruneTranslations` (`<=`, `>=`, `true`, `false`) | Clés uniques, et le tri de V8 ne distingue qu'un résultat négatif du reste (comme `snapshot-file.ts`). |
| `todo.ts` | `name.split(/\s+/)` → `split(/\s/)` | Les morceaux vides sont écartés par `hasTitleBeforeName` (noms d'une lettre ou moins). |
| `validate.ts` | `tagsOf` : `?? []` → `?? ["…"]` ; `names = []` → `["…"]` | Deux textes sans balise donnent le même tableau ; le nom de remplacement n'apparaît dans aucun texte. |

## src/config et src/lib (groupe `lib-config`)

| Fichier | Code d'origine → mutant | Pourquoi rien ne change |
| --- | --- | --- |
| `config/i18n.ts` | `if (ENABLED_LOCALES.length < 2) return { canonical }` → `if (false)`, `<= 2`, `{}` | Les 5 langues sont publiées : la branche « une seule langue » n'est jamais prise. À revoir si une langue est retirée. |
| `lib/street-map-build.ts` | Valeurs par défaut de `out` (`public/maps`, `src/content/street-maps.json`) | Les tests passent toujours un dossier temporaire ; le script `maps:build` utilise ces valeurs, vérifiées par `maps:check` en CI. |
| `lib/street-map-build.ts` | `.webp({ quality: 80 })` → `{}` ; message `console.log` | Qualité de compression et message de progression seulement. |
| `lib/street-map.ts` | `< 1e-6` → `<= 1e-6` (latitude ou longitude) | Écart d'exactement un millionième de degré (environ 10 cm) : sans effet sur un plan de quartier. |

## src/lib/notion (groupe `notion`)

| Fichier | Code d'origine → mutant | Pourquoi rien ne change |
| --- | --- | --- |
| `blocks.ts` | `siteHost` : `/^www\./` → `/www\./`, ou `""` remplacé | L'hôte du site (`SITE_URL`) ne contient pas « www. ». |
| `blocks.ts` | `url.hostname.replace(/^www\./, "")` → `/www\./` | Ne diffère que pour un hôte contenant « www. » au milieu, qui ne peut pas égaler celui du site. |
| `blocks.ts` | `if (href) segment.href = href` → `if (true)` | Ajoute `href: undefined`, que le rendu ignore. |
| `fetch-content.ts` | `toKeyValue` : `if (key)` → `if (true)` | Une ligne sans nom est rangée sous la clé « », que rien ne lit. |
| `fetch-content.ts` | `required` : `value.trim()` → `value` | `getText` rogne déjà le texte (`richTextToPlain`). |
| `fetch-content.ts` | `g.url("Url_Booking") ?? ""` → autre texte | Un texte qui n'est pas une URL donne le même résultat (`null`, valeur de secours). |
| `fetch-content.ts` | `profiles` : dernier `.filter(Boolean)` retiré | Les URL nulles sont retirées ensuite, en construisant `sameAs`. |
| `fetch-content.ts` | `gbps` : `.filter(Boolean)` retiré ; `sameAs` : `.filter(Boolean)` retiré | Filtres redondants : chacun retire seul les URL vides (`gbps` et `profiles` passent tous deux par le filtre de `sameAs`, et chacun est déjà filtré). |
| `properties.ts` | `getUrl` : `.trim()` retiré | L'analyseur d'URL rogne lui-même les espaces. |
| `properties.ts` | `getUrl` : `catch { return null; }` → `catch {}` | La fonction se termine de toute façon par `return null`. |

## src/lib/seo (groupe `seo`)

| Fichier | Code d'origine → mutant | Pourquoi rien ne change |
| --- | --- | --- |
| `json-ld.ts` | `webpage: (path = "/")` et `faq: (homePath = "/")` → `""` | Chaque appel passe un chemin : la valeur par défaut ne sert jamais. |
| `llms-txt.ts` | `/[\xa0\s]*:$/` sans `$` ou sans `*` | Le libellé `COPY.infos.labels.phoneMobile` (« Mobile : ») donne le même résultat. |

## src/lib/google (groupe `google`)

| Fichier | Code d'origine → mutant | Pourquoi rien ne change |
| --- | --- | --- |
| `places.ts` | `typeof d.userRatingCount === "number"` → `true` | `Number.isInteger` renvoie déjà `false` pour tout ce qui n'est pas un nombre. |
| `get-google-rating.ts` | `placeIds.length === 0` → `false` | Sans Place ID, `Promise.all([])` puis `combineRatings([])` renvoient aussi `null`, sans appel réseau ni message. |

## src/app (groupe `app`)

| Fichier | Code d'origine → mutant | Pourquoi aucun test ne le tue |
| --- | --- | --- |
| `apple-icon.tsx`, `opengraph-image.tsx` | Styles de l'image (couleurs, tailles, `display`, polices) | Rendu graphique seulement (satori) ; le texte, la taille et le type de l'image sont testés. |
| `paiement/page.tsx` | `stepColumns` (la fonction entière ou le nombre de colonnes de la grille des étapes) | Mise en page seulement ; le nombre d'étapes affichées est testé de 1 à 5. |
| `paiement/page.tsx` | Clés React `` `${i}-${card.title}` `` | Une clé ne change pas le HTML rendu. |
| `paiement/page.tsx` | `paragraphs` : `split(/\n+/)` sans `+`, `line.trim()` retiré | Lignes vides filtrées ensuite ; les espaces en début et fin de paragraphe ne s'affichent pas en HTML. |
| `confidentialite/page.tsx` | `process.env.NEXT_PUBLIC_GTM_ID ?? ""` → autre texte | Sans identifiant, un texte quelconque est refusé comme la chaîne vide. |
| `fonts.ts` | Options de `Plus_Jakarta_Sans` (`subsets`, `display`, `variable`) | `next/font` est remplacé dans les tests (il n'existe qu'au build) ; le build et l'e2e (une seule police chargée) le vérifient. |

## src/components (groupe `components`)

| Fichier | Code d'origine → mutant | Pourquoi aucun test ne le tue |
| --- | --- | --- |
| `analytics/cookie-consent.tsx` | `consentListeners.filter(…)` au désabonnement | Un écouteur oublié dans le tableau n'a aucun effet visible (le composant démonté ne se rend plus). |
| `analytics/cookie-consent.tsx` | `getHashServerSnapshot` (`""`) remplacé | Côté serveur, aucun choix n'est connu : la bannière est affichée quelle que soit l'ancre. |
| `analytics/cookie-consent.tsx` | `history.replaceState(null, "", …)` : titre `""` remplacé | Les navigateurs ignorent ce paramètre. |
| `booking/booking-inline.tsx` | `if (!el)`, `entry?.`, `"loading"` → `""`, dépendances `[booking.provider]`, `provider === "cal"` → `true` | Ref jamais nulle dans un effet ; l'observateur fournit toujours une entrée ; `""` donne le même affichage que « chargement » ; le prestataire ne change pas ; hors Cal.com, l'état vaut déjà « failed ». |
| `booking/booking-inline.tsx` | Style de l'iframe Cal.com | Mise en page seulement. |
| `booking/cal.ts` | `> timeoutMs` → `>= timeoutMs` | Une milliseconde d'écart sur un délai de 5 à 10 s. |
| `content/content-blocks.tsx` | Classes CSS des liens (`LINK`) | Style seulement. |
| `layout/mobile-action-bar.tsx` | Dépendances de `useEffect` : `[]` → `["…"]` | Tableau constant : l'effet ne s'exécute toujours qu'une fois. |
| `layout/mobile-menu.tsx` | `buttonRef.current?.focus` → `.current.focus` | Le bouton est toujours monté quand le menu est ouvert. |
| `layout/site-footer.tsx` | `NEXT_PUBLIC_GTM_ID ?? ""` → autre texte | Sans identifiant, un texte quelconque est refusé comme la chaîne vide. |
| `sections/practical-info.tsx` | Classes de la grille (`DL`) | Style seulement. |
| `sections/reviews.tsx` | Clé React des avis | Une clé ne change pas le HTML rendu. |
| `sections/about.tsx`, `motifs.tsx`, `reviews.tsx` | Délai d'apparition `i * 0.08` → `i / 0.08` | Animation : vérifiée par l'e2e (chaque section animée finit visible), pas par vitest. |
| `layout/language-switcher.tsx`, `sections/location-chooser.tsx`, `ui/directions-link.tsx` | `noSubscribe` (`() => () => {}` → `() => undefined`), `isServer` (`false` → `undefined`), `noHash` (`""` → autre texte) | Abonnement sans effet (rien à désabonner) ; `undefined` se comporte comme `false` ; aucune ancre ne vaut « Stryker was here! ». |
| `layout/language-switcher.tsx` | `pages = []` → `["…"]`, `variant = "dropdown"` → `""` | Une chaîne n'a la clé d'aucune langue : aucune page trouvée, comme avec `[]` ; seul `"inline"` change l'affichage. |
| `layout/language-switcher.tsx` | `if (!details)` → `if (false)`, `querySelector("summary")?.` → `.`, dépendances `[]` → `["…"]` | Ref et `<summary>` toujours présents quand l'effet s'exécute ; tableau constant. |
| `layout/language-switcher.tsx`, `layout/mobile-menu.tsx` (`ITEM_LINK`), `layout/site-header.tsx` (`NAV_LINK`) | Classes CSS des liens | Style seulement. |
| `layout/site-header.tsx` | `m.slugs ? [m.slugs] : []` → `: ["…"]` | Comme `pages = ["…"]` ci-dessus : une chaîne ne correspond à aucune page. |
| `ui/call-action.tsx` | Clés React `"main"` et `` `sep-${i}` `` → `""` | Une clé ne change pas le HTML rendu. |
| `sections/location-chooser.tsx` | Carte du pays : `MAP_VIEWBOX`, `COUNTRY`, `labelLeft`, coordonnées et `textAnchor` des textes, `active` des pastilles (lignes `PinNumber` et `const active = !interactive \|\| …`) | Carte réservée à `countryMap`, que `PracticalInfo` ne passe pas (carte gardée en réserve) ; positions et couleurs seulement. |
| `sections/location-chooser.tsx` | `const active = interactive && i === selected` (toutes variantes), `tabClass`, `listClass` | Style des onglets seulement ; `aria-selected` et `hidden` utilisent `selected` directement (testés). |
| `sections/location-chooser.tsx` | `useState({ status: "idle" })` → `{}` ou `""`, `state.status === "done" ?` → `true ?` | Statut inconnu : aucun message, comme « idle » ; hors « done », `state.distances` vaut `undefined`, traité comme `null`. |
| `sections/location-chooser.tsx` | `closestId` : `[0]?.[0]` → `[0][0]`, `tabs.current[index]?.focus()` → `.focus()` | Appelé seulement avec au moins une distance ; l'onglet visé est toujours monté. |
| `sections/location-chooser.tsx`, `sections/practical-info.tsx` | `anchors ?? []` / `anchors: … : []` → `["…"]`, `useRef([])` → `["…"]`, dépendances `[]` → `["…"]` | Aucune ancre ne vaut « #Stryker was here » ; les refs sont réécrites au rendu ; tableau constant. |
| `sections/practical-info.tsx` | `mapLabel` : `filter((l) => l.geo)` retiré ou remplacé | Libellé de la carte du pays, jamais affichée depuis `PracticalInfo` (`countryMap` absent). |
| `sections/practical-info.tsx` | Ligne « mobile » : `id: "mobile"` → `""`, `: []` → `["…"]` | L'id n'est qu'une clé React ; `Folded` ignore les lignes sans contenu (`filter((row) => row.node)`). |
| `sections/practical-info.tsx` | `n !== undefined && <LocationNumber …>` → `true` / `false` | `LocationPanel` n'est jamais appelé avec `n` (pas de carte du pays) ; `true` ne s'affiche pas en React. |
| `sections/practical-info.tsx` | Classes `line`, `icon`, `body`, `action` des fiches | Style seulement. |
| `sections/practical-info.tsx` | `splitHoursLine` : `/^…(.+)$/` → sans `$` | `(.+)` va déjà jusqu'au bout d'une ligne sans saut de ligne. |
| `sections/reviews.tsx` | `buttonVariants({ variant: "secondary" })` → `{}` ou `""` | Style du bouton « voir plus » seulement. |
| `ui/reveal.tsx` | Paramètres de l'animation (opacité, décalage, `once`, marge, durée, courbe) | Idem : l'e2e vérifie que tout finit visible, sans JavaScript et en mouvement réduit compris. |
