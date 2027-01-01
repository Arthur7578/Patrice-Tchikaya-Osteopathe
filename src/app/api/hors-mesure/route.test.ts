import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { GET } from "./route";

const open = (search = "") => GET(new NextRequest(`https://exemple.test/api/hors-mesure${search}`));

describe("/api/hors-mesure", () => {
  it("pose le cookie pour 400 jours, lisible par la page, puis ramène à l'accueil", () => {
    const res = open();
    expect(res.status).toBe(307);
    expect(res.headers.get("location")).toBe("/");
    expect(res.headers.get("cache-control")).toBe("no-store");
    const cookie = res.headers.get("set-cookie")!;
    expect(cookie).toContain("hors-mesure=1; Path=/;");
    expect(cookie).toContain("Max-Age=34560000");
    expect(cookie).not.toMatch(/httponly/i);
  });
  it("?annuler : retire le cookie", () => {
    const cookie = open("?annuler").headers.get("set-cookie")!;
    expect(cookie).toContain("hors-mesure=;");
    expect(cookie).toContain("Max-Age=0");
  });
});
