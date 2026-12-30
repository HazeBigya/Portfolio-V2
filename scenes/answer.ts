import * as T from "three"
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js"
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js"
import { clamp, lerp, progress, random, smooth, stage, type Mount } from "./gl"

/* RAG, drawn as what it does: a pile of files goes in, is cut into pieces and
 * shelved; a question finds the few pieces that matter; they become one page. */
const KINDS = ["Transcript", "Slides", "Questions", "Poll results"] as const
const INK = "#241812"

function sheet(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const cv = document.createElement("canvas")
  cv.width = w
  cv.height = h
  const c = cv.getContext("2d")!
  c.fillStyle = "#f4eadc"
  c.fillRect(0, 0, w, h)
  draw(c)
  const map = new T.CanvasTexture(cv)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return map
}
const paper = (kind: number) =>
  sheet(300, 400, (c) => {
    c.fillStyle = INK
    c.font = "650 36px 'Onest Variable', system-ui, sans-serif"
    c.fillText(KINDS[kind], 26, 56)
    const bar = (x: number, y: number, w: number, h: number, colour: string) => {
      c.fillStyle = colour
      c.beginPath()
      c.roundRect(x, y, w, h, 6)
      c.fill()
    }
    if (kind === 0) for (let i = 0; i < 9; i++) bar(26, 90 + i * 31, [240, 214, 248, 180, 236, 222, 248, 200, 130][i], 13, "#b9a693")
    if (kind === 1) {
      bar(26, 90, 248, 150, "#ff7f3f")
      bar(26, 264, 210, 16, "#b9a693")
      bar(26, 296, 240, 16, "#b9a693")
      bar(26, 328, 150, 16, "#b9a693")
    }
    if (kind === 2) for (let i = 0; i < 4; i++) bar(i % 2 ? 70 : 26, 88 + i * 74, 204, 54, i % 2 ? "#2fae97" : "#d8c7b4")
    if (kind === 3) [210, 130, 246, 80].forEach((w, i) => bar(26, 96 + i * 70, w, 44, i === 2 ? "#ff7f3f" : "#cdbba8"))
  })
const page = () =>
  sheet(900, 1120, (c) => {
    const F = "'Onest Variable', system-ui, sans-serif"
    c.fillStyle = "#8d5a3a"
    c.font = `600 36px ${F}`
    c.fillText("Question", 70, 108)
    c.fillStyle = INK
    c.font = `700 53px ${F}`
    c.fillText("When does the new plan start,", 70, 184)
    c.fillText("and does my price change?", 70, 256)
    c.fillStyle = "#8d5a3a"
    c.font = `600 36px ${F}`
    c.fillText("Answer", 70, 376)
    c.fillStyle = INK
    c.font = `500 45px ${F}`
    ;["The new plan starts in March.", "Current customers keep their price", "for a year, and can switch at any", "time from the account page."].forEach((l, i) => c.fillText(l, 70, 450 + i * 74))
    c.fillStyle = "#8d5a3a"
    c.font = `600 36px ${F}`
    c.fillText("Where this comes from", 70, 834)
    ;["Transcript, minute 14", "Slide 9", "Poll 2"].forEach((l, i) => {
      const x = [70, 520, 700][i]
      c.font = `650 34px ${F}`
      const w = c.measureText(l).width + 44
      c.fillStyle = "#ff7f3f"
      c.beginPath()
      c.roundRect(x, 872, w, 70, 35)
      c.fill()
      c.fillStyle = "#1d0c02"
      c.fillText(l, x + 22, 918)
    })
  })

