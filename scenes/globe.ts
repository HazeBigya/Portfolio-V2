import * as T from "three"
import { lerp, random, smooth, stage, type Mount } from "./gl"

/* The distance between the visitor and a desk in Kathmandu. */
export type GlobeState = { lat: number; lon: number }
const HOME = [27.7, 85.3] as const
const on = (lat: number, lon: number, r = 1) => {
  const a = (lat * Math.PI) / 180
  const b = (lon * Math.PI) / 180
  return new T.Vector3(Math.cos(a) * Math.cos(b) * r, Math.sin(a) * r, -Math.cos(a) * Math.sin(b) * r)
}

const globe: Mount<GlobeState> = (p) => {
  const { state } = p
  const g = stage(p, { fov: 30, bg: "#0b0908", bloom: [0.45, 0.7, 0.35], shift: 0.2, lift: 0.27 })
  const { scene, camera } = g
  const world = new T.Group()
  scene.add(world)
  const sun = new T.Vector3(-0.6, 0.45, 0.75).normalize()
  const vertexShader = "varying vec3 n,v;void main(){n=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);v=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}"
  world.add(
    new T.Mesh(
      new T.SphereGeometry(1, 96, 64),
      new T.ShaderMaterial({
        uniforms: { sun: { value: sun } },
        vertexShader,
        fragmentShader: `uniform vec3 sun;varying vec3 n,v;void main(){float d=smoothstep(-.25,.9,dot(n,sun)),f=pow(clamp(1.-dot(n,v),0.,1.),3.2);
          vec3 h=normalize(sun+v);float s=pow(clamp(dot(n,h),0.,1.),60.)*.35;
          gl_FragColor=vec4(mix(vec3(.02,.014,.012),vec3(.13,.07,.045),d)+vec3(1.,.5,.24)*f*(.2+d*.9)+vec3(1.,.85,.7)*s,1.);}`,
      }),
    ),
  )
  scene.add(
    new T.Mesh(
      new T.SphereGeometry(1.16, 96, 64),
      new T.ShaderMaterial({
        side: T.BackSide,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        uniforms: { sun: { value: sun } },
        vertexShader,
        fragmentShader: "uniform vec3 sun;varying vec3 n,v;void main(){float f=pow(clamp(-dot(n,v),0.,1.)*1.9,4.2);gl_FragColor=vec4(vec3(1.,.42,.17)*f*(.22+.8*smoothstep(-.5,.8,dot(n,sun))),1.);}",
      }),
    ),
  )
  let gone = false
  fetch("/globe.bin")
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
    .then((buf) => {
      if (gone) return
      const land = new Int16Array(buf)
      const dots = new T.InstancedMesh(
        new T.CircleGeometry(0.0092, 6),
        new T.ShaderMaterial({
          uniforms: { sun: { value: sun } },
          vertexShader: "varying float d;uniform vec3 sun;void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);d=dot(normalize(w.xyz),sun);gl_Position=projectionMatrix*viewMatrix*w;}",
          fragmentShader: "varying float d;void main(){gl_FragColor=vec4(mix(vec3(.42,.2,.1),vec3(1.,.87,.74),smoothstep(-.3,.5,d)),1.);}",
        }),
        land.length / 3,
      )
      const o = new T.Object3D()
      for (let i = 0; i < land.length; i += 3) {
        o.position.set(land[i], land[i + 1], land[i + 2]).multiplyScalar(1.003 / 32767)
        o.lookAt(o.position.x * 2, o.position.y * 2, o.position.z * 2)
        o.updateMatrix()
        dots.setMatrixAt(i / 3, o.matrix)
      }
      world.add(dots)
      g.wake()
    })
    .catch(() => {})
  const rnd = random()
  const stars = new T.BufferGeometry()
  stars.setAttribute("position", new T.Float32BufferAttribute(Array.from({ length: 700 }, () => new T.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize().multiplyScalar(40).toArray()).flat(), 3))
  scene.add(new T.Points(stars, new T.PointsMaterial({ size: 0.06, color: "#a08a78" })))
  const pin = (c: string) => {
    const m = new T.Mesh(new T.SphereGeometry(0.014, 16, 12), new T.MeshBasicMaterial({ color: c }))
    world.add(m)
    return m
  }
  const desk = pin("#ff7f3f")
  const you = pin("#ffffff")
  desk.position.copy(on(...HOME, 1.004))
  const line = new T.ShaderMaterial({
    uniforms: { g: { value: 0 }, s: { value: 0 }, t: { value: 0 } },
    vertexShader: "varying float x;void main(){x=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: "varying float x;uniform float g,s,t;void main(){if(x>g||x<s)discard;float p=pow(fract(x*1.5-t*.55),9.)+pow(fract(-x*1.5-t*.55),9.);gl_FragColor=vec4(mix(vec3(1.,.5,.2),vec3(1.),p)*(.75+p*2.4),1.);}",
  })
  const arc = new T.Mesh(new T.BufferGeometry(), line)
  world.add(arc)
  const old = new T.Mesh(new T.BufferGeometry(), line.clone())
  world.add(old)

  const want = new T.Quaternion()
  let key = ""
  let grow = 0
  const aim = () => {
    const a = on(...HOME)
    const b = on(state.lat, state.lon)
    const angle = a.angleTo(b)
    const pts = Array.from({ length: 81 }, (_, i) => {
      const u = i / 80
      return a
        .clone()
        .multiplyScalar(Math.sin((1 - u) * angle) / Math.sin(angle))
        .addScaledVector(b, Math.sin(u * angle) / Math.sin(angle))
        .normalize()
        .multiplyScalar(1.004 + Math.sin(u * Math.PI) * 0.2 * Math.min(1.5, angle))
    })
    old.geometry.dispose()
    old.geometry = arc.geometry
    old.material.uniforms.g.value = line.uniforms.g.value
    arc.geometry = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 160, 0.0045, 8)
    you.position.copy(b).multiplyScalar(1.004)
    grow = 0
    want.setFromUnitVectors(a.add(b).normalize(), new T.Vector3(0, 0.12, 1).normalize())
    const up = new T.Vector3(0, 1, 0).applyQuaternion(want)
    want.premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), Math.atan2(up.x, up.y) * 0.85))
  }
  const e = new T.Euler()
  const q = new T.Quaternion()
  g.start((t, dt) => {
    const k = `${state.lat},${state.lon}`
    if (k !== key) {
      const first = !key
      key = k
      aim()
      if (first) world.quaternion.copy(want)
    }
    grow = Math.min(1.01, grow + dt * 0.95)
    line.uniforms.g.value = smooth(grow) * 1.01
    line.uniforms.t.value = old.material.uniforms.t.value = t
    old.material.uniforms.s.value = smooth(grow * 1.8) * 1.02
    e.set(-g.mouse.sy * 0.12, g.mouse.sx * 0.25 + Math.sin(t * 0.15) * 0.05, 0)
    world.quaternion.slerp(q.setFromEuler(e).multiply(want), 1 - Math.exp(-dt * 2.9))
    desk.scale.setScalar(lerp(1, 1.25, Math.sin(t * 4) * 0.5 + 0.5))
    camera.position.set(0, 0, 5.3)
    camera.lookAt(0, 0, 0)
  })
  return () => {
    gone = true
    g.dispose()
  }
}
export default globe
