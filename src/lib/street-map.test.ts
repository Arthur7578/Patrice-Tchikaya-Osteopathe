import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FALLBACK_CONTENT as C } from "@/lib/content/fallback";
import { STREET_MAP, TILE_SIZE, streetMap, streetMapIssues, tilePlan, worldPixel } from "./street-map";
import { buildStreetMaps } from "./street-map-build";

const [dudelange, gare] = C.locations;

describe("plan du quartier", () => {
  it("projection des tuiles (Web Mercator) : origine, équateur, Luxembourg au zoom 16", () => {
    expect(worldPixel({ latitude: 0, longitude: -180 }, 0)).toEqual({ x: 0, y: 128 });
    expect(worldPixel({ latitude: 0, longitude: 0 }, 1)).toEqual({ x: 256, y: 256 });
    // Gare de Luxembourg : tuile x 33 884, y 22 339 au zoom 16 (formule de référence OSM).
    const p = worldPixel({ latitude: 49.6, longitude: 6.133 }, 16);
    expect([Math.floor(p.x / TILE_SIZE), Math.floor(p.y / TILE_SIZE)]).toEqual([33884, 22339]);
  });

  it("tuiles : couvrent toute l'image, le point au centre", () => {
    const geo = dudelange!.geo!;
    const tiles = tilePlan(geo, 16, 800, 400);
    const center = worldPixel(geo, 16);
    for (const [x, y] of [[0, 0], [799, 0], [0, 399], [799, 399], [400, 200]]) {
      expect(tiles.filter((t) => x >= t.left && x < t.left + TILE_SIZE && y >= t.top && y < t.top + TILE_SIZE)).toHaveLength(1);
    }
    const middle = tiles.find((t) => 400 >= t.left && 400 < t.left + TILE_SIZE && 200 >= t.top && 200 < t.top + TILE_SIZE)!;
    expect(middle.x).toBe(Math.floor(center.x / TILE_SIZE));
    expect(middle.y).toBe(Math.floor(center.y / TILE_SIZE));
    expect(tiles.length).toBeLessThanOrEqual(15);
  });

  it("image alignée sur le bord des tuiles : aucune tuile inutile", () => {
    const zoom = 17;
    const size = TILE_SIZE * 2 ** zoom;
    const [width, height] = [800, 400];
    // Centre choisi pour que l'image finisse exactement au bord d'une tuile, en bas et à droite.
    const cx = 100_000 * TILE_SIZE - width / 2 + 0.25;
    const cy = 60_000 * TILE_SIZE - height / 2 + 0.25;
    const geo = { longitude: (cx / size) * 360 - 180, latitude: (Math.atan(Math.sinh(Math.PI * (1 - (2 * cy) / size))) * 180) / Math.PI };
    for (const t of tilePlan(geo, zoom, width, height)) {
      expect(t.left).toBeLessThan(width);
      expect(t.top).toBeLessThan(height);
    }
  });

  it("plan affiché seulement s'il a été généré pour la position actuelle du cabinet", () => {
    const map = { src: "/maps/x.webp", width: 800, height: 400, geo: dudelange!.geo! };
    expect(streetMap("x", dudelange!.geo, { x: map })).toBe(map);
    expect(streetMap("x", gare!.geo, { x: map })).toBeNull(); // cabinet déplacé
    expect(streetMap("x", null, { x: map })).toBeNull();
    expect(streetMap("y", dudelange!.geo, { x: map })).toBeNull();
    const { latitude, longitude } = dudelange!.geo!;
    expect(streetMap("x", { latitude, longitude: longitude + 0.001 }, { x: map })).toBeNull(); // déplacé d'est en ouest seulement
    expect(streetMap("x", { latitude: latitude + 0.001, longitude }, { x: map })).toBeNull(); // du nord au sud seulement
  });

  it("maps:check : plan manquant, plan d'une ancienne position, plan d'un cabinet disparu ; cabinet sans GPS ignoré", () => {
    const at = (geo: typeof dudelange.geo) => ({ src: "/maps/x.webp", width: 480, height: 240, geo: geo! });
    const ok = { [dudelange!.id]: at(dudelange!.geo), [gare!.id]: at(gare!.geo) };
    expect(streetMapIssues([dudelange!, gare!], ok)).toEqual({ missing: [], stale: [], orphans: [] });
    expect(streetMapIssues([dudelange!, gare!], { [gare!.id]: at(dudelange!.geo), old: at(gare!.geo) })).toEqual({
      missing: [dudelange!.id],
      stale: [gare!.id],
      orphans: ["old"],
    });
    expect(streetMapIssues([{ ...dudelange!, geo: null }], {})).toEqual({ missing: [], stale: [], orphans: [] });
  });

  it("maps:build : une image par cabinet géolocalisé, tuiles posées au bon endroit, manifeste", async () => {
    const dir = mkdtempSync(join(tmpdir(), "maps-"));
    const asked: string[] = [];
    // Tuile unie dont la couleur dit sa position : on vérifie le pixel central de l'image.
    const fetchTile = async (z: number, x: number, y: number) => {
      asked.push(`${z}/${x}/${y}`);
      return sharp({ create: { width: 256, height: 256, channels: 3, background: { r: x % 256, g: y % 256, b: 7 } } }).png().toBuffer();
    };
    const locations = [dudelange!, { ...gare!, geo: null }];
    const maps = await buildStreetMaps(locations, fetchTile, { dir, manifest: join(dir, "m.json") });
    expect(Object.keys(maps)).toEqual([dudelange!.id]);
    expect(maps[dudelange!.id]).toMatchObject({ src: `/maps/${dudelange!.id}.webp`, width: STREET_MAP.width, height: STREET_MAP.height, geo: dudelange!.geo });
    expect(JSON.parse(readFileSync(join(dir, "m.json"), "utf8"))).toEqual(maps);
    expect(asked).toHaveLength(tilePlan(dudelange!.geo!, STREET_MAP.zoom, STREET_MAP.width, STREET_MAP.height).length);
    const { data, info } = await sharp(join(dir, `${dudelange!.id}.webp`)).raw().toBuffer({ resolveWithObject: true });
    expect([info.width, info.height]).toEqual([STREET_MAP.width, STREET_MAP.height]);
    const center = worldPixel(dudelange!.geo!, STREET_MAP.zoom);
    const i = (200 * info.width + 400) * info.channels;
    expect(Math.abs(data[i]! - (Math.floor(center.x / 256) % 256))).toBeLessThanOrEqual(3); // webp avec perte
    expect(Math.abs(data[i + 1]! - (Math.floor(center.y / 256) % 256))).toBeLessThanOrEqual(3);
  });

  describe("tuiles OpenStreetMap", () => {
    afterEach(() => vi.unstubAllGlobals());

    it("adresse des tuiles et User-Agent identifiable (règles d'usage d'OpenStreetMap) ; erreur HTTP : échec explicite", async () => {
      const dir = mkdtempSync(join(tmpdir(), "maps-"));
      const png = await sharp({ create: { width: 256, height: 256, channels: 3, background: "#ffffff" } }).png().toBuffer();
      const calls: { url: string; agent: string | null }[] = [];
      vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
        calls.push({ url, agent: new Headers(init.headers).get("User-Agent") });
        return new Response(png);
      });
      await buildStreetMaps([dudelange!], undefined, { dir, manifest: join(dir, "m.json") });
      const first = tilePlan(dudelange!.geo!, STREET_MAP.zoom, STREET_MAP.width, STREET_MAP.height)[0]!;
      expect(calls[0]!.url).toBe(`https://tile.openstreetmap.org/${STREET_MAP.zoom}/${first.x}/${first.y}.png`);
      expect(calls.every((c) => c.agent === "osteopathe-tchikaya.lu static map build (one-off)")).toBe(true);
      vi.stubGlobal("fetch", async () => new Response("non", { status: 403 }));
      await expect(buildStreetMaps([dudelange!], undefined, { dir, manifest: join(dir, "m.json") })).rejects.toThrow(
        `Tuile ${STREET_MAP.zoom}/${first.x}/${first.y} : HTTP 403`,
      );
    });
  });
});
