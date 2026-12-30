import * as T from "three"
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js"
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js"
import { colourOf, face } from "./chips"
import { clamp, lerp, progress, random, smooth, stage, type Mount } from "./gl"

/* The live event system, running. Light travels through glass pipes between
 * the real services; the camera stops at one job at a time. */
type V = [number, number, number]
const NODES: Record<string, { at: V; icon?: string; label?: string; s?: number }> = {
  desk: { at: [9.5, 0.4, 0], icon: "Mission Control", label: "Mission Control", s: 1.25 },
  camera: { at: [9.5, 5.2, -0.6], icon: "Stage camera", label: "Stage camera" },
  ivs: { at: [1.6, 5.2, -0.2], icon: "IVS", s: 1.3 },
  appsync: { at: [0, 0.4, 0], icon: "AppSync", s: 1.45 },
  dynamo: { at: [4.6, 2.5, -1.2], icon: "DynamoDB" },
  lambda: { at: [2.7, -3, 0.2], icon: "Lambda" },
  valkey: { at: [6.6, -3, 0.2], icon: "Valkey", s: 1.15 },
  firehose: { at: [2.7, -6.4, -0.4], icon: "Firehose" },
  s3: { at: [6.6, -6.4, -0.4], icon: "S3", s: 1.1 },
  athena: { at: [10.5, -7.6, -1], icon: "Athena" },
  bedrock: { at: [11.2, -4.2, 0.4], icon: "Bedrock", s: 1.35 },
}
const CROWD: V = [-6.6, -0.4, 0]
/** from, to, which stop it belongs to, colour, how bent */
const PIPES: [string, string, number, string, number][] = [
  ["camera", "ivs", 1, "#ffb25e", 0.2],
  ["ivs", "crowd", 1, "#ffb25e", 0.9],
  ["desk", "appsync", 2, "#ff5f9e", -0.5],
  ["appsync", "dynamo", 2, "#7d8cff", 0.6],
  ["appsync", "crowd", 2, "#ff5f9e", 0.3],
  ["crowd", "lambda", 3, "#59e0ae", -1.4],
  ["lambda", "valkey", 3, "#59e0ae", 0.2],
  ["valkey", "desk", 3, "#59e0ae", 0.8],
  ["lambda", "firehose", 3, "#b28cff", 0.4],
  ["firehose", "s3", 3, "#b28cff", 0.2],
  ["s3", "athena", 3, "#b28cff", 0.3],
  ["s3", "bedrock", 4, "#ffd166", 0.7],
  ["bedrock", "desk", 4, "#ffd166", 0.7],
]
/** Where the camera looks at each stop, how wide, and from which side. */
const STOPS: { at: V; wide: number; yaw: number; pitch: number }[] = [
  { at: [1.4, -0.9, 0], wide: 21.5, yaw: -0.24, pitch: 0.13 },
  { at: [1, 1.9, 0], wide: 20.5, yaw: 0.2, pitch: -0.1 },
  { at: [1, 0, 0], wide: 20.5, yaw: -0.26, pitch: 0.12 },
  { at: [1.6, -2.6, 0], wide: 20.5, yaw: 0.24, pitch: 0.14 },
  { at: [8.9, -3.4, 0], wide: 10.5, yaw: -0.3, pitch: 0.08 },
]

