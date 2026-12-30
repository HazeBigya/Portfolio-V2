import * as T from "three"
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js"
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js"
import { BRANCHES, LINKS, linked } from "../data/skill-tree"
import { colourOf, face, PLAIN } from "./chips"
import { clamp, lerp, progress, random, smooth, stage, type Mount } from "./gl"

/* A circuit board that grows like a tree: one processor, six branches of
 * copper, and a chip at the end of every trace. Each chip has a trace of its
 * own, laid out without a single crossing. Jumper wires show what works with what. */
export type CircuitState = { pick: string }
type P = [number, number]
const STEP = 1.95
const LANE = 0.105
const CHIP = 1.5

/** Move a polyline sideways by d, with clean corners. */
function offset(pts: P[], d: number): P[] {
  return pts.map((q, i) => {
    const a = pts[Math.max(0, i - 1)]
    const b = pts[Math.min(pts.length - 1, i + 1)]
    const n = (u: P, v: P): P => {
      const l = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1
      return [-(v[1] - u[1]) / l, (v[0] - u[0]) / l]
    }
    const n1 = i ? n(a, q) : n(q, b)
    const n2 = i < pts.length - 1 ? n(q, b) : n1
    const m: P = [n1[0] + n2[0], n1[1] + n2[1]]
    const k = d / Math.max(0.35, (m[0] * m[0] + m[1] * m[1]) / 2)
    return [q[0] + m[0] * k, q[1] + m[1] * k]
  })
}

type Leaf = { name: string; zone: number; at: P; path: P[] }
function layout() {
  const leaves: Leaf[] = []
  const zones: { at: P; wide: number; title: P }[] = []
  // outer branches, then the two that go straight up and down
  const spots: [number, number][] = [[-1, 1], [0, 1], [1, 1], [-1, -1], [0, -1], [1, -1]]
  BRANCHES.forEach((b, zone) => {
    const [sx, sy] = spots[zone]
    const runs = sx ? [{ dir: sx, tools: b.tools }] : [{ dir: -1, tools: b.tools.filter((_, i) => i % 2 === 0) }, { dir: 1, tools: b.tools.filter((_, i) => i % 2) }]
    const Y = sy * 5.6
    for (const { dir, tools } of runs) {
      const trunk: P[] = sx ? [[dir * 1.2, sy * 0.62], [dir * 5, sy * 0.62], [dir * (5 + 4.98), Y]] : [[dir * 0.72, sy * 1.2], [dir * 0.72, Y - sy * 0.55], [dir * 1.27, Y]]
      const start = sx ? 11.2 : 2.35
      const count = Math.ceil(tools.length / 2)
      tools.forEach((name, i) => {
        const col = Math.floor(i / 2)
        const above = i % 2 === 0 ? 1 : -1
        const x = dir * (start + col * STEP)
        // First to leave is on the outside, so no trace ever crosses another.
        const lane = above * (count - col - 0.5) * LANE
        const line = offset([...trunk, [x + dir * 2, Y]], dir * lane)
        const y = Y + lane
        const px = x - dir * 0.42
        const path: P[] = [...line.slice(0, -1), [px, y], [px + dir * 0.42, y + above * 0.42], [x, Y + above * 1.0]]
        leaves.push({ name, zone, at: [x, Y + above * 1.62], path })
      })
    }
    const mid = sx ? sx * (11.2 + 2 * STEP) : 0
    zones.push({ at: [mid, Y], wide: sx ? 5 * STEP + 0.6 : 2 * (2.35 + 2 * STEP) + 2, title: [mid, Y + sy * 3.45] })
  })
  return { leaves, zones }
}

