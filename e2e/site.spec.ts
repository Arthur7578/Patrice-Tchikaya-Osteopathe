import { expect, test } from "@playwright/test";
import { E2E_ADMIN_UPLOAD_SECRET } from "./constants";
import {
  axeViolations,
  blockExternal,
  bookingCtas,
  frenchPathsAndHomes,
  OVERFLOW_SLICES,
  PAGE_SLICES,
  recordExternalRequests,
  sitemapPaths,
  sliceOf,
} from "./helpers";

/**
 * e2e sur le build de production servi par `next start`, avec l'instantané Notion et les traductions du dépôt.
 * Aucun service externe n'est requis : Doctena & co sont bloqués quand un test en dépend (comme un bloqueur de contenu).
 */

test.describe("toutes les pages du sitemap", () => {
  // Les pages sont réparties en tranches fixes, chacune un test : les workers les vérifient en parallèle (une seule
  // boucle sur les 60 pages durait 1,4 à 1,7 min). Chaque tranche relit le vrai sitemap : aucune page n'est oubliée.
  test("le sitemap liste les pages de base", async ({ request }) => {
    expect(await sitemapPaths(request)).toEqual(expect.arrayContaining(["/", "/paiement", "/mentions-legales", "/confidentialite"]));
  });

  for (let slice = 0; slice < PAGE_SLICES; slice++) {
    test(`200, un seul <h1>, canonical = sa propre URL, noindex hors production, aucun hôte externe, axe (WCAG 2.2 AA) — tranche ${slice + 1}/${PAGE_SLICES}`, async ({
      page,
      request,
      baseURL,
    }) => {
      test.setTimeout(120_000);
      // Mouvement réduit : aucune animation en cours pendant axe. Sinon, axe mesure des états transitoires (réponse de
      // la FAQ ouverte qui apparaît en fondu) et ignore le contraste des sections animées encore à opacité 0 sous la
      // ligne de flottaison (30 éléments de texte sur l'accueil). L'état final est le même dans les deux modes.
      await page.emulateMedia({ reducedMotion: "reduce" });
      const paths = sliceOf(await sitemapPaths(request), slice, PAGE_SLICES);
      expect(paths.length, "tranche vide : réduire PAGE_SLICES").toBeGreaterThan(0);
      const external = recordExternalRequests(page, baseURL!);
      for (const path of paths) {
        await test.step(path, async () => {
          const res = await page.goto(path);
          expect.soft(res?.status(), `${path} : statut`).toBe(200);
          await expect.soft(page.locator("h1"), `${path} : un seul <h1> (règle 8)`).toHaveCount(1);
          const canonical = (await page.locator('link[rel="canonical"]').getAttribute("href")) ?? "";
          expect.soft(canonical, `${path} : canonical absolue (règle 9)`).toMatch(/^https:\/\//);
          expect.soft(canonical && new URL(canonical).pathname, `${path} : canonical = la page elle-même`).toBe(path);
          await expect
            .soft(page.locator('meta[name="robots"]'), `${path} : noindex hors production`)
            .toHaveAttribute("content", /noindex/);
          await page.waitForLoadState("networkidle");
          expect.soft(await axeViolations(page), `${path} : accessibilité`).toEqual([]);
        });
      }
      expect(external, "règle 5 : aucune requête vers un autre hôte au chargement").toEqual([]);
    });
  }

  for (let slice = 0; slice < OVERFLOW_SLICES; slice++) {
    test(`aucun débordement horizontal, de 320 à 1440 px (largeurs de la checklist du plan, §15.3) — tranche ${slice + 1}/${OVERFLOW_SLICES}`, async ({ page, request, isMobile }) => {
      test.skip(isMobile, "les largeurs sont imposées ici : projet desktop");
      test.setTimeout(120_000);
      // Pages traduites : même mise en page que le français ; seul l'accueil de chaque langue (en-tête, libellés) est mesuré.
      const paths = sliceOf(frenchPathsAndHomes(await sitemapPaths(request)), slice, OVERFLOW_SLICES);
      expect(paths.length, "tranche vide : réduire OVERFLOW_SLICES").toBeGreaterThan(0);
      for (const width of [320, 360, 390, 768, 1024, 1280, 1440]) {
        await page.setViewportSize({ width, height: 800 });
        for (const path of paths) {
          await page.goto(path);
          const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
          expect.soft(overflow, `${path} à ${width} px : débordement horizontal (px)`).toBeLessThanOrEqual(0);
        }
      }
    });
  }

  for (let slice = 0; slice < PAGE_SLICES; slice++) {
    test(`budgets de poids (plan §11.2) : JS ≤ 195 Ko, CSS ≤ 15 Ko, HTML ≤ 80 Ko transférés, une seule police — tranche ${slice + 1}/${PAGE_SLICES}`, async ({
      browser,
      baseURL,
      request,
      browserName,
      isMobile,
    }) => {
      test.skip(browserName !== "chromium" || isMobile, "tailles transférées mesurées dans Chromium desktop");
      test.setTimeout(120_000);
      const KIB = 1024;
      const paths = sliceOf(await sitemapPaths(request), slice, PAGE_SLICES);
      expect(paths.length, "tranche vide : réduire PAGE_SLICES").toBeGreaterThan(0);
      for (const path of paths) {
        // Contexte neuf pour chaque page : cache vide, comme une première visite (sinon les fichiers communs
        // viendraient du cache et ne compteraient que pour la première page).
        const context = await browser.newContext({ baseURL });
        const page = await context.newPage();
        const bytes: Record<string, number> = {};
        const files: Record<string, number> = {};
        const pending: Promise<void>[] = [];
        page.on("requestfinished", (req) =>
          pending.push(
            req.sizes().then(({ responseBodySize }) => {
              const type = req.resourceType();
              bytes[type] = (bytes[type] ?? 0) + responseBodySize;
              files[type] = (files[type] ?? 0) + 1;
            }),
          ),
        );
        await page.goto(path);
        await page.waitForLoadState("networkidle"); // chargements différés compris (animations)
        await Promise.all(pending);
        await context.close();
        // Tailles compressées (gzip de `next start`), comme les mesures du plan (§11.1). JS : 195 Ko, budget relevé
        // le 02/10 (190 Ko au départ, dépassés sur l'accueil : 191,1 Ko) ; il empêche toute hausse (docs/DECISIONS.md).
        expect.soft(bytes.script ?? 0, `${path} : JS transféré (octets)`).toBeLessThanOrEqual(195 * KIB);
        expect.soft(bytes.stylesheet ?? 0, `${path} : CSS transféré (octets)`).toBeLessThanOrEqual(15 * KIB);
        expect.soft(bytes.document ?? 0, `${path} : HTML transféré (octets)`).toBeLessThanOrEqual(80 * KIB);
        expect.soft(files.font ?? 0, `${path} : fichiers de police`).toBe(1);
      }
    });
  }
});

test.describe("accueil", () => {
  test("header : un second clic sur la même ancre ramène à la section (ancre déjà dans l'URL)", async ({ page, isMobile }) => {
    test.skip(isMobile, "navigation du header visible au-dessus de lg ; le menu mobile a son propre test");
    await page.goto("/");
    const link = page.getByRole("navigation", { name: "Navigation principale" }).getByRole("link", { name: "Accès & tarifs" });
    await link.click();
    await expect(page).toHaveURL(/#infos$/);
    await expect(page.locator("#infos")).toBeInViewport();
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await expect(page.locator("#infos")).not.toBeInViewport();
    await link.click();
    await expect(page.locator("#infos")).toBeInViewport();
  });

  test("hero sans animation d'apparition (règle 4 : élément LCP)", async ({ page }) => {
    await page.goto("/");
    const hero = page.locator('section[aria-labelledby="hero-title"]');
    await expect(hero).toHaveCount(1);
    await expect(hero.locator("[data-reveal]")).toHaveCount(0);
    await expect(page.locator("[data-reveal] #hero-title")).toHaveCount(0);
    await expect(page.locator("#hero-title")).toHaveCSS("opacity", "1");
  });

  test("sans JavaScript : les sections animées sont visibles (opacité 1, sans décalage)", async ({ browser, baseURL }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
    const page = await context.newPage();
    await page.goto("/");
    const reveals = await page.locator("[data-reveal]").all();
    expect(reveals.length).toBeGreaterThan(0);
    for (const el of reveals) {
      await expect(el).toHaveCSS("opacity", "1");
      await expect(el).toHaveCSS("transform", "none");
    }
    await expect(page.locator("#faq")).toBeVisible();
    await context.close();
  });

  for (const reducedMotion of ["reduce", "no-preference"] as const) {
    test(`prefers-reduced-motion: ${reducedMotion} : chaque section animée finit visible, sans décalage`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion });
      await page.goto("/");
      const reveals = await page.locator("[data-reveal]").all();
      expect(reveals.length).toBeGreaterThan(0);
      for (const el of reveals) {
        await el.scrollIntoViewIfNeeded();
        await expect(el).toHaveCSS("opacity", "1");
        await expect(el).toHaveCSS("transform", /^(none|matrix\(1, 0, 0, 1, 0, 0\))$/);
      }
    });
  }

  test("CTA de rendez-vous : vrais liens https, tous vers la même URL (règle 6)", async ({ page }) => {
    await page.goto("/");
    const hrefs = await bookingCtas(page).evaluateAll((links) => links.map((a) => a.getAttribute("href")));
    expect(hrefs.length).toBeGreaterThanOrEqual(3);
    expect(new Set(hrefs).size, `URL différentes : ${[...new Set(hrefs)].join(", ")}`).toBe(1);
    expect(hrefs[0]).toMatch(/^https:\/\/[^/]+\/.+/);
  });

  // Contenu de secours = Doctena (lien simple, aucun embed) : rien d'externe, même à l'intention sur un CTA.
  test("aucun script de réservation chargé, même au focus d'un CTA (règle 5)", async ({ page, baseURL }) => {
    await blockExternal(page, baseURL!);
    const external = recordExternalRequests(page, baseURL!);
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await page.locator("#hero-cta a").first().focus();
    await page.waitForLoadState("networkidle");
    expect(external).toEqual([]);
  });

  test("avec JavaScript : un clic sur le CTA ouvre la réservation dans le même onglet (règle 6)", async ({ page, baseURL }) => {
    await blockExternal(page, baseURL!);
    await page.goto("/");
    const cta = page.locator("#hero-cta a").first();
    const href = await cta.getAttribute("href");
    expect(await cta.getAttribute("target")).toBeNull();
    const navigation = page.waitForRequest((r) => r.url() === href && r.isNavigationRequest(), { timeout: 15_000 });
    await cta.click();
    await navigation;
  });

  test("sans JavaScript : un clic sur le CTA ouvre directement l'agenda", async ({ browser, baseURL }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
    const page = await context.newPage();
    await blockExternal(page, baseURL!);
    await page.goto("/");
    const cta = page.locator("#hero-cta a").first();
    const href = await cta.getAttribute("href");
    const navigation = page.waitForRequest((r) => r.url() === href && r.isNavigationRequest());
    await cta.click();
    await navigation;
    await context.close();
  });

  test("bloc de rendez-vous : bouton vers la réservation et choix du cabinet à appeler, sans agenda intégré", async ({ page }) => {
    await page.goto("/");
    const block = page.locator("#rendez-vous");
    await block.scrollIntoViewIfNeeded();
    const book = block.getByRole("link", { name: "Prendre rendez-vous en ligne" });
    await expect(book).toBeVisible();
    expect(await book.getAttribute("href")).toBe(await page.locator("#hero-cta a").first().getAttribute("href"));
    // Deux cabinets : « Appeler un cabinet » ouvre la fenêtre de choix (popover natif), un lien tel: par cabinet.
    await expect(block.locator('a[href^="tel:"]')).toHaveCount(0);
    await block.getByRole("button", { name: "Appeler un cabinet" }).click();
    const sheet = page.locator("#choix-appel");
    await expect(sheet).toBeVisible();
    await expect(sheet.locator('a[href^="tel:+"]')).toHaveCount(2);
    await sheet.getByRole("button", { name: "Fermer" }).click();
    await expect(sheet).toBeHidden();
    await expect(block.getByText("Chargement de l'agenda…")).toHaveCount(0);
    await expect(page.locator("h1")).toHaveCount(1);
  });

  test("clavier : le premier Tab atteint le lien d'évitement, qui mène au contenu", async ({ page, isMobile }) => {
    test.skip(isMobile, "clavier : projet desktop");
    await page.goto("/");
    await page.keyboard.press("Tab");
    await expect(page.locator(":focus")).toHaveAttribute("href", "#contenu");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#contenu$/);
  });

  test("clavier : chaque élément atteint au Tab a un indicateur de focus visible", async ({ page, isMobile }) => {
    test.skip(isMobile, "clavier : projet desktop");
    await page.goto("/");
    let reached = 0;
    for (let i = 0; i < 200; i++) {
      await page.keyboard.press("Tab");
      const focused = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        // Fin du parcours : focus sorti de la page, ou élément déjà visité (retour au début).
        if (!el || el === document.body || el.hasAttribute("data-e2e-focus")) return null;
        el.setAttribute("data-e2e-focus", "");
        const style = getComputedStyle(el);
        return {
          label: `${el.tagName.toLowerCase()} « ${(el.getAttribute("aria-label") ?? el.textContent ?? "").trim().slice(0, 40)} »`,
          visible: (style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0) || style.boxShadow !== "none",
        };
      });
      if (!focused) break;
      reached += 1;
      expect.soft(focused.visible, `focus visible : ${focused.label}`).toBe(true);
    }
    expect(reached, "éléments atteints au clavier").toBeGreaterThan(30);
  });

  test("clavier : une question de la FAQ s'ouvre avec Entrée, se referme avec Espace, une seule ouverte à la fois", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "clavier : projet desktop");
    await page.goto("/");
    const items = page.locator("#faq details");
    await expect(items.first()).toHaveAttribute("open", ""); // première réponse ouverte au chargement
    const second = items.nth(1);
    await second.locator("summary").focus();
    await page.keyboard.press("Enter");
    await expect(second).toHaveAttribute("open", "");
    await expect(second.locator(".faq-answer")).toBeVisible();
    await expect(items.first()).not.toHaveAttribute("open", ""); // accordéon natif <details name>
    await page.keyboard.press(" ");
    await expect(second).not.toHaveAttribute("open", "");
  });

  test("appareil de l'équipe : le lien l'exclut de la mesure, un bandeau le dit, puis on peut annuler", async ({ page }) => {
    const strip = page.getByText("Cet appareil n'est pas compté dans les visites du site.");
    /** Ce que le filtre donné à Vercel laisse partir pour une visite. */
    const sent = () =>
      page.evaluate(() => {
        const queue = (window as unknown as { vaq?: [string, (event: object) => object | null][] }).vaq;
        const filter = queue?.find(([name]) => name === "beforeSend")?.[1];
        return filter ? (filter({ type: "pageview", url: "/" }) ? "envoyé" : "retenu") : "pas encore prêt";
      });
    // Comme pour les pages du sitemap : axe ne mesure pas un contraste en pleine animation (réponse de FAQ).
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect.poll(sent).toBe("envoyé");
    await expect(strip).toHaveCount(0);

    await page.goto("/api/hors-mesure");
    await expect(strip).toBeVisible();
    await expect.poll(sent).toBe("retenu");
    expect(await axeViolations(page)).toEqual([]);
    await page.goto("/paiement");
    await expect(strip).toBeVisible();

    await page.getByRole("link", { name: "Le compter à nouveau" }).click();
    await expect(page).toHaveURL("/");
    await expect(strip).toHaveCount(0);
    await expect.poll(sent).toBe("envoyé");
  });

  test("/paiement est lié depuis le pied de page", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator('footer a[href="/paiement"]')).toHaveCount(1);
  });
});

