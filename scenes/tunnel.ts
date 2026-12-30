import * as T from "three"
import { clamp, lerp, progress, random, stage, type Mount } from "./gl"

/* The opening: a ride through the working years, 2018 to now.
 * Each chapter of the route has its own colour of light. */
const ZONES: [string, number][] = [["#5fb6ff", 0.24], ["#ffc65f", 0.42], ["#ff7a4d", 0.62], ["#59e0ae", 0.8], ["#d5e6ff", 1]]
/** The year at each fifth of the ride. */
const YEARS = [2018, 2021, 2022, 2024, 2026, 2026]
/** Where each line of text takes over. */
const BEATS = [0.05, 0.24, 0.42, 0.62, 0.84]

const tunnel: Mount = (p) => {
  const { root, emit } = p
  const g = stage(p, { fov: 62, far: 260, bg: "#070607", bloom: [0.42, 0.45, 0.3] })
  const { scene, camera } = g
  const rnd = random()
  scene.fog = new T.FogExp2("#070607", 0.021)
  const colours = ZONES.map(([c]) => new T.Color(c))
  const tint = new T.Color()
  const colour = (u: number) => tint.copy(colours[Math.max(0, ZONES.findIndex((z) => u <= z[1]))])

  const route = new T.CatmullRomCurve3(Array.from({ length: 23 }, (_, i) => new T.Vector3(Math.sin(i * 0.72) * 9, Math.cos(i * 0.55) * 5, -i * 17)))
  const STEPS = 420
  const frames = route.computeFrenetFrames(STEPS, false)
  for (let k = 0; k < 46; k++) {
    const a0 = rnd() * 6.283
    const R = 2.3 + rnd() * 2.1
    const twist = (rnd() - 0.5) * 9
    const pos: number[] = []
    const col: number[] = []
    for (let i = 0; i <= STEPS; i++) {
      const u = i / STEPS
      const a = a0 + u * twist
      const r = R * (1 + Math.sin(u * 40 + k) * 0.12)
      const q = route.getPointAt(u).addScaledVector(frames.normals[i], Math.cos(a) * r).addScaledVector(frames.binormals[i], Math.sin(a) * r)
      pos.push(q.x, q.y, q.z)
      const c = colour(u).multiplyScalar(0.34)
      col.push(c.r, c.g, c.b)
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3))
    geo.setAttribute("color", new T.Float32BufferAttribute(col, 3))
    scene.add(new T.Line(geo, new T.LineBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending })))
  }

  // Everyone else's traffic, as streaks.
  const N = innerWidth < 800 ? 700 : 1500
  const streaks = new T.InstancedMesh(new T.BoxGeometry(0.024, 0.024, 1.3), new T.MeshBasicMaterial({ toneMapped: false }), N)
  streaks.frustumCulled = false
  const traffic = Array.from({ length: N }, () => ({ u: rnd(), a: rnd() * 6.283, r: 0.75 + rnd() * 2.9, v: (0.004 + rnd() * 0.016) * (rnd() < 0.3 ? -1 : 1) }))
  scene.add(streaks)

  // A gate where each chapter begins.
  const gates: [T.Mesh, number][] = []
  for (const [u, sides, c] of [[0.24, 6, "#ffc65f"], [0.42, 4, "#ff7a4d"], [0.62, 64, "#59e0ae"], [0.8, 3, "#d5e6ff"]] as const) {
    const at = route.getPointAt(u)
    const dir = route.getTangentAt(u)
    for (let i = 0; i < 5; i++) {
      const m = new T.Mesh(new T.TorusGeometry(3.1 + i * 0.34, 0.05 - 0.006 * i, 6, sides), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(1.05 - i * 0.17), toneMapped: false }))
      m.position.copy(at).addScaledVector(dir, i * 0.75)
      m.lookAt(m.position.clone().add(dir))
      gates.push([m, i])
      scene.add(m)
    }
  }

  const o = new T.Object3D()
  const at = new T.Vector3()
  const dir = new T.Vector3()
  const ahead = new T.Vector3()
  let eased = 0
  let beat = -1
  let shown = -1
  g.start((t, dt) => {
    const f = progress(root)
    eased = lerp(eased, f, 1 - Math.exp(-dt * 3.4))
    const rush = Math.abs(f - eased)
    const u = 0.012 + eased * 0.955 + Math.sin(t * 0.3) * 0.0015
    route.getPointAt(u, camera.position)
    route.getPointAt(Math.min(1, u + 0.028), ahead)
    camera.position.x += g.mouse.sx * 0.7
    camera.position.y += g.mouse.sy * 0.5
    camera.lookAt(ahead)
    camera.rotateZ(Math.sin(u * 14) * 0.22 + (f - eased) * 2.2)
    const fov = g.fov() + Math.min(30, rush * 380)
    if (Math.abs(fov - camera.fov) > 0.2) {
      camera.fov = lerp(camera.fov, fov, 0.12)
      camera.updateProjectionMatrix()
    }
    traffic.forEach((d, i) => {
      d.u = (d.u + d.v * dt * 1.6 + 1) % 1
      let v = u - 0.03 + d.u * 0.24
      if (v > 0.999) v -= 0.24
      v = clamp(v, 0.001, 0.998)
      route.getPointAt(v, at)
      route.getTangentAt(v, dir)
      o.position.set(at.x + Math.cos(d.a) * d.r, at.y + Math.sin(d.a) * d.r, at.z)
      o.lookAt(o.position.x + dir.x, o.position.y + dir.y, o.position.z + dir.z)
      o.scale.set(1, 1, 1 + Math.min(3, rush * 9))
      o.updateMatrix()
      streaks.setMatrixAt(i, o.matrix)
      streaks.setColorAt(i, colour(v).multiplyScalar(0.85))
    })
    streaks.instanceMatrix.needsUpdate = true
    streaks.instanceColor!.needsUpdate = true
    gates.forEach(([m, i]) => m.rotateZ(dt * (i % 2 ? 0.25 : -0.18)))

    const s = eased * 5
    const k = Math.min(4, Math.floor(s))
    const year = Math.round(lerp(YEARS[k], YEARS[k + 1], s - k))
    if (year !== shown) emit("year", (shown = year))
    const b = BEATS.filter((x) => eased >= x).length
    if (b !== beat) emit("beat", (beat = b))
  })
  return g.dispose
}
export default tunnel