const circuit: Mount<CircuitState> = (p) => {
  const { root, state, emit } = p
  const g = stage(p, { fov: 30, bg: "#0b0908", bloom: [0.36, 0.5, 0.92], shift: 0.19, lift: 0.18 })
  const { scene, camera, renderer } = g
  const pmrem = new T.PMREMGenerator(renderer)
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environment = env
  scene.environmentIntensity = 0.2
  const key = new T.DirectionalLight("#ffe3c6", 1.7)
  key.position.set(-8, 10, 14)
  scene.add(key)
  const { leaves, zones } = layout()
  const rnd = random(12)

  /* board, with the printing on it */
  const BW = 42
  const BH = 20.5
  const cv = document.createElement("canvas")
  cv.width = 2688
  cv.height = Math.round((cv.width * BH) / BW)
  const c2 = cv.getContext("2d")!
  const U = cv.width / BW
  c2.fillStyle = "#17100c"
  c2.fillRect(0, 0, cv.width, cv.height)
  c2.fillStyle = "#241913"
  for (let x = 0.5; x < BW; x++) for (let y = 0.5; y < BH; y++) c2.fillRect(x * U - 2, y * U - 2, 4, 4)
  c2.translate(cv.width / 2, cv.height / 2)
  c2.strokeStyle = "#3b291e"
  c2.lineWidth = 3
  c2.beginPath()
  c2.roundRect((-BW / 2 + 0.4) * U, (-BH / 2 + 0.4) * U, (BW - 0.8) * U, (BH - 0.8) * U, 0.6 * U)
  c2.stroke()
  c2.fillStyle = "#c9a988"
  c2.textAlign = "center"
  c2.font = `500 ${0.62 * U}px 'Unbounded Variable', 'Onest Variable', sans-serif`
  zones.forEach((z, i) => c2.fillText(BRANCHES[i].title, z.title[0] * U, -z.title[1] * U + 0.2 * U))
  const print = new T.CanvasTexture(cv)
  print.colorSpace = T.SRGBColorSpace
  print.anisotropy = 8
  const slab = new T.Mesh(new RoundedBoxGeometry(BW, BH, 0.5, 4, 0.2), new T.MeshStandardMaterial({ color: "#2a1a11", roughness: 0.9 }))
  slab.position.z = -0.27
  const top = new T.Mesh(new T.PlaneGeometry(BW - 0.5, BH - 0.5), new T.MeshStandardMaterial({ map: print, roughness: 0.95, envMapIntensity: 0.3 }))
  top.position.z = -0.012
  scene.add(slab, top)

  /* copper: every trace in one mesh */
  const pos: number[] = []
  const info: number[] = [] // distance from the root, side, zone, leaf
  const index: number[] = []
  const lengths: number[] = []
  leaves.forEach((l, n) => {
    const [L, R] = [offset(l.path, 0.027), offset(l.path, -0.027)]
    let d = 0
    l.path.forEach((q, i) => {
      if (i) d += Math.hypot(q[0] - l.path[i - 1][0], q[1] - l.path[i - 1][1])
      const v = pos.length / 3
      pos.push(...L[i], 0.012, ...R[i], 0.012)
      info.push(d, 0, l.zone, n, d, 1, l.zone, n)
      if (i) index.push(v - 2, v - 1, v, v - 1, v + 1, v)
    })
    lengths.push(d)
  })
  const geo = new T.BufferGeometry()
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute("i", new T.Float32BufferAttribute(info, 4))
  geo.setIndex(index)
  const heat = new Float32Array(leaves.length)
  const heatMap = new T.DataTexture(heat, leaves.length, 1, T.RedFormat, T.FloatType)
  const copper = new T.ShaderMaterial({
    side: T.DoubleSide,
    transparent: true,
    uniforms: { t: { value: 0 }, grown: { value: 0 }, zone: { value: -1 }, all: { value: 0 }, heat: { value: heatMap }, n: { value: leaves.length } },
    vertexShader: "attribute vec4 i;varying vec4 q;void main(){q=i;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec4 q;uniform float t,grown,zone,all,n;uniform sampler2D heat;void main(){
      if(q.x>grown)discard;float r=fract(sin(q.w*12.9)*43758.5);
      float on=max(all,1.-step(.5,abs(q.z-zone)));float h=texture2D(heat,vec2((q.w+.5)/n,.5)).r;
      float w=pow(fract(-q.x*.085+t*(.32+r*.2)+r),22.);float tip=smoothstep(1.6,0.,grown-q.x);
      vec3 base=mix(vec3(.3,.155,.08),vec3(.86,.42,.18),on*.75+h);
      gl_FragColor=vec4(base+vec3(1.9,1.15,.62)*w*(.18+on*.9)+vec3(2.,1.05,.5)*(tip+h*.55),1.);}`,
  })
  scene.add(new T.Mesh(geo, copper))

  /* solder points */
  const gold = new T.MeshPhysicalMaterial({ color: "#e0ab62", metalness: 1, roughness: 0.25 })
  const o = new T.Object3D()
  const pins = new T.InstancedMesh(new RoundedBoxGeometry(0.13, 0.2, 0.07, 2, 0.02), gold, leaves.length * 8)
  leaves.forEach((l, n) => {
    for (let k = 0; k < 8; k++) {
      o.position.set(l.at[0] + ((k % 4) - 1.5) * 0.34, l.at[1] + (k < 4 ? 1 : -1) * (CHIP / 2 + 0.03), 0.05)
      o.updateMatrix()
      pins.setMatrixAt(n * 8 + k, o.matrix)
    }
  })
  scene.add(pins)

  /* chips */
  const box = new RoundedBoxGeometry(CHIP, CHIP, 0.34, 4, 0.13)
  const plane = new T.PlaneGeometry(CHIP * 0.94, CHIP * 0.94)
  const chips = leaves.map((l, n) => {
    const hue = colourOf(l.name)
    const m = new T.Group()
    const body = new T.Mesh(box, new T.MeshPhysicalMaterial({ color: hue, roughness: hue === PLAIN ? 0.5 : 0.36, clearcoat: 0.35, clearcoatRoughness: 0.35, emissive: hue, emissiveIntensity: 0 }))
    body.userData.n = n
    const front = new T.Mesh(plane, new T.MeshBasicMaterial({ map: face(l.name, g.wake), transparent: true, depthWrite: false }))
    front.position.z = 0.175
    m.add(body, front)
    m.position.set(l.at[0], l.at[1], 0.19)
    scene.add(m)
    return { ...l, m, body, front, up: 0, far: lengths[n] }
  })
  const byName = new Map(chips.map((q) => [q.name, q]))

  /* the processor: the mark from the site icon */
  const cpu = new T.Group()
  cpu.add(new T.Mesh(new RoundedBoxGeometry(2.3, 2.3, 0.5, 5, 0.2), new T.MeshPhysicalMaterial({ color: "#1c130e", roughness: 0.3, clearcoat: 1 })))
  const mark = new T.TextureLoader().load("/icon-512.png", g.wake)
  mark.colorSpace = T.SRGBColorSpace
  const badge = new T.Mesh(new T.PlaneGeometry(1.7, 1.7), new T.MeshBasicMaterial({ map: mark, transparent: true }))
  badge.position.z = 0.256
  cpu.add(badge)
  cpu.position.z = 0.24
  scene.add(cpu)

  /* jumper wires */
  const wires = LINKS.map(([a, b]) => {
    const [A, B] = [byName.get(a)!, byName.get(b)!]
    const d = Math.hypot(A.at[0] - B.at[0], A.at[1] - B.at[1])
    const lift = 0.9 + d * 0.2
    const curve = new T.CubicBezierCurve3(
      new T.Vector3(...A.at, 0.42),
      new T.Vector3(lerp(A.at[0], B.at[0], 0.22), lerp(A.at[1], B.at[1], 0.22), lift),
      new T.Vector3(lerp(A.at[0], B.at[0], 0.78), lerp(A.at[1], B.at[1], 0.78), lift),
      new T.Vector3(...B.at, 0.42),
    )
    const mat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { on: { value: 0 }, t: { value: 0 }, back: { value: 0 } },
      vertexShader: "varying float x;void main(){x=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: "varying float x;uniform float on,t,back;void main(){float y=mix(x,1.-x,back);if(y>on*1.02||on<.01)discard;float w=pow(fract(y*1.2-t*.8),8.);gl_FragColor=vec4(vec3(1.25,.62,.27)+vec3(1.2,1.,.8)*w,min(1.,on*2.));}",
    })
    const m = new T.Mesh(new T.TubeGeometry(curve, 46, 0.035, 8), mat)
    m.visible = false
    scene.add(m)
    return { a, b, mat, m }
  })

  /* point at a chip */
  const ray = new T.Raycaster()
  const at = new T.Vector2()
  const bodies = chips.map((q) => q.body)
  const under = () => {
    const w = p.canvas.clientWidth
    const h = p.canvas.clientHeight
    if (g.mouse.px < 0 || g.mouse.py < 0) return ""
    ray.setFromCamera(at.set((g.mouse.px / w) * 2 - 1, 1 - (g.mouse.py / h) * 2), camera)
    const hit = ray.intersectObjects(bodies, false)[0]
    return hit ? chips[hit.object.userData.n].name : ""
  }

  const TOUR = ["AppSync", "Bedrock", "React", "S3", "AgentCore", "Lambda", "PostgreSQL", "Terraform", "IVS", "Step Functions"]
  const longest = Math.max(...lengths)
  const STOPS = zones.length + 2
  const look = new T.Vector3()
  let eased = -1
  let beat = -1
  let hot = ""
  g.start((t, dt) => {
    const f = progress(root)
    eased = eased < 0 ? f : lerp(eased, f, 1 - Math.exp(-dt * 4))
    const s = eased * STOPS
    const now = Math.min(STOPS - 1, Math.floor(s))
    if (now !== beat) emit("beat", (beat = now))
    const whole = beat === 0 || beat === STOPS - 1

    /* camera: processor, six branches, the whole tree */
    const w = p.canvas.clientWidth
    const h = p.canvas.clientHeight
    const room = w > 900 ? 0.48 : 1
    const narrow = w <= 900
    const shot = (i: number) => (i === 0 ? { at: [0, 0] as P, wide: 13, tilt: 0.62 } : i === STOPS - 1 ? { at: (narrow ? [0, 0] : [8.6, -4.6]) as P, wide: narrow ? 30 : 22.6, tilt: 0.36 } : { at: zones[i - 1].at, wide: zones[i - 1].wide + 1.1, tilt: 0.5 })
    const x = clamp(s - 0.5, 0, STOPS - 1)
    const i = Math.min(STOPS - 2, Math.floor(x))
    const k = smooth((x - i - 0.14) / 0.72)
    const [A, B] = [shot(i), shot(i + 1)]
    look.set(lerp(A.at[0], B.at[0], k), lerp(A.at[1], B.at[1], k), 0)
    const wide = lerp(A.wide, B.wide, k) + Math.sin(k * Math.PI) * 5
    const D = wide / (2 * Math.tan((camera.fov * Math.PI) / 360) * (w / h) * room)
    const tilt = lerp(A.tilt, B.tilt, k) - g.mouse.sy * 0.1
    const yaw = g.mouse.sx * 0.14 + Math.sin(t * 0.21) * 0.03 + Math.sin(k * Math.PI) * 0.1
    camera.position.set(look.x + Math.sin(yaw) * D, look.y - Math.sin(tilt) * D, Math.cos(tilt) * Math.cos(yaw) * D)
    camera.up.set(0, 1, 0)
    camera.lookAt(look)

    /* growth: copper runs ahead of the camera */
    const grown = lerp(copper.uniforms.grown.value, clamp(eased / 0.13) * longest + 0.5, 1 - Math.exp(-dt * 3))
    copper.uniforms.grown.value = grown
    copper.uniforms.t.value = t
    copper.uniforms.zone.value = whole ? -1 : beat - 1
    copper.uniforms.all.value = lerp(copper.uniforms.all.value, whole ? 0.8 : 0, 1 - Math.exp(-dt * 4))

    /* what is picked: the pointer, a tapped name, or the tour */
    const pointed = p.still ? "" : under()
    const auto = beat === STOPS - 1 ? TOUR[Math.floor(t / 2.2) % TOUR.length] : beat === 0 ? "" : BRANCHES[beat - 1].tools[Math.floor(t / 2.2) % 6]
    const pick = pointed || state.pick || auto
    if (pick !== hot) emit("pick", (hot = pick))
    p.canvas.style.cursor = pointed ? "pointer" : ""
    const friends = new Set(linked(hot))
    const speed = 1 - Math.exp(-dt * 7)
    chips.forEach((q, n) => {
      const me = q.name === hot
      const lit = me ? 1 : friends.has(q.name) ? 0.6 : 0
      q.up = lerp(q.up, lit, speed)
      heat[n] = q.up
      const born = smooth((grown - q.far + 0.8) / 1.6)
      q.m.scale.setScalar(Math.max(0.0001, born * (1 + q.up * 0.1)))
      q.m.position.z = 0.19 + q.up * 0.34 + (1 - born) * 2
      q.body.material.emissiveIntensity = q.up * 0.07
      const quiet = !whole && q.zone !== beat - 1 && !lit ? 0.4 : 1
      q.front.material.opacity = lerp(q.front.material.opacity, quiet, speed)
    })
    heatMap.needsUpdate = true
    for (const q of wires) {
      const on = q.a === hot || q.b === hot ? 1 : 0
      const u = q.mat.uniforms
      if (on) u.back.value = q.b === hot ? 1 : 0
      u.on.value = lerp(u.on.value, on, 1 - Math.exp(-dt * (on ? 4 : 9)))
      u.t.value = t
      q.m.visible = u.on.value > 0.01
    }
    cpu.position.z = 0.24 + Math.sin(t * 1.4 + rnd.length) * 0.015
  })
  return () => {
    env.dispose()
    pmrem.dispose()
    print.dispose()
    heatMap.dispose()
    mark.dispose()
    g.dispose()
  }
}
export default circuit