const answer: Mount = (p) => {
  const { root, emit } = p
  const g = stage(p, { fov: 32, bg: "#0b0908", bloom: [0.38, 0.6, 0.86], shift: 0.2, lift: 0.17 })
  const { scene, camera, renderer } = g
  const pmrem = new T.PMREMGenerator(renderer)
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
  scene.environment = env
  scene.environmentIntensity = 0.36
  const key = new T.DirectionalLight("#ffe6cc", 1.5)
  key.position.set(-5, 8, 9)
  const back = new T.PointLight("#ff7a3a", 60, 30)
  back.position.set(5, 5, -9)
  scene.add(key, back)
  const rnd = random(31)

  /* files */
  const maps = KINDS.map((_, i) => paper(i))
  const edge = new T.MeshPhysicalMaterial({ color: "#e6d8c6", roughness: 0.6 })
  const FILES = 22
  const files = Array.from({ length: FILES }, (_, i) => {
    const front = new T.MeshStandardMaterial({ map: maps[i % 4], roughness: 0.65 })
    const m = new T.Mesh(new T.BoxGeometry(1.35, 1.8, 0.05), [edge, edge, edge, edge, front, edge])
    const a = i * 2.39996
    const r = 1.7 + Math.sqrt(i / FILES) * 3.7
    m.position.set(0.7 + Math.cos(a) * r * 0.86, 1.1 + Math.sin(a) * r * 0.62, Math.sin(i * 5.1) * 1.8 - 0.4)
    scene.add(m)
    return { m, home: m.position.clone(), turn: (rnd() - 0.5) * 0.9, tilt: (rnd() - 0.5) * 0.35, d: ((i * 7) % FILES) / FILES }
  })

  /* the mouth everything goes through */
  const mouth = new T.Group()
  mouth.position.set(0, 1.3, 0)
  const brass = new T.MeshPhysicalMaterial({ color: "#d9a256", metalness: 1, roughness: 0.22 })
  const hot = new T.MeshBasicMaterial({ color: "#ff8a4a" })
  for (const [r, w, m] of [[1.6, 0.13, brass], [1.36, 0.035, hot], [1.86, 0.03, brass]] as const) {
    const ring = new T.Mesh(new T.TorusGeometry(r, w, 20, 120), m)
    ring.rotation.x = Math.PI / 2
    mouth.add(ring)
  }
  scene.add(mouth)

  /* shelves of pieces */
  const [NX, NY, NZ] = [9, 6, 5]
  const N = NX * NY * NZ
  const tiles = new T.InstancedMesh(new RoundedBoxGeometry(0.44, 0.3, 0.1, 2, 0.03), new T.MeshPhysicalMaterial({ roughness: 0.45, clearcoat: 0.4 }), N)
  tiles.frustumCulled = false
  scene.add(tiles)
  // The few that hold the answer, spread over the shelves, all near the front.
  const found = [[2, 4, 4], [6, 4, 4], [4, 2, 4], [7, 1, 4], [1, 1, 4], [4, 5, 4]].map(([x, y, z]) => x + y * NX + z * NX * NY)
  const slots = Array.from({ length: N }, (_, i) => {
    const x = i % NX
    const y = Math.floor(i / NX) % NY
    const z = Math.floor(i / (NX * NY))
    return { at: new T.Vector3((x - 4) * 0.54, (y - 2.5) * 0.42 - 0.75, (z - 2) * 0.46), d: rnd(), a: rnd() * 6.283, hit: found.indexOf(i) }
  })

  /* the question, and the page it gets back */
  const ask = new T.Mesh(new T.SphereGeometry(0.17, 24, 18), new T.MeshBasicMaterial({ color: "#ffffff" }))
  scene.add(ask)
  const beams = found.map(() => {
    const m = new T.Mesh(new T.CylinderGeometry(0.014, 0.014, 1, 8), new T.MeshBasicMaterial({ color: "#ffb27a", transparent: true, opacity: 0 }))
    scene.add(m)
    return m
  })
  const out = page()
  const reveal = { value: 0 }
  const paperMat = new T.MeshBasicMaterial({ map: out, color: "#c9c0b4" })
  paperMat.onBeforeCompile = (s) => {
    s.uniforms.reveal = reveal
    s.fragmentShader = s.fragmentShader
      .replace("void main() {", "uniform float reveal;\nvoid main() {")
      // The answer writes itself from the top down.
      .replace("#include <map_fragment>", "#include <map_fragment>\nfloat line=(1.-vMapUv.y)*1.02;diffuseColor.rgb=mix(vec3(.9,.82,.71),diffuseColor.rgb,smoothstep(line-.02,line+.02,reveal));")
  }
  const result = new T.Mesh(new T.BoxGeometry(4.3, 5.35, 0.06), [edge, edge, edge, edge, paperMat, edge])
  scene.add(result)

  const o = new T.Object3D()
  const c = new T.Color()
  const cream = new T.Color("#cdbca8")
  const fire = new T.Color("#ff7a33")
  const dim = new T.Color("#4a3a30")
  const v = new T.Vector3()
  const up = new T.Vector3(0, 1, 0)
  let eased = -1
  let beat = -1
  g.start((t, dt) => {
    const f = progress(root)
    eased = eased < 0 ? f : lerp(eased, f, 1 - Math.exp(-dt * 4))
    const b = eased < 0.17 ? 0 : eased < 0.43 ? 1 : eased < 0.66 ? 2 : 3
    if (b !== beat) emit("beat", (beat = b))
    const drop = (eased - 0.1) / 0.3
    const seek = smooth((eased - 0.44) / 0.14)
    const merge = smooth((eased - 0.63) / 0.15)

    for (const q of files) {
      const k = clamp((drop - q.d * 0.62) / 0.38)
      const go = smooth(k)
      // up over the mouth, then straight down through it
      const x = smooth(k / 0.62)
      const y = lerp(q.home.y + Math.sin(t * 0.6 + q.d * 9) * 0.12, 3.6, x) - smooth((k - 0.55) / 0.45) * 3
      q.m.position.set(lerp(q.home.x, 0, x), y, lerp(q.home.z, 0, x))
      q.m.rotation.set(q.tilt * (1 - x) - x * 0.1, q.turn * (1 - x) + go * 2.6, q.tilt * (1 - x))
      const s = 1 - smooth((k - 0.7) / 0.28)
      q.m.scale.setScalar(Math.max(0.0001, s * (1 - x * 0.25)))
      q.m.visible = s > 0.01
    }
    mouth.scale.setScalar(Math.max(0.0001, smooth((eased - 0.03) / 0.1) * (1 - smooth((eased - 0.42) / 0.08))))
    mouth.rotation.y = t * 0.4
    hot.color.set("#ff8a4a").multiplyScalar(1.1 + Math.sin(t * 8) * 0.15 * clamp(drop * 4))

    slots.forEach((q, i) => {
      const k = smooth((drop - 0.22 - q.d * 0.62) / 0.36)
      o.position.set(Math.cos(q.a) * 0.9 * (1 - k), 1, Math.sin(q.a) * 0.9 * (1 - k)).lerp(q.at, k)
      o.position.x += Math.sin(k * Math.PI) * Math.cos(q.a) * 0.8
      o.rotation.set((1 - k) * q.a, (1 - k) * 4, 0)
      let s = k
      if (q.hit >= 0) {
        // out of the shelf, then together where the page will be
        const n = q.hit
        v.set(((n % 2) - 0.5) * 2.1, 1.4 - Math.floor(n / 2) * 1.5, 1.7)
        o.position.lerp(v, smooth(merge * 1.5))
        o.position.z += seek * 0.35 * (1 - merge)
        s *= 1 + seek * 0.35 + smooth(merge * 1.5) * 2.2
        s *= 1 - smooth((merge - 0.72) / 0.25)
      } else {
        o.position.z -= merge * 3.5
        s *= 1 - merge * 0.25
      }
      o.scale.setScalar(Math.max(0.0001, s))
      o.updateMatrix()
      tiles.setMatrixAt(i, o.matrix)
      c.copy(cream).lerp(dim, seek * 0.75)
      if (q.hit >= 0) c.copy(cream).lerp(fire, seek)
      tiles.setColorAt(i, c)
    })
    tiles.instanceMatrix.needsUpdate = true
    tiles.instanceColor!.needsUpdate = true

    const come = smooth((eased - 0.4) / 0.1)
    ask.position.set(lerp(6, 0.2, come) + Math.sin(t * 1.4) * 0.05, lerp(4, 0.4, come), lerp(4, 2.7, come))
    ask.scale.setScalar(Math.max(0.0001, come * (1 - merge)))
    beams.forEach((m, i) => {
      v.copy(slots[found[i]].at)
      v.z += 0.4
      const to = v.sub(ask.position)
      const len = to.length()
      m.position.copy(ask.position).addScaledVector(to, 0.5)
      m.scale.set(1, len, 1)
      m.quaternion.setFromUnitVectors(up, to.normalize())
      m.material.opacity = seek * (1 - smooth(merge * 3)) * (0.55 + 0.35 * Math.sin(t * 5 + i))
    })

    const born = smooth((merge - 0.45) / 0.55)
    result.visible = born > 0.001
    result.position.set(0, -0.15 + Math.sin(t * 0.7) * 0.05, 1.6)
    result.scale.set(Math.max(0.0001, 0.6 + born * 0.4), Math.max(0.0001, born), 1)
    result.rotation.set(0, -0.16 + g.mouse.sx * 0.16 + Math.sin(t * 0.4) * 0.03, 0)
    reveal.value = smooth((eased - 0.74) / 0.18) * 1.1

    const narrow = p.canvas.clientWidth < 900
    const yaw = lerp(-0.12, 0.14, eased) + g.mouse.sx * 0.12 + Math.sin(t * 0.22) * 0.03
    const D = lerp(narrow ? 17 : 14.6, narrow ? 15.5 : 13.6, merge)
    camera.position.set(Math.sin(yaw) * D, lerp(2.4, 0.5, merge) - g.mouse.sy * 0.6, Math.cos(yaw) * D)
    camera.lookAt(0, lerp(lerp(0.9, -0.3, smooth((eased - 0.34) / 0.12)), 0, merge), 0)
  })
  return () => {
    env.dispose()
    pmrem.dispose()
    maps.forEach((m) => m.dispose())
    out.dispose()
    g.dispose()
  }
}
export default answer
