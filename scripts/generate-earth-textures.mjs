// Builds the simple flat Earth textures from world-atlas (Natural Earth, public domain).
// Run: node scripts/generate-earth-textures.mjs
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { geoEquirectangular, geoPath } from "d3-geo";
import sharp from "sharp";
import { feature } from "topojson-client";

const WIDTH = 4096;
const HEIGHT = 2048;

const atlas = JSON.parse(
  readFileSync(new URL("../node_modules/world-atlas/land-50m.json", import.meta.url))
);
const projection = geoEquirectangular()
  .scale(WIDTH / (2 * Math.PI))
  .translate([WIDTH / 2, HEIGHT / 2]);
const landPath = geoPath(projection)(feature(atlas, atlas.objects.land));

const PALETTES = {
  ocean: { sea: "#1e5aa8", land: "#6cbf6a" },
  day: { sea: "#4a90e2", land: "#8fd16f" },
  night: { sea: "#0d1b3d", land: "#2f5d62" },
};

for (const [name, { sea, land }] of Object.entries(PALETTES)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}">
    <rect width="100%" height="100%" fill="${sea}"/>
    <path d="${landPath}" fill="${land}"/>
  </svg>`;
  await sharp(Buffer.from(svg), { unlimited: true })
    .png({ palette: true })
    .toFile(fileURLToPath(new URL(`../public/textures/earth-simple-${name}.png`, import.meta.url)));
}
