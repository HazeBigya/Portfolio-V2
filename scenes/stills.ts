/* Three painted landscapes for the editor demo. Made here so no family's
 * photos, and no product screens, are needed to show how it works. */
export const PLACES = ["Morning", "Lake", "Evening"] as const
const SKY = [
  ["#7fa6c9", "#f3cfa2", "#ffe9c4"],
  ["#4d8fc0", "#a9d3e6", "#e9f4ef"],
  ["#23244f", "#c2556a", "#ffb067"],
]
const NEAR = ["#1f3d3a", "#1c4a3d", "#191530"]
const mix = (a: string, b: string, k: number) => {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
  const [A, B] = [p(a), p(b)]
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join()})`
}
const noise = (x: number, s: number) => {
  const h = (n: number) => {
    const v = Math.sin(n * 127.1 + s * 311.7) * 43758.5453
    return v - Math.floor(v)
  }
  const i = Math.floor(x)
  const f = x - i
  return h(i) + (h(i + 1) - h(i)) * f * f * (3 - 2 * f)
}

export function paint(n: number, w = 1280, h = 720) {
  const c = document.createElement("canvas")
  c.width = w
  c.height = h
  const x = c.getContext("2d")!
  const [top, low, glow] = SKY[n]
  const sky = x.createLinearGradient(0, 0, 0, h * 0.72)
  sky.addColorStop(0, top)
  sky.addColorStop(0.8, low)
  sky.addColorStop(1, glow)
  x.fillStyle = sky
  x.fillRect(0, 0, w, h)
  const sx = w * [0.7, 0.28, 0.42][n]
  const sy = h * [0.36, 0.2, 0.5][n]
  const sun = x.createRadialGradient(sx, sy, 0, sx, sy, w * 0.36)
  sun.addColorStop(0, "rgba(255,250,232,1)")
  sun.addColorStop(0.09, "rgba(255,240,205,.92)")
  sun.addColorStop(0.24, "rgba(255,220,170,.36)")
  sun.addColorStop(1, "rgba(255,220,170,0)")
  x.fillStyle = sun
  x.fillRect(0, 0, w, h)
  // ridges, each nearer one darker and rougher
  const lake = n === 1
  for (let k = 0; k < 6; k++) {
    const d = k / 5
    const y0 = h * (0.46 + d * (lake ? 0.16 : 0.44))
    x.fillStyle = mix(low, NEAR[n], 0.16 + d * 0.84)
    x.beginPath()
    x.moveTo(0, h)
    for (let i = 0; i <= w; i += 3) {
      const u = i / w
      const peak = noise(u * (2.6 + k) + k * 9, n + 1) * 0.62 + noise(u * (8 + k * 5), n + 5) * 0.24 + noise(u * (40 + k * 60), n + 9) * (0.05 + d * 0.13)
      x.lineTo(i, y0 - peak * h * (lake ? 0.27 - d * 0.13 : 0.31 - d * 0.1))
    }
    x.lineTo(w, h)
    x.fill()
  }
  if (lake) {
    const y = Math.round(h * 0.62)
    x.save()
    x.translate(0, y * 2)
    x.scale(1, -1)
    x.drawImage(c, 0, y * 2 - h, w, h - y, 0, y * 2 - h, w, h - y)
    x.restore()
    x.fillStyle = "rgba(24,66,84,.36)"
    x.fillRect(0, y, w, h)
    for (let i = 0; i < 260; i++) {
      const q = Math.abs(Math.sin(i * 12.9) * 43758.5) % 1
      const yy = y + q * q * (h - y)
      x.fillStyle = `rgba(255,250,232,${0.05 + (Math.abs(Math.sin(i * 7.7)) % 1) * 0.16})`
      x.fillRect((Math.abs(Math.sin(i * 78.2) * 9999) % 1) * w, yy, 30 + q * 190, 1 + q * 2.4)
    }
  }
  // film grain
  const px = x.getImageData(0, 0, w, h)
  let seed = 7
  for (let i = 0; i < px.data.length; i += 4) {
    seed = (seed * 16807) % 2147483647
    const g = ((seed & 255) / 255 - 0.5) * 15
    px.data[i] += g
    px.data[i + 1] += g
    px.data[i + 2] += g
  }
  x.putImageData(px, 0, 0)
  return c
}
