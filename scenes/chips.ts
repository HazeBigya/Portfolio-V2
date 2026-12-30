import * as T from "three"
import icons from "../data/skill-icons.json"

/* The faces of parts that stand for real tools: official mark and name. */
const all = icons as Record<string, { bg: string; path?: string; img?: string } | undefined>
export const PLAIN = "#2b201a"
export const colourOf = (name: string) => all[name]?.bg ?? PLAIN

/** Dark ink on light parts, light ink on dark ones. */
const ink = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.3 ? "#160f0b" : "#ffffff"
}

export function face(name: string, onReady: () => void, label = name) {
  const S = 256
  const cv = document.createElement("canvas")
  cv.width = cv.height = S
  const c = cv.getContext("2d")!
  const icon = all[name]
  const map = new T.CanvasTexture(cv)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const tone = ink(icon?.bg ?? PLAIN)
  c.fillStyle = tone
  c.textAlign = "center"
  const write = (text: string, y: number, size: number, max: number) => {
    c.font = `650 ${size}px 'Onest Variable', system-ui, sans-serif`
    const w = c.measureText(text).width
    if (w > max) c.font = `650 ${(size * max) / w}px 'Onest Variable', system-ui, sans-serif`
    c.fillText(text, S / 2, y)
  }
  if (!icon) {
    // No official mark: printed like the type number on a plain chip.
    const words = label.split(" ")
    words.forEach((w, i) => write(w, S / 2 + 17 + (i - (words.length - 1) / 2) * 56, 52, S * 0.84))
    return map
  }
  write(label, 226, 44, S * 0.88)
  if (icon.path) {
    c.save()
    c.translate(S / 2 - 66, 34)
    c.scale(132 / 24, 132 / 24)
    c.fill(new Path2D(icon.path))
    c.restore()
  } else if (icon.img) {
    const im = new Image()
    im.onload = () => {
      c.save()
      c.beginPath()
      c.roundRect(S / 2 - 68, 32, 136, 136, 24)
      c.clip()
      c.drawImage(im, S / 2 - 68, 32, 136, 136)
      c.restore()
      map.needsUpdate = true
      onReady()
    }
    im.src = icon.img
  }
  return map
}
