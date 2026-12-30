import * as T from "three"
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js"
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js"
import { clamp, lerp, random, smooth, stage, type Mount } from "./gl"

/* The prop room. Every case study is a small machine on a turntable that acts
 * out what the study is about. Solid, lit, and never the same trick twice. */
export type PropsState = { show: string }
type Machine = { group: T.Group; run: (t: number, dt: number) => void }

const props: Mount<PropsState> = (p) => {
  const { state } = p
  const g = stage(p, { fov: 30, bg: "#0b0908", bloom: [0.3, 0.5, 0.85] })
  const { scene, camera, renderer } = g
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const pmrem = new T.PMREMGenerator(renderer)
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environment = env
  scene.environmentIntensity = 0.42
  const rnd = random(99)

  const M = (color: string, o: Partial<T.MeshPhysicalMaterialParameters> = {}) => new T.MeshPhysicalMaterial({ color, roughness: 0.38, ...o })
  const ivory = M("#f1e6d6", { roughness: 0.5 })
  const orange = M("#ff6f2d", { clearcoat: 0.8, clearcoatRoughness: 0.25 })
  const brass = M("#d9a256", { metalness: 1, roughness: 0.24 })
  const steel = M("#aeb4bd", { metalness: 1, roughness: 0.28 })
  const black = M("#1b1512", { roughness: 0.32, clearcoat: 0.5 })
  const teal = M("#2fae97", { clearcoat: 0.8, clearcoatRoughness: 0.25 })
  const glow = new T.MeshBasicMaterial({ color: new T.Color("#ffb277").multiplyScalar(1.5), toneMapped: false })
  const glass = M("#ffe9d6", { roughness: 0.05, transparent: true, opacity: 0.17, side: T.DoubleSide, clearcoat: 1, depthWrite: false })

  const add = (to: T.Object3D, geo: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0) => {
    const o = new T.Mesh(geo, m)
    o.position.set(x, y, z)
    o.castShadow = m !== glass && m !== glow
    o.receiveShadow = m !== glow
    to.add(o)
    return o
  }
  const box = (w: number, h: number, d: number, r = 0.05) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.01, h / 2.01, d / 2.01))
  const ball = (r: number) => new T.SphereGeometry(r, 40, 28)
  const rod = (r: number, h: number) => new T.CylinderGeometry(r, r, h, 48)

  /* --- the machines. Floor at y = 0, about 3.4 tall and 4 wide. --- */
  const make: Record<string, () => Machine> = {
    // A stopwatch that runs a round, then rests.
    "my-burn-journal"() {
      const group = new T.Group()
      const face = add(group, rod(1.55, 0.34), black, 0, 1.75, 0)
      face.rotation.x = Math.PI / 2
      add(group, new T.TorusGeometry(1.58, 0.13, 20, 90), steel, 0, 1.75, 0)
      add(group, rod(0.16, 0.42), steel, 0, 3.6, 0)
      add(group, rod(0.27, 0.2), orange, 0, 3.86, 0)
      const ticks = Array.from({ length: 48 }, (_, i) => {
        const a = (i / 48) * Math.PI * 2
        const m = new T.MeshBasicMaterial({ toneMapped: false })
        const o = add(group, box(0.075, 0.26, 0.05, 0.03), m, Math.sin(a) * 1.22, 1.75 + Math.cos(a) * 1.22, 0.2)
        o.rotation.z = -a
        o.castShadow = false
        return m
      })
      const hand = new T.Group()
      hand.position.set(0, 1.75, 0.26)
      add(hand, box(0.085, 1.0, 0.06, 0.03), ivory, 0, 0.42, 0)
      group.add(hand)
      const cap = add(group, rod(0.14, 0.12), orange, 0, 1.75, 0.28)
      cap.rotation.x = Math.PI / 2
      const work = new T.Color("#ff6a26").multiplyScalar(1.35)
      const rest = new T.Color("#3fc7b0")
      const off = new T.Color("#3a2c25")
      return {
        group,
        run(t) {
          const u = (t % 9) / 9
          const working = u < 0.66
          const k = working ? u / 0.66 : (u - 0.66) / 0.34
          ticks.forEach((m, i) => m.color.copy(i / 48 >= k ? (working ? work : rest) : off))
          hand.rotation.z = -Math.floor(k * 48) * ((Math.PI * 2) / 48)
        },
      }
    },
    // Pages circle; the one that holds the answer slides to the reader.
    "ai-rag-event-copilot"() {
      const group = new T.Group()
      add(group, rod(0.62, 0.3), black, 0, 0.15, 0)
      const eye = add(group, ball(0.44), glow, 0, 1.75, 0)
      add(group, ball(0.68), glass, 0, 1.75, 0)
      add(group, rod(0.07, 1.0), brass, 0, 0.7, 0)
      const pages = Array.from({ length: 9 }, (_, i) => {
        const o = new T.Group()
        add(o, box(0.86, 1.18, 0.05, 0.04), ivory)
        for (let k = 0; k < 5; k++) add(o, box([0.56, 0.6, 0.42, 0.58, 0.3][k], 0.055, 0.02, 0.008), k === 2 ? orange : black, k === 4 ? -0.14 : 0, 0.34 - k * 0.17, 0.03).castShadow = false
        group.add(o)
        return { o, a: (i / 9) * Math.PI * 2 }
      })
      return {
        group,
        run(t) {
          const turn = t / 2.6
          const chosen = Math.floor(turn) % 9
          const pull = Math.sin(clamp((turn % 1) * 1.15) * Math.PI)
          pages.forEach(({ o, a }, i) => {
            const k = i === (chosen * 4) % 9 ? smooth(pull) : 0
            const b = a + t * 0.32
            const r = lerp(1.78, 1.02, k)
            o.position.set(Math.sin(b) * r, 1.75 + Math.sin(b * 2 + i) * 0.16, Math.cos(b) * r)
            o.rotation.y = b
            o.scale.setScalar(1 + k * 0.12)
          })
          eye.scale.setScalar(1 + pull * 0.16)
        },
      }
    },
    // Messages out, state back, on one track.
    "iot-core-to-appsync"() {
      const group = new T.Group()
      const track = new T.CatmullRomCurve3(
        Array.from({ length: 90 }, (_, i) => {
          const a = (i / 90) * Math.PI * 2
          const s = 2.05 / (1 + Math.sin(a) ** 2)
          return new T.Vector3(s * Math.cos(a), 1.25 + Math.sin(a) * 0.5, s * Math.sin(a) * Math.cos(a) * 1.55)
        }),
        true,
      )
      for (const d of [-0.13, 0.13]) {
        const rail = new T.CatmullRomCurve3(track.getPoints(140).slice(0, -1).map((v, i) => {
          const n = track.getTangent(i / 140)
          return v.clone().add(new T.Vector3(-n.z, 0, n.x).normalize().multiplyScalar(d))
        }), true)
        add(group, new T.TubeGeometry(rail, 260, 0.035, 10, true), steel)
      }
      for (let i = 0; i < 12; i++) {
        const v = track.getPointAt((i + 0.5) / 12)
        add(group, rod(0.03, v.y - 0.1), black, v.x, (v.y - 0.1) / 2, v.z)
      }
      const balls = Array.from({ length: 9 }, (_, i) => ({ o: add(group, ball(0.18), i % 3 ? orange : teal), u: i / 9 }))
      return {
        group,
        run(t) {
          for (const b of balls) {
            track.getPointAt((b.u + t * 0.085) % 1, b.o.position)
            b.o.position.y += 0.16
          }
        },
      }
    },
    // Two balls, one slot. The board only ever keeps the first.
    "ai-booking-assistant"() {
      const group = new T.Group()
      add(group, box(3.5, 0.42, 3.5, 0.12), ivory, 0, 0.21, 0)
      const at = (i: number) => (i - 1.5) * 0.8
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          add(group, new T.TorusGeometry(0.27, 0.035, 12, 40), brass, at(i), 0.43, at(j)).rotation.x = Math.PI / 2
          add(group, rod(0.26, 0.02), black, at(i), 0.425, at(j))
          if ((i * 5 + j * 3) % 7 < 2 && !(i === 2 && j === 2)) add(group, ball(0.24), teal, at(i), 0.53, at(j))
        }
      const first = add(group, ball(0.24), orange)
      const second = add(group, ball(0.24), steel)
      const [X, Z] = [at(2), at(2)]
      return {
        group,
        run(t) {
          const u = t % 5
          const drop = (d: number) => clamp((u - d) / 0.62)
          const a = drop(0.5)
          first.position.set(X, lerp(4.1, 0.53, a * a), Z)
          const b = drop(0.86)
          if (b < 1) second.position.set(X + 0.02, lerp(4.4, 1.0, b * b), Z)
          else {
            const f = (u - 1.48) * 1.25
            second.position.set(X + 1.5 * f, Math.max(-3, 1.0 + 3.1 * f - 4.4 * f * f), Z + 0.9 * f)
          }
          const out = smooth((u - 4.4) / 0.5)
          first.scale.setScalar(1 - out)
          second.scale.setScalar(u > 3 ? 0 : 1)
        },
      }
    },
    // A row of keys that beats.
    "live-telemetry-valkey"() {
      const group = new T.Group()
      add(group, box(4.2, 0.3, 1.9, 0.1), black, 0, 0.15, 0)
      const N = 19
      const keys = Array.from({ length: N }, (_, i) =>
        [0, 1, 2].map((j) => add(group, box(0.17, 1, 0.44, 0.05), i === 9 ? orange : j === 1 ? ivory : brass, -1.89 + i * 0.21, 0.8, (j - 1) * 0.54)),
      )
      return {
        group,
        run(t) {
          keys.forEach((row, i) =>
            row.forEach((o, j) => {
              const x = ((i / N - t * 0.55 + j * 0.06) % 1 + 1) % 1
              const b = (c: number, h: number, w: number) => h * Math.exp(-((x - c) ** 2) / w)
              const h = 0.34 + b(0.3, 0.22, 0.002) + b(0.44, -0.18, 0.0004) + b(0.5, 2.5, 0.0009) + b(0.57, -0.2, 0.0005) + b(0.74, 0.42, 0.004)
              o.scale.y = Math.max(0.12, h)
              o.position.y = 0.3 + o.scale.y / 2
            }),
          )
        },
      }
    },
    // What was paid for, and what was needed.
    "aws-cost-optimization"() {
      const group = new T.Group()
      add(group, box(2.9, 2.9, 2.9, 0.06), glass, 0, 1.5, 0)
      const frame = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(2.9, 2.9, 2.9)), new T.LineBasicMaterial({ color: "#d9a256" }))
      frame.position.y = 1.5
      group.add(frame)
      const cubes: { o: T.Mesh; y: number; i: number; waste: boolean }[] = []
      for (let i = 0; i < 125; i++) {
        const [x, y, z] = [i % 5, Math.floor(i / 25), Math.floor(i / 5) % 5]
        const waste = y > 2 // two layers of five: 40%
        cubes.push({ o: add(group, box(0.48, 0.48, 0.48, 0.06), waste ? orange : ivory), y: 0.4 + y * 0.55, i, waste })
        cubes[i].o.position.set((x - 2) * 0.55, 0.4 + y * 0.55, (z - 2) * 0.55)
      }
      return {
        group,
        run(t) {
          const u = t % 7
          for (const c of cubes) {
            if (!c.waste) continue
            const k = smooth((u - 1 - ((c.i * 0.37) % 1) * 0.9) / 1.1) * (1 - smooth((u - 6) / 0.7))
            c.o.position.y = c.y + k * 2.2
            c.o.scale.setScalar(Math.max(0.0001, 1 - k))
            c.o.rotation.y = k * 2.4
          }
        },
      }
    },
    // Mixed marbles roll into the bowls where they belong.
    "agentcore-qna-grouping"() {
      const group = new T.Group()
      const bowls = [[-1.35, 0.85], [1.35, 0.85], [0, -1.2]]
      const mats = [orange, teal, ivory]
      bowls.forEach(([x, z]) => {
        const profile = Array.from({ length: 14 }, (_, i) => new T.Vector2(0.24 + Math.sin((i / 13) * 1.5) * 0.74, 0.06 + (1 - Math.cos((i / 13) * 1.5)) * 0.66))
        const b = add(group, new T.LatheGeometry(profile, 64), brass, x, 0, z)
        ;(b.material as T.Material).side = T.DoubleSide
      })
      const R = random(5)
      const marbles = Array.from({ length: 57 }, (_, i) => {
        const k = i % 3
        const n = Math.floor(i / 3)
        const a = n * 2.4
        const r = Math.sqrt(n / 19) * 0.5
        return {
          o: add(group, ball(0.135), mats[k]),
          from: new T.Vector3((R() - 0.5) * 3, 2.6 + R() * 1.3, (R() - 0.5) * 3),
          to: new T.Vector3(bowls[k][0] + Math.cos(a) * r, 0.24 + r * r * 0.9 + (n % 3) * 0.16, bowls[k][1] + Math.sin(a) * r),
          d: R(),
        }
      })
      return {
        group,
        run(t) {
          const u = t % 8
          for (const m of marbles) {
            const k = smooth((u - 1 - m.d * 1.3) / 1.1) * (1 - smooth((u - 6.4 - m.d * 0.5) / 1))
            m.o.position.lerpVectors(m.from, m.to, k)
            m.o.position.y += Math.sin(k * Math.PI) * 0.7 + Math.sin(t * 1.4 + m.d * 20) * 0.07 * (1 - k)
          }
        },
      }
    },
    // A projector: the lens is on, the picture leaves with no delay.
    "ivs-low-latency-streaming"() {
      const group = new T.Group()
      add(group, box(1.7, 1.25, 1.05, 0.14), black, -0.75, 1.3, 0)
      const reels = [[-1.2, 2.5], [-0.05, 2.5]].map(([x, y]) => {
        const o = new T.Group()
        o.position.set(x, y, 0)
        add(o, new T.TorusGeometry(0.54, 0.06, 16, 60), steel)
        for (let i = 0; i < 5; i++) {
          const s = add(o, box(0.08, 1.02, 0.05, 0.02), steel)
          s.rotation.z = (i / 5) * Math.PI
        }
        add(o, rod(0.12, 0.16), orange).rotation.x = Math.PI / 2
        group.add(o)
        return o
      })
      add(group, rod(0.3, 0.62), brass, 0.36, 1.3, 0).rotation.z = Math.PI / 2
      add(group, rod(0.24, 0.05), glow, 0.69, 1.3, 0).rotation.z = Math.PI / 2
      for (const [x, z] of [[-1.35, -0.35], [-1.35, 0.35], [-0.15, 0]]) add(group, rod(0.045, 0.72), steel, x, 0.36, z)
      const rays = Array.from({ length: 5 }, () => {
        const m = new T.MeshBasicMaterial({ color: "#ffa35c", transparent: true, toneMapped: false })
        const tri = new T.TorusGeometry(0.62, 0.028, 10, 3)
        const o = add(group, tri, m, 1, 1.3, 0)
        o.rotation.y = Math.PI / 2
        o.castShadow = false
        return { o, m }
      })
      return {
        group,
        run(t, dt) {
          reels.forEach((r) => (r.rotation.z -= Math.min(dt, 0.05) * 2.2))
          rays.forEach(({ o, m }, i) => {
            const u = (t * 0.55 + i / 5) % 1
            o.position.x = 0.75 + u * 1.75
            o.scale.setScalar(0.35 + u * 1.25)
            m.opacity = Math.sin(u * Math.PI)
          })
        },
      }
    },
    // Up one step at a time; no skipping to the flag.
    "elearning-platform"() {
      const group = new T.Group()
      const steps = Array.from({ length: 6 }, (_, i) => add(group, box(0.66, 0.4 + i * 0.42, 1.5, 0.06), i % 2 ? ivory : brass, -1.7 + i * 0.68, (0.4 + i * 0.42) / 2, 0))
      const top = steps[5].position
      add(group, rod(0.025, 1.0), steel, top.x + 0.15, 3.0, -0.4)
      const flag = add(group, box(0.52, 0.32, 0.03, 0.01), teal, top.x + 0.43, 3.32, -0.4)
      const climber = add(group, ball(0.24), orange)
      return {
        group,
        run(t) {
          const u = Math.min(5.999, (t % 7.4) * 1)
          const i = Math.min(5, Math.floor(u))
          const f = smooth(clamp((u - i - 0.35) / 0.5))
          const n = Math.min(5, i + 1)
          const X = (k: number) => -1.7 + k * 0.68
          const Y = (k: number) => 0.64 + k * 0.42
          climber.position.set(lerp(X(i), X(n), i < 5 ? f : 0), lerp(Y(i), Y(n), i < 5 ? f : 0) + (i < 5 ? Math.sin(f * Math.PI) * 0.42 : 0), 0.1)
          const done = smooth((u - 5) / 0.5)
          flag.scale.set(0.05 + done * 0.95, 1, 1)
          flag.position.x = top.x + 0.17 + 0.26 * (0.05 + done * 0.95)
        },
      }
    },
    // A long night of events, pressed into one page.
    "ai-event-reporting"() {
      const group = new T.Group()
      for (const s of [-1, 1]) add(group, rod(0.1, 3.1), steel, s * 1.45, 1.65, 0)
      add(group, box(3.4, 0.36, 1.5, 0.1), black, 0, 0.18, 0)
      add(group, box(3.4, 0.36, 1.2, 0.1), black, 0, 3.3, 0)
      const press = add(group, box(2.5, 0.34, 1.3, 0.08), orange)
      const shaft = add(group, rod(0.17, 1), steel)
      const R = random(21)
      const loose = Array.from({ length: 26 }, (_, i) => ({ o: add(group, box(0.34, 0.24, 0.34, 0.05), [ivory, brass, teal][i % 3]), x: (R() - 0.5) * 1.9, z: (R() - 0.5) * 0.85, y: 0.5 + Math.floor(i / 7) * 0.27, r: R() * 3 }))
      const page = add(group, box(1.5, 0.05, 1.05, 0.02), ivory, 0, 0.4, 0)
      return {
        group,
        run(t) {
          const u = t % 6
          const down = smooth((u - 1.1) / 0.45) * (1 - smooth((u - 2.3) / 0.9))
          const y = lerp(2.35, 0.62, down)
          press.position.y = y
          shaft.scale.y = 3.2 - y
          shaft.position.y = (3.2 + y) / 2
          const flat = u > 1.45 && u < 5.3
          const back = smooth((u - 5.3) / 0.6)
          for (const b of loose) {
            const s = flat ? 0.0001 : u < 1.45 ? 1 : back
            b.o.scale.setScalar(Math.max(0.0001, s))
            b.o.position.set(b.x, Math.min(b.y, y - 0.28) + (u < 1.45 ? 0 : (1 - back) * 1.2), b.z)
            b.o.rotation.y = b.r
          }
          page.scale.setScalar(flat ? 1 : 0.0001)
          page.position.z = smooth((u - 3.3) / 0.8) * 1.3
          page.position.y = 0.4 + smooth((u - 3.3) / 0.8) * 0.25
          page.rotation.x = smooth((u - 3.3) / 0.8) * 0.7
        },
      }
    },
  }

  /* --- the room --- */
  const table = new T.Group()
  scene.add(table)
  const disc = add(table, new T.CylinderGeometry(3.05, 3.15, 0.3, 120), M("#2a1c15", { roughness: 0.42, clearcoat: 0.6 }), 0, -0.15, 0)
  disc.castShadow = false
  const lip = add(table, new T.TorusGeometry(3.08, 0.035, 12, 160), brass, 0, -0.02, 0)
  lip.rotation.x = Math.PI / 2
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2
    add(table, box(0.03, 0.1, 0.03, 0.01), brass, Math.cos(a) * 3.13, -0.15, Math.sin(a) * 3.13).castShadow = false
  }
  const floor = new T.Mesh(new T.CircleGeometry(16, 64), M("#130d0a", { roughness: 0.75 }))
  floor.rotation.x = -Math.PI / 2
  floor.position.y = -0.32
  floor.receiveShadow = true
  scene.add(floor)
  scene.fog = new T.Fog("#0b0908", 13, 25)
  const spot = new T.SpotLight("#ffe3c4", 460, 24, 0.4, 0.55)
  spot.position.set(-3.5, 9.5, 5)
  spot.target.position.set(0, 1.1, 0)
  spot.castShadow = true
  spot.shadow.mapSize.set(2048, 2048)
  spot.shadow.radius = 5
  spot.shadow.normalBias = 0.03
  const back = new T.PointLight("#ff7a3a", 60, 14)
  back.position.set(4.6, 3.4, -4)
  scene.add(spot, spot.target, back)
  // dust in the beam
  const dust = new T.BufferGeometry()
  dust.setAttribute("position", new T.Float32BufferAttribute(Array.from({ length: 170 }, () => [(rnd() - 0.5) * 8, rnd() * 6, (rnd() - 0.5) * 6]).flat(), 3))
  const motes = new T.Points(dust, new T.PointsMaterial({ color: "#ffcf9e", size: 0.022, transparent: true, opacity: 0.55 }))
  scene.add(motes)

  const built = new Map<string, Machine>()
  const get = (k: string) => {
    let m = built.get(k)
    if (!m) {
      m = (make[k] ?? make["my-burn-journal"])()
      m.group.visible = false
      table.add(m.group)
      built.set(k, m)
    }
    return m
  }
  let now = state.show
  let on = get(now)
  on.group.visible = true
  let since = 0
  let swap = 1
  g.start((t, dt) => {
    if (state.show !== now && swap >= 0.5) {
      now = state.show
      swap = 0
    }
    // Sink, change, rise: the old prop leaves before the new one is seen.
    const before = swap
    swap = Math.min(1, swap + dt / 0.75)
    if (before < 0.5 && swap >= 0.5) {
      on.group.visible = false
      on = get(now)
      on.group.visible = true
      since = t
    }
    const out = swap < 0.5 ? smooth(swap * 2) : 1 - smooth((swap - 0.5) * 2)
    on.group.scale.setScalar(Math.max(0.0001, 1 - out))
    on.group.rotation.y = out * (swap < 0.5 ? 2.2 : -2.2)
    on.run(p.still ? 2.6 : t - since, dt)
    table.rotation.y = -0.42 + Math.sin(t * 0.22) * 0.34 + g.mouse.sx * 0.5
    motes.position.y = Math.sin(t * 0.2) * 0.3
    motes.rotation.y = t * 0.02
    const narrow = p.canvas.clientWidth < p.canvas.clientHeight * 0.9
    const D = narrow ? 14.5 : 11.6
    camera.position.set(0, 4.5 - g.mouse.sy * 0.9, D)
    camera.lookAt(0, 1.45, 0)
  })
  return () => {
    env.dispose()
    pmrem.dispose()
    ;[ivory, orange, brass, steel, black, teal, glow, glass].forEach((m) => m.dispose())
    g.dispose()
  }
}
export default props
