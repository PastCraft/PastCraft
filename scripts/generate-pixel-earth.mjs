// Builds the blocky Earth textures from world-atlas (Natural Earth, public domain).
// Run: node scripts/generate-pixel-earth.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { crc32, deflateSync } from "node:zlib";
import { geoContains } from "d3-geo";
import { feature } from "topojson-client";

const W = 192; // blocks around the equator
const H = 96;
const SCALE = 12; // pixels per block, keeps edges crisp under GPU filtering

const atlas = JSON.parse(
  readFileSync(new URL("../node_modules/world-atlas/land-110m.json", import.meta.url))
);
const land = feature(atlas, atlas.objects.land);

const PALETTES = {
  ocean: { sea: "#1d4f9e", grass: "#4f9d45", sand: "#d3bd6f", ice: "#e8f1f5" },
  day: { sea: "#3478d6", grass: "#67bd4a", sand: "#e6cf7e", ice: "#ffffff" },
  night: { sea: "#0b1a3a", grass: "#1f4636", sand: "#4a4630", ice: "#6f7f95" },
};

// Oval patches with ragged edges: [lat, lng, latRadius, lngRadius].
const DESERTS = [
  [23, 12, 10, 28], // Sahara
  [23, 47, 9, 13], // Arabia
  [-25, 132, 7, 14], // central Australia
];

function isDesert(lat, lng) {
  const ragged = 0.25 * Math.sin(lat * 0.9 + lng * 0.35) + 0.15 * Math.sin(lng * 0.8 - lat * 0.4);
  return DESERTS.some(
    ([cLat, cLng, rLat, rLng]) =>
      Math.hypot((lat - cLat) / rLat, (lng - cLng) / rLng) < 1 + ragged
  );
}

const blocks = [];
for (let y = 0; y < H; y++) {
  const lat = 90 - ((y + 0.5) * 180) / H;
  for (let x = 0; x < W; x++) {
    const lng = ((x + 0.5) * 360) / W - 180;
    if (!geoContains(land, [lng, lat])) blocks.push("sea");
    else if (lat > 66 || lat < -60) blocks.push("ice");
    else if (isDesert(lat, lng)) blocks.push("sand");
    else blocks.push("grass");
  }
}

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
}

for (const [name, palette] of Object.entries(PALETTES)) {
  const width = W * SCALE;
  const height = H * SCALE;
  const raw = Buffer.alloc((width * 3 + 1) * height);
  for (let py = 0; py < height; py++) {
    for (let px = 0; px < width; px++) {
      const bx = Math.floor(px / SCALE);
      const by = Math.floor(py / SCALE);
      // Two near-identical shades per block type give a voxel feel.
      const shade = (bx * 7 + by * 13) % 5 === 0 ? 0.9 : 1;
      const hex = palette[blocks[by * W + bx]];
      const offset = py * (width * 3 + 1) + 1 + px * 3;
      for (let c = 0; c < 3; c++) {
        raw[offset + c] = Math.round(parseInt(hex.slice(1 + c * 2, 3 + c * 2), 16) * shade);
      }
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8; // bit depth
  header[9] = 2; // truecolour
  writeFileSync(
    new URL(`../public/textures/earth-pixel-${name}.png`, import.meta.url),
    Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk("IHDR", header),
      chunk("IDAT", deflateSync(raw, { level: 9 })),
      chunk("IEND", Buffer.alloc(0)),
    ])
  );
}
