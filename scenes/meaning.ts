import * as T from "three"
import { lerp, progress, random, smooth, stage, type Mount } from "./gl"

/* 7,857 audience questions drift apart, gather into 69 meanings, then line up
 * as a ranked list. The two counts are from a real test session; how big each
 * group is, is not. */
const N = 7857
const GROUPS = 69

const meaning: Mount = (p) => {
  const { root, emit } = p
  const g = stage(p, { fov: 40, bg: "#0b0908", bloom: [0.55, 0.6, 0.25], shift: 0.19, lift: 0.17 })
  const { scene, camera } = g
  const rnd = random()
  const centres: T.Vector3[] = []
  const weight: number[] = []
  for (let i = 0; i < GROUPS; i++) {
    const y = 1 - ((i + 0.5) / GROUPS) * 2
    const a = i * 2.39996
    const r = Math.sqrt(1 - y * y)
    const R = 5.4 + rnd() * 3.4
    centres.push(new T.Vector3(Math.cos(a) * r * R * 1.25, y * R * 0.8, Math.sin(a) * r * R))
    weight.push(1 / Math.pow(i + 1.6, 0.82))
  }
  const total = weight.reduce((a, b) => a + b)
  const size = weight.map((w) => Math.max(4, Math.round((w / total) * N)))
  size[0] += N - size.reduce((a, b) => a + b)

  const loose = new Float32Array(N * 3)
  const grouped = new Float32Array(N * 3)
  const list = new Float32Array(N * 3)
  const colour = new Float32Array(N * 3)
  const group = new Float32Array(N)
  const palette = ["#ff7f3f", "#ffd166", "#7fc8ff", "#ff8fa0", "#7fe3c0", "#f6efe6"].map((c) => new T.Color(c))
  const onBall = () => {
    const a = rnd() * 6.283
    const z = rnd() * 2 - 1
    const q = Math.sqrt(1 - z * z)
    return [Math.cos(a) * q, z, Math.sin(a) * q]
  }
  for (let k = 0, i = 0; k < GROUPS; k++) {
    const r = 0.17 * Math.cbrt(size[k])
    const c = palette[k % 6]
    for (let j = 0; j < size[k]; j++, i++) {
      let [x, y, z] = onBall()
      let R = 9.5 * Math.cbrt(rnd())
      loose.set([x * R * 1.35, y * R * 0.8, z * R], i * 3)
      ;[x, y, z] = onBall()
      R = r * Math.cbrt(rnd())
      grouped.set([centres[k].x + x * R, centres[k].y + y * R, centres[k].z + z * R], i * 3)
      // the list: one bar for each meaning, longest first
      list.set([-3.1 + rnd() * Math.max(0.3, Math.pow(size[k] / size[0], 0.62) * 8), 4.1 - (k / (GROUPS - 1)) * 8.6 + (rnd() - 0.5) * 0.07, (rnd() - 0.5) * 0.1], i * 3)
      colour.set([c.r, c.g, c.b], i * 3)
      group[i] = k
    }
  }
  const geo = new T.BufferGeometry()
  for (const [name, data, n] of [["position", loose, 3], ["b", grouped, 3], ["d", list, 3], ["k", colour, 3], ["g", group, 1]] as const) geo.setAttribute(name, new T.BufferAttribute(data, n))
  geo.boundingSphere = new T.Sphere(new T.Vector3(), 99)
  const uniforms = { p: { value: 0 }, c: { value: 0 }, t: { value: 0 }, px: { value: 1 }, h: { value: -1 } }
  scene.add(
    new T.Points(
      geo,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        uniforms,
        vertexShader: `attribute vec3 b,d,k;attribute float g;uniform float p,c,t,px,h;varying vec3 q;
          mat2 rot(float a){return mat2(cos(a),-sin(a),sin(a),cos(a));}
          void main(){float r=fract(sin(dot(position.xy,vec2(12.9,78.2)))*43758.5);
            float u=clamp(p*1.5-r*.5,0.,1.);u=u*u*(3.-2.*u);float w=clamp(c*1.5-r*.5,0.,1.);w=w*w*(3.-2.*w);
            vec3 f=vec3(sin(t*.5+position.y*2.),cos(t*.43+position.x*2.),sin(t*.37+position.z*2.));
            vec3 m=mix(position+f*.3,b+f*.025,u);m.xz=rot(sin(u*3.1416)*1.1)*m.xz;
            m=mix(m,d+f*.006,w);m.z+=sin(w*3.1416)*(2.+r*3.);
            vec4 v=modelViewMatrix*vec4(m,1.);gl_Position=projectionMatrix*v;float on=step(abs(g-h),.5);
            gl_PointSize=px*(40.+on*20.-w*10.)/-v.z;q=mix(vec3(.95,.8,.66),k,u)*(1.-u*.05+on*1.1);q*=1.-w*.35;}`,
        fragmentShader: "varying vec3 q;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(q*smoothstep(.5,.1,d),1.);}",
      }),
    ),
  )

  const v = new T.Vector3()
  let eased = 0
  let count = ""
  let near = -2
  let beat = -1
  g.start((t, dt) => {
    eased = lerp(eased, progress(root), 1 - Math.exp(-dt * 4))
    const u = smooth((eased - 0.24) / 0.3)
    const c = smooth((eased - 0.72) / 0.2)
    uniforms.p.value = u
    uniforms.c.value = c
    uniforms.t.value = t
    uniforms.px.value = g.dots() * 1.35
    const n = Math.round(Math.exp(lerp(Math.log(N), Math.log(GROUPS), u))).toLocaleString("en")
    if (n !== count) emit("count", (count = n))
    const b = eased < 0.2 ? 0 : eased < 0.46 ? 1 : eased < 0.76 ? 2 : 3
    if (b !== beat) emit("beat", (beat = b))
    // The cloud turns; the list has to be read, so it faces the reader.
    const yaw = (Math.sin(t * 0.12) * 0.5 + g.mouse.sx * 0.35) * (1 - c * 0.8) - c * 0.22
    const D = lerp(lerp(25, 21, u), 17, c)
    camera.position.set(Math.sin(yaw) * D, lerp(3, 0.4, c) + g.mouse.sy * 3 * (1 - c * 0.7), Math.cos(yaw) * D)
    camera.lookAt(0, lerp(-0.4, 0, c), 0)
    camera.updateMatrixWorld()
    let hit = -1
    if (u > 0.95 && c < 0.05) {
      let best = 54
      const w = p.canvas.clientWidth
      const h = p.canvas.clientHeight
      centres.forEach((q, j) => {
        v.copy(q).project(camera)
        const d = Math.hypot((v.x * 0.5 + 0.5) * w - g.mouse.px, (0.5 - v.y * 0.5) * h - g.mouse.py)
        if (v.z < 1 && d < best) {
          best = d
          hit = j
        }
      })
    }
    uniforms.h.value = hit
    if (hit !== near) emit("hit", (near = hit))
  })
  return g.dispose
}
export default meaning
