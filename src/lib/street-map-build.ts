/** Assemblage des plans de quartier (voir scripts/street-maps.ts) ; `fetchTile` injectable pour les tests. */
import { mkdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { STREET_MAP, TILE_SIZE, tilePlan, type StreetMapImage } from "@/lib/street-map";
import type { PracticeLocation } from "@/lib/content/types";

const TILE_URL = (z: number, x: number, y: number) => `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;
const USER_AGENT = "osteopathe-tchikaya.lu static map build (one-off)";

async function tile(z: number, x: number, y: number): Promise<Buffer> {
  const response = await fetch(TILE_URL(z, x, y), { headers: { "User-Agent": USER_AGENT } });
  if (!response.ok) throw new Error(`Tuile ${z}/${x}/${y} : HTTP ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

export async function buildStreetMaps(
  locations: PracticeLocation[],
  fetchTile: (z: number, x: number, y: number) => Promise<Buffer> = tile,
  out = { dir: "public/maps", manifest: "src/content/street-maps.json" },
) {
  const { zoom, width, height } = STREET_MAP;
  const maps: Record<string, StreetMapImage> = {};
  mkdirSync(out.dir, { recursive: true });
  for (const location of locations) {
    if (!location.geo) continue;
    const tiles = tilePlan(location.geo, zoom, width, height);
    const layers = await Promise.all(
      tiles.map(async (t) => ({ input: await fetchTile(zoom, t.x, t.y), left: t.left, top: t.top })),
    );
    // Les tuiles débordent de l'image : on assemble sur une toile plus grande, puis on recadre.
    const pad = TILE_SIZE;
    const image = await sharp({ create: { width: width + 2 * pad, height: height + 2 * pad, channels: 3, background: "#f2efe9" } })
      .composite(layers.map((l) => ({ input: l.input, left: l.left + pad, top: l.top + pad })))
      .png()
      .toBuffer();
    const file = `${location.id}.webp`;
    await sharp(image).extract({ left: pad, top: pad, width, height }).webp({ quality: 80 }).toFile(`${out.dir}/${file}`);
    maps[location.id] = { src: `/maps/${file}`, width, height, geo: location.geo };
    console.log(`✓ ${out.dir}/${file}`);
  }
  writeFileSync(out.manifest, `${JSON.stringify(maps, null, 2)}\n`);
  return maps;
}

