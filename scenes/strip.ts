import * as T from "three"
import { clamp, lerp, progress, stage, type Mount } from "./gl"

/* A career as a strip of film, wound in a spiral. Scrolling winds it on. */
export type StripState = { frames: { img?: string; title: string; years: string }[] }
const R = 4.3
const STEP = 0.98
const DROP = 0.92
const TALL = 2.5

/** A curved piece of the strip between two angles. */
function piece(a: number, b: number, low: number, high: number, r: number) {
  const n = Math.max(6, Math.ceil((b - a) * 26))
  const pos: number[] = []
  const uv: number[] = []
  const idx: number[] = []
  for (let i = 0; i <= n; i++) {
    const t = a + ((b - a) * i) / n
    const y = -(t / STEP) * DROP
    for (const [h, v] of [[low, 0], [high, 1]]) {
      pos.push(Math.sin(t) * r, y + h, Math.cos(t) * r)
      uv.push(i / n, v)
    }
    if (i < n) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3)
  }
  const g = new T.BufferGeometry()
  g.setAttribute("position", new T.Float32BufferAttribute(pos, 3))
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  return g
}

const strip: Mount<StripState> = (p) => {
  const { root, state, emit } = p
  const g = stage(p, { fov: 34, bg: "#0b0908", bloom: [0.22, 0.6, 0.75], shift: 0.25, lift: 0.2 })
  const { scene, camera } = g
  const reel = new T.Group()
  scene.add(reel)
  const n = state.frames.length
  const from = -3.5 * STEP
  const to = (n + 2.5) * STEP

  // Base with sprocket holes along both edges.
  const cv = document.createElement("canvas")
  cv.width = 64
  cv.height = 512
  const x = cv.getContext("2d")!
  x.fillStyle = "#fff"
  x.fillRect(0, 0, 64, 512)
  x.globalCompositeOperation = "destination-out"
  for (const y of [16, 456]) {
    x.beginPath()
    x.roundRect(18, y, 28, 40, 8)
    x.fill()
  }
  const holes = new T.CanvasTexture(cv)
  holes.wrapS = T.RepeatWrapping
  holes.repeat.set(Math.round((to - from) * R * 2.6), 1)
  holes.anisotropy = 8
  const base = new T.Mesh(piece(from, to, -TALL / 2 - 0.42, TALL / 2 + 0.42, R), new T.MeshBasicMaterial({ map: holes, color: "#33211a", alphaTest: 0.5, side: T.DoubleSide }))
  reel.add(base)

  const loader = new T.TextureLoader()
  const frames = state.frames.map((f, i) => {
    const c = document.createElement("canvas")
    c.width = 1280
    c.height = 800
    const k = c.getContext("2d")!
    const map = new T.CanvasTexture(c)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    const paint = (img?: HTMLImageElement) => {
      k.fillStyle = "#1d1310"
      k.fillRect(0, 0, 1280, 800)
      if (img) {
        const s = Math.max(1280 / img.width, 800 / img.height)
        k.drawImage(img, 0, 0, img.width * s, img.height * s)
      }
      const shade = k.createLinearGradient(0, 330, 0, 800)
      shade.addColorStop(0, "rgba(11,9,8,0)")
      shade.addColorStop(0.62, "rgba(11,9,8,.93)")
      k.fillStyle = shade
      k.fillRect(0, 330, 1280, 470)
      k.fillStyle = "#f6efe6"
      k.font = "500 78px 'Unbounded Variable', sans-serif"
      k.letterSpacing = "-4px"
      k.fillText(f.title, 56, 664, 1168)
      k.fillStyle = "#ff9a63"
      k.font = "500 40px 'Onest Variable', sans-serif"
      k.letterSpacing = "0px"
      k.fillText(f.years, 60, 734)
      map.needsUpdate = true
      g.wake()
    }
    paint()
    if (f.img) loader.load(f.img, (t) => paint(t.image as HTMLImageElement))
    const m = new T.MeshBasicMaterial({ map, side: T.DoubleSide })
    reel.add(new T.Mesh(piece(i * STEP - STEP * 0.465, i * STEP + STEP * 0.465, -TALL / 2, TALL / 2, R + 0.012), m))
    return m
  })
  // Blank leader before the first job and after the last.
  for (const i of [-3, -2, -1, n, n + 1, n + 2]) {
    reel.add(new T.Mesh(piece(i * STEP - STEP * 0.465, i * STEP + STEP * 0.465, -TALL / 2, TALL / 2, R + 0.012), new T.MeshBasicMaterial({ color: "#5a2a14", side: T.DoubleSide })))
  }

  let eased = 0
  let active = -1
  g.start((t, dt) => {
    // Rest on each frame, then wind to the next.
    const raw = progress(root) * n - 0.5
    const k = clamp(raw, 0, n - 1)
    const i = Math.floor(k)
    const f = clamp((k - i - 0.25) / 0.5)
    eased = lerp(eased, i + f * f * (3 - 2 * f), 1 - Math.exp(-dt * 6))
    reel.rotation.y = -eased * STEP + g.mouse.sx * 0.12 + Math.sin(t * 0.4) * 0.02
    reel.position.y = eased * DROP
    frames.forEach((m, j) => m.color.setScalar(lerp(0.2, 1, clamp(1.25 - Math.abs(j - eased) * 1.2))))
    const now = Math.round(eased)
    if (now !== active) emit("frame", (active = now))
    const narrow = p.canvas.clientWidth < 900
    camera.position.set(0, 0.9 + g.mouse.sy * 0.5, R + (narrow ? 7.4 : 6.6))
    camera.lookAt(0, 0, 0)
  })
  return g.dispose
}
export default strip
