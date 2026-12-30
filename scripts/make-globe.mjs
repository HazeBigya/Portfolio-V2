// Land as dots -> public/globe.bin (int16 x, y, z on a unit sphere). Dev-only.
import { readFile, writeFile } from "node:fs/promises";
import { feature } from "topojson-client";
import { geoContains } from "d3-geo";

const world = JSON.parse(await readFile("node_modules/world-atlas/land-110m.json", "utf8"));
const land = feature(world, world.objects.land);
const N = 13000, out = [];
for (let i = 0; i < N; i++) {
  const y = 1 - ((i + 0.5) / N) * 2, a = i * 2.399963, r = Math.sqrt(1 - y * y);
  const x = Math.cos(a) * r, z = Math.sin(a) * r;
  const lat = (Math.asin(y) * 180) / Math.PI, lon = (Math.atan2(-z, x) * 180) / Math.PI;
  if (lat > -60 && geoContains(land, [lon, lat])) out.push(x, y, z);
}
await writeFile("public/globe.bin", Buffer.from(Int16Array.from(out, (v) => Math.round(v * 32767)).buffer));
console.log(out.length / 3, "dots");
