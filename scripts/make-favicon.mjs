// Draw the icon set -> public/. Dev-only (sharp + png-to-ico).
// A "B" made of a sun setting into a glass bowl of sky and mountains.
import sharp from "sharp";
import pngToIco from "png-to-ico";
import { writeFile } from "node:fs/promises";

const art = (rx, detail) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" stop-color="#2c4a86"/><stop offset="0.55" stop-color="#16274f"/><stop offset="1" stop-color="#0a1128"/></linearGradient>
    <radialGradient id="halo" cx="0.55" cy="0.33" r="0.6"><stop offset="0" stop-color="#ffb347" stop-opacity="0.6"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>
    <linearGradient id="sun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffdf80"/><stop offset="1" stop-color="#ff8a1f"/></linearGradient>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe2b0"/><stop offset="0.4" stop-color="#9fd8ff"/><stop offset="1" stop-color="#4aa5ee"/></linearGradient>
    <linearGradient id="stem" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cfe4fb"/></linearGradient>
    <clipPath id="bowl"><path d="M190 212H246a104 104 0 0 1 0 208H190Z"/></clipPath>
  </defs>
  <rect width="512" height="512" rx="${rx}" fill="url(#bg)"/>
  <rect width="512" height="512" rx="${rx}" fill="url(#halo)"/>
  <g transform="translate(256 256) scale(1.16) translate(-241 -256)">
  <path d="M190 92H238a82 82 0 0 1 0 164H190Z" fill="url(#sun)"/>
  <g clip-path="url(#bowl)">
    <rect x="180" y="200" width="190" height="230" fill="url(#sky)" fill-opacity="0.93"/>
    ${detail ? `<path d="M180 372 232 300 256 330 296 268 360 372V430H180Z" fill="#3568ad"/>
    <path d="M296 268 274 302 288 312 298 298 310 316 321 308Z" fill="#fff"/>
    <path d="M180 392 226 356 270 392 316 360 370 400V430H180Z" fill="#1d3d78"/>` : ""}
  </g>
  <path d="M194 214H246a102 102 0 0 1 101 91" fill="none" stroke="#fff" stroke-opacity="0.75" stroke-width="5" stroke-linecap="round"/>
  <rect x="128" y="92" width="${detail ? 76 : 84}" height="328" rx="34" fill="url(#stem)"/>
  </g>
  ${detail && rx ? `<rect x="5" y="5" width="502" height="502" rx="${rx - 5}" fill="none" stroke="#fff" stroke-opacity="0.22" stroke-width="6"/>` : ""}
</svg>`;

const full = art(116, true); // big sizes and the header
const small = art(116, false); // 16 to 48 px: no mountains, thicker stem
const square = art(0, true); // iOS and Android cut their own corners

const png = (svg, size) => sharp(Buffer.from(svg), { density: 300 }).resize(size, size).png().toBuffer();

await writeFile("public/favicon.svg", full);
for (const [svg, size, out] of [
  [small, 16, "favicon-16x16"],
  [small, 32, "favicon-32x32"],
  [small, 48, "favicon-48x48"],
  [square, 180, "apple-touch-icon"],
  [full, 192, "icon-192"],
  [full, 512, "icon-512"],
  [square, 512, "icon-maskable-512"],
])
  await writeFile(`public/${out}.png`, await png(svg, size));
await writeFile("public/favicon.ico", await pngToIco(await Promise.all([16, 32, 48].map((s) => png(small, s)))));
console.log("wrote icons");