const system: Mount = (p) => {
  const { root, emit } = p
  const g = stage(p, { fov: 32, bg: "#0b0908", bloom: [0.4, 0.55, 0.72], shift: 0.19, lift: 0.17 })
  const { scene, camera, renderer } = g
  const pmrem = new T.PMREMGenerator(renderer)
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environment = env
  scene.environmentIntensity = 0.35
  scene.fog = new T.Fog("#0b0908", 30, 75)
  const key = new T.DirectionalLight("#ffe0c2", 2.1)
  key.position.set(-6, 9, 12)
  const rim = new T.PointLight("#ff7a3a", 260, 40)
  rim.position.set(12, 5, -9)
  scene.add(key, rim)
  const rnd = random(77)

  const at = (k: string) => new T.Vector3(...(k === "crowd" ? CROWD : NODES[k].at))
  const blocks = Object.entries(NODES).map(([k, n]) => {
    const s = 1.55 * (n.s ?? 1)
    const o = new T.Group()
    const body = new T.Mesh(new RoundedBoxGeometry(s, s, 0.62, 5, 0.17), new T.MeshPhysicalMaterial({ color: colourOf(n.icon ?? ""), roughness: 0.34, clearcoat: 0.9, clearcoatRoughness: 0.2 }))
    const front = new T.Mesh(new T.PlaneGeometry(s * 0.94, s * 0.94), new T.MeshBasicMaterial({ map: face(n.icon ?? "", g.wake, n.label), transparent: true, depthWrite: false }))
    front.position.z = 0.316
    const halo = new T.Mesh(new RoundedBoxGeometry(s + 0.16, s + 0.16, 0.3, 4, 0.2), new T.MeshBasicMaterial({ color: "#ffb27a", transparent: true, opacity: 0 }))
    halo.position.z = -0.14
    o.add(body, front, halo)
    o.position.set(...n.at)
    scene.add(o)
    const stops = new Set(PIPES.filter((q) => q[0] === k || q[1] === k).map((q) => q[2]))
    return { o, body, front, halo: halo.material, stops, y: n.at[1], phase: rnd() * 6 }
  })

  /* The audience: a wall of phones. A phone lights up when something reaches it. */
  const COLS = 7
  const ROWS = 9
  const N = COLS * ROWS
  const shell = new T.InstancedMesh(new RoundedBoxGeometry(0.46, 0.86, 0.09, 3, 0.07), new T.MeshPhysicalMaterial({ color: "#6b584b", roughness: 0.3, metalness: 0.6, clearcoat: 1 }), N)
  const screen = new T.InstancedMesh(new T.PlaneGeometry(0.38, 0.76), new T.MeshBasicMaterial(), N)
  const place = new T.Object3D()
  const phones = Array.from({ length: N }, (_, i) => {
    const x = (i % COLS) - (COLS - 1) / 2
    const y = Math.floor(i / COLS) - (ROWS - 1) / 2
    return { x: CROWD[0] + x * 0.62, y: CROWD[1] + y * 1.04, z: -(x * x) * 0.05 - y * y * 0.03 + rnd() * 0.12, r: rnd(), far: Math.hypot(x * 0.6, y) }
  })
  scene.add(shell, screen)

  const pipes = PIPES.map(([a, b, stop, colour, bend]) => {
    const A = at(a)
    const B = at(b)
    const flat = B.clone().sub(A)
    const mid = A.clone().add(B).multiplyScalar(0.5)
    mid.addScaledVector(new T.Vector3(-flat.y, flat.x, 0).normalize(), bend * 1.1)
    mid.z += 0.9
    const curve = new T.QuadraticBezierCurve3(A, mid, B)
    const c = new T.Color(colour)
    const mat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: { c: { value: c }, on: { value: 0 }, t: { value: 0 } },
      vertexShader: "varying vec2 q;varying vec3 n,v;void main(){q=uv;vec4 m=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-m.xyz;gl_Position=projectionMatrix*m;}",
      fragmentShader: `uniform vec3 c;uniform float on,t;varying vec2 q;varying vec3 n,v;void main(){
        float f=pow(1.-abs(dot(normalize(n),normalize(v))),2.);float w=pow(fract(q.x*2.-t*.5),6.);
        gl_FragColor=vec4(mix(vec3(.5,.4,.33),c,on)*(f*.8+.1+w*on*.75),f*.5+.07+on*(.1+w*.35));}`,
    })
    scene.add(new T.Mesh(new T.TubeGeometry(curve, 70, 0.17, 14), mat))
    return { curve, stop, c, mat, len: curve.getLength(), toCrowd: b === "crowd" }
  })
  const PER = 9
  const beads = new T.InstancedMesh(new T.SphereGeometry(0.105, 16, 12), new T.MeshBasicMaterial(), PIPES.length * PER)
  scene.add(beads)

  const dust = new T.BufferGeometry()
  dust.setAttribute("position", new T.Float32BufferAttribute(Array.from({ length: 420 }, () => [(rnd() - 0.5) * 46, (rnd() - 0.5) * 28, (rnd() - 0.5) * 22 - 5]).flat(), 3))
  scene.add(new T.Points(dust, new T.PointsMaterial({ color: "#c99a72", size: 0.045, transparent: true, opacity: 0.5 })))

  const v = new T.Vector3()
  const look = new T.Vector3()
  const c = new T.Color()
  const dark = new T.Color("#1d1511")
  let eased = -1
  let beat = -1
  g.start((t, dt) => {
    const f = progress(root)
    eased = eased < 0 ? f : lerp(eased, f, 1 - Math.exp(-dt * 4))
    const s = clamp(eased * STOPS.length - 0.5, 0, STOPS.length - 1)
    const i = Math.min(STOPS.length - 2, Math.floor(s))
    const k = smooth((s - i - 0.12) / 0.76)
    const now = Math.min(STOPS.length - 1, Math.floor(eased * STOPS.length))
    if (now !== beat) emit("beat", (beat = now))
    const A = STOPS[i]
    const B = STOPS[i + 1]
    const on = (stop: number) => (beat === 0 || beat === stop ? 1 : 0)
    const speed = 1 - Math.exp(-dt * 5)

    for (const b of blocks) {
      const lit = beat === 0 ? 0.35 : b.stops.has(beat) ? 1 : 0
      b.halo.opacity = lerp(b.halo.opacity, lit * 0.4, speed)
      const near = lerp(b.o.scale.x, beat === 0 || lit ? 1 : 0.86, speed)
      b.o.scale.setScalar(near)
      const dim = lerp(b.front.material.opacity, beat === 0 || lit ? 1 : 0.35, speed)
      b.front.material.opacity = dim
      b.body.material.envMapIntensity = dim
      b.o.position.y = b.y + Math.sin(t * 0.7 + b.phase) * 0.06
    }
    pipes.forEach((q, j) => {
      const u = q.mat.uniforms
      u.on.value = lerp(u.on.value, on(q.stop) * (beat === 0 ? 0.6 : 1), speed)
      u.t.value = t
      for (let n = 0; n < PER; n++) {
        const w = (n / PER + (t * 2.6) / q.len / 1.6) % 1
        q.curve.getPoint(w, v)
        place.position.copy(v)
        place.rotation.set(0, 0, 0)
        place.scale.setScalar(Math.max(0.001, u.on.value * Math.min(1, Math.sin(w * Math.PI) * 5)))
        place.updateMatrix()
        beads.setMatrixAt(j * PER + n, place.matrix)
        beads.setColorAt(j * PER + n, c.copy(q.c).lerp(new T.Color("#fff"), 0.35).multiplyScalar(1.5))
      }
    })
    beads.instanceMatrix.needsUpdate = true
    beads.instanceColor!.needsUpdate = true

    phones.forEach((q, j) => {
      place.position.set(q.x, q.y + Math.sin(t * 0.8 + q.r * 6) * 0.04, q.z)
      place.rotation.set(0, 0.16, 0)
      place.scale.setScalar(1)
      place.updateMatrix()
      shell.setMatrixAt(j, place.matrix)
      place.position.x += 0.008
      place.position.z += 0.052
      place.updateMatrix()
      screen.setMatrixAt(j, place.matrix)
      if (beat === 3) {
        // Each phone says "still here" in its own time.
        const h = Math.pow(1 - ((t * 0.45 + q.r) % 1), 5)
        c.copy(dark).lerp(v0.set("#59e0ae"), 0.1 + h * 0.9)
      } else if (beat === 2) {
        // One change, every phone: the wave leaves the pipe and crosses the wall.
        const h = Math.pow(1 - ((t * 0.5 - q.far * 0.03 + 4) % 1), 2.4)
        c.copy(dark).lerp(v0.set("#ff5f9e"), 0.12 + h * 0.88)
      } else {
        const h = 0.5 + 0.5 * Math.sin(t * 1.3 + q.x * 0.9 + q.y * 0.6)
        c.copy(dark).lerp(v0.set("#ffb25e"), beat === 4 ? 0.12 : 0.28 + h * 0.4)
      }
      screen.setColorAt(j, c)
    })
    shell.instanceMatrix.needsUpdate = screen.instanceMatrix.needsUpdate = true
    screen.instanceColor!.needsUpdate = true

    look.set(lerp(A.at[0], B.at[0], k), lerp(A.at[1], B.at[1], k), 0)
    const wide = lerp(A.wide, B.wide, k) + Math.sin(k * Math.PI) * 2.5
    // Keep the whole stop in the free part of the picture, on any screen.
    const w = p.canvas.clientWidth
    const h = p.canvas.clientHeight
    const room = w > 900 ? 0.54 : 1
    const D = wide / (2 * Math.tan((camera.fov * Math.PI) / 360) * Math.max(0.42, (w / h) * room))
    const yaw = lerp(A.yaw, B.yaw, k) + g.mouse.sx * 0.12 + Math.sin(t * 0.2) * 0.02
    const pitch = lerp(A.pitch, B.pitch, k) + g.mouse.sy * 0.08
    camera.position.set(look.x + Math.sin(yaw) * D, look.y + Math.sin(pitch) * D, Math.cos(yaw) * D)
    camera.lookAt(look)
  })
  return () => {
    env.dispose()
    pmrem.dispose()
    g.dispose()
  }
}
const v0 = new T.Color()
export default system
