// Sonde temporaire : la page Doctena est-elle lisible depuis GitHub Actions ? (à supprimer après le test)
import { chromium } from "playwright-core";
import { writeFileSync, mkdirSync } from "node:fs";
process.chdir(process.env.GITHUB_WORKSPACE);
mkdirSync("probe-out", { recursive: true });
const url = "https://www.doctena.lu/fr/practitioner/patrice-tchikaya";
const browser = await chromium.launch({ executablePath: process.env.CHROME });
const page = await browser.newPage({ locale: "fr-FR" });
const api = [];
page.on("response", async (r) => {
  const ct = r.headers()["content-type"] ?? "";
  if (ct.includes("json")) {
    let body = "";
    try { body = await r.text(); } catch {}
    api.push({ url: r.url(), status: r.status(), size: body.length, body: body.slice(0, 20000) });
  }
});
const res = await page.goto(url, { waitUntil: "networkidle", timeout: 60000 }).catch((e) => (console.log("goto error", e.message), null));
console.log("status", res?.status());
await page.waitForTimeout(3000);
const html = await page.content();
writeFileSync("probe-out/page.html", html);
const text = await page.innerText("body").catch(() => "");
writeFileSync("probe-out/page.txt", text);
writeFileSync("probe-out/api.json", JSON.stringify(api, null, 1));
console.log("--- JSON responses ---");
for (const a of api) console.log(a.status, a.size, a.url);
console.log("--- text around HORAIRES ---");
for (const m of text.matchAll(/HORAIRES[\s\S]{0,400}/gi)) console.log(m[0]);
console.log("--- lines mentioning Luxembourg / Dudelange / Spoo / Charlotte ---");
for (const l of text.split("\n")) if (/luxembourg|dudelange|spoo|charlotte|lieu/i.test(l)) console.log(l.trim());
console.log("--- hours-like in html (count) ---", (html.match(/\d{2}:\d{2}\s*[–-]\s*\d{2}:\d{2}/g) ?? []).length);
console.log("--- ld+json ---");
for (const m of html.matchAll(/<script[^>]*ld\+json[^>]*>([\s\S]*?)<\/script>/g)) console.log(m[1].slice(0, 3000));
await page.screenshot({ path: "probe-out/page.png", fullPage: true });
await browser.close();