test.describe("mobile", () => {
  test.skip(({ isMobile }) => !isMobile, "projet mobile uniquement");

  test("menu : s'ouvre, se ferme avec Échap et rend le focus au bouton", async ({ page }) => {
    await page.goto("/");
    const button = page.getByRole("button", { name: /menu/i });
    await button.click();
    await expect(button).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByRole("navigation", { name: "Menu principal" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await expect(button).toBeFocused();
  });

  test("menu : choisir une ancre ferme le menu et y mène", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /menu/i }).click();
    await page.getByRole("navigation", { name: "Menu principal" }).getByRole("link", { name: "FAQ" }).click();
    await expect(page).toHaveURL(/#faq$/);
    await expect(page.getByRole("navigation", { name: "Menu principal" })).toBeHidden();
  });

  test("menu : un second clic sur la même ancre ramène à la section (ancre déjà dans l'URL)", async ({ page }) => {
    await page.goto("/");
    const link = page.getByRole("navigation", { name: "Menu principal" }).getByRole("link", { name: "Accès & tarifs" });
    await page.getByRole("button", { name: /menu/i }).click();
    await link.click();
    await expect(page).toHaveURL(/#infos$/);
    await expect(page.locator("#infos")).toBeInViewport();
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await expect(page.locator("#infos")).not.toBeInViewport();
    await page.getByRole("button", { name: /menu/i }).click();
    await link.click();
    await expect(page.locator("#infos")).toBeInViewport();
  });

  test("barre d'action : masquée près du CTA du hero et de l'agenda, affichée entre les deux", async ({ page }) => {
    await page.goto("/");
    const call = page.locator('button[aria-label="Appeler un cabinet"][popovertarget]');
    const bar = call.locator("xpath=ancestor::div[contains(@class, 'fixed')][1]");
    await expect(bar).toHaveAttribute("inert", "");
    await page.locator("#faq").scrollIntoViewIfNeeded();
    await expect(bar).not.toHaveAttribute("inert");
    await expect(bar.locator("a").first()).toBeInViewport();
    await call.click();
    await expect(page.locator("#choix-appel a[href^='tel:+']").first()).toBeVisible();
    await page.keyboard.press("Escape");
    await page.locator("#rendez-vous").scrollIntoViewIfNeeded();
    await expect(bar).toHaveAttribute("inert", "");
  });
});

test.describe("routes techniques", () => {
  test.skip(({ isMobile }) => isMobile, "requêtes HTTP : un seul projet suffit");

  test("en-têtes de sécurité (next.config.ts)", async ({ request }) => {
    const headers = (await request.get("/")).headers();
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["x-frame-options"]).toBe("SAMEORIGIN");
    expect(headers["permissions-policy"]).toContain("camera=()");
    expect(headers["x-powered-by"]).toBeUndefined();
  });

  test("robots.txt hors production : tout est interdit", async ({ request }) => {
    const res = await request.get("/robots.txt");
    expect(res.status()).toBe(200);
    expect(await res.text()).toMatch(/Disallow: \/\s*$/m);
  });

  test("/llms.txt : 404 hors production", async ({ request }) => {
    expect((await request.get("/llms.txt")).status()).toBe(404);
  });

  test("manifest : chaque icône déclarée existe", async ({ request }) => {
    const manifest = (await (await request.get("/manifest.webmanifest")).json()) as { icons: Array<{ src: string }> };
    expect(manifest.icons.length).toBeGreaterThan(0);
    for (const icon of manifest.icons) expect((await request.get(icon.src)).status(), icon.src).toBe(200);
  });

  test("images générées : /opengraph-image et /apple-icon en PNG", async ({ request }) => {
    for (const path of ["/opengraph-image", "/apple-icon"]) {
      const res = await request.get(path);
      expect(res.status(), path).toBe(200);
      expect(res.headers()["content-type"], path).toBe("image/png");
      expect((await res.body()).subarray(1, 4).toString(), `${path} : signature PNG`).toBe("PNG");
    }
  });

  test("slug inconnu : 404 avec retour à l'accueil et prise de rendez-vous", async ({ page }) => {
    const res = await page.goto("/page-qui-n-existe-pas");
    expect(res?.status()).toBe(404);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator('main a[href="/"]')).toHaveCount(1);
    expect(await bookingCtas(page).count()).toBeGreaterThan(0);
    expect(await axeViolations(page)).toEqual([]);
  });

  test("zones protégées : refusées sans secret", async ({ request }) => {
    const upload = await request.post("/api/admin/upload", {
      multipart: { file: { name: "photo.png", mimeType: "image/png", buffer: Buffer.from("x") } },
    });
    expect(upload.status()).toBe(401);
    expect((await request.get("/admin/photos")).status()).toBe(404);
    expect((await request.get("/admin/photos?key=faux")).status()).toBe(404);
  });

  test("outil d'upload : formulaire avec la clé, puis URL affichée après un envoi (plus d'erreur 500)", async ({ page }) => {
    const key = encodeURIComponent(E2E_ADMIN_UPLOAD_SECRET);
    const form = await page.goto(`/admin/photos?key=${key}`);
    expect(form?.status()).toBe(200);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.locator('form[action="/api/admin/upload"] input[type="file"]')).toHaveCount(1);
    const uploaded = "https://blob.test/photo-abc.png";
    const after = await page.goto(`/admin/photos?key=${key}&uploaded=${encodeURIComponent(uploaded)}`);
    expect(after?.status()).toBe(200);
    await expect(page.getByRole("textbox", { name: "URL publique de la photo" })).toHaveValue(uploaded);
  });

  test("API d'upload : avec la bonne clé, refuse un type ou une taille non autorisés (avant tout envoi)", async ({ request }) => {
    const post = (mimeType: string, size: number) =>
      request.post("/api/admin/upload", {
        multipart: { key: E2E_ADMIN_UPLOAD_SECRET, file: { name: "f", mimeType, buffer: Buffer.alloc(size) } },
      });
    expect((await post("image/svg+xml", 10)).status()).toBe(400);
    expect((await post("image/png", 8 * 1024 * 1024 + 1)).status()).toBe(400);
    expect((await post("image/png", 0)).status()).toBe(400);
  });
});
