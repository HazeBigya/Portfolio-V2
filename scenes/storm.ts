import * as T from "three"
import { clamp, random, stage, type Mount } from "./gl"

/* Up to 5,000 people join a live event in the same second. Every person is a point
 * with a place in the queue; the shader flies each one to a seat or turns them
 * away. The limits are the real ones from the presence case study. */
export type StormState = { people: number; mine: boolean; run: number }
const N = 5000
export const USUAL = 500

const storm: Mount<StormState> = (p) => {
  const { state, emit, still } = p
  const g = stage(p, { fov: 38, bg: "#0b0908", bloom: [0.55, 0.5, 0.25], shift: 0.19, lift: 0.1 })
  const { scene, camera } = g
  const rnd = random()
  const seat = new Float32Array(N * 3)
  const from = new Float32Array(N * 3)
  const queue = new Float32Array(N * 2)
  for (let ring = 0, i = 0; i < N; ring++) {
    const R = 5.2 + ring * 0.345
    const arc = Math.PI * 1.34
    const k = Math.floor((R * arc) / 0.185)
    for (let j = 0; j < k && i < N; j++) {
      if (j % Math.floor(k / 7) < 2 && ring % 14) continue // aisles
      const a = -arc / 2 + (arc * (j + 0.5)) / k + Math.PI / 2
      seat.set([Math.cos(a) * R, 0.2 + ring * 0.225, Math.sin(a) * R], i++ * 3)
    }
  }
  const order = Array.from({ length: N }, (_, i) => i).sort(() => rnd() - 0.5)
  for (let i = 0; i < N; i++) {
    const a = rnd() * 6.283
    const r = Math.sqrt(rnd())
    from.set([Math.cos(a) * r * 5, Math.sin(a) * r * 3.2 + 6, -26 - rnd() * 14], i * 3)
    queue.set([i, rnd()], order[i] * 2)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute("position", new T.BufferAttribute(seat, 3))
  geo.setAttribute("from", new T.BufferAttribute(from, 3))
  geo.setAttribute("q", new T.BufferAttribute(queue, 2))
  geo.boundingSphere = new T.Sphere(new T.Vector3(), 99)
  const uniforms = { t: { value: 0 }, n: { value: N }, cap: { value: USUAL }, px: { value: 1 }, time: { value: 0 } }
  const seats = new T.Points(
    geo,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms,
      vertexShader: "uniform float px;void main(){vec4 m=modelViewMatrix*vec4(position-vec3(0.,.08,0.),1.);gl_Position=projectionMatrix*m;gl_PointSize=px*50./-m.z;}",
      fragmentShader: "void main(){if(length(gl_PointCoord-.5)>.5)discard;gl_FragColor=vec4(.3,.25,.23,.85);}",
    }),
  )
  const people = new T.Points(
    geo,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms,
      vertexShader: `attribute vec3 from;attribute vec2 q;uniform float t,n,cap,px,time;varying vec3 col;varying float al;
        void main(){
          vec3 gate=vec3((q.y-.5)*3.4,2.6+fract(q.y*37.)*1.9,-9.);
          float go=clamp((t-.15-q.y*.5)/1.15,0.,1.),here=step(q.x,n-.5),ok=step(q.x,cap-.5),e=go*go*(3.-2.*go);
          vec3 p=mix(from,gate,e);col=mix(vec3(.45,.62,1.),vec3(1.),e);
          float a=clamp((t-1.3-q.y*.5)/(1.2+fract(q.y*91.)*.7),0.,1.);
          if(a>0.){
            if(ok>.5){float k=1.-pow(1.-a,3.);p=mix(gate,position,k);p.y+=sin(k*3.1416)*(2.2+q.y*2.5);
              float w=.5+.5*sin(position.x*.9+position.z*.5-time*2.2);
              col=mix(vec3(1.),mix(vec3(1.,.5,.2),vec3(1.,.8,.5),w),k)*(1.+.75*w*step(.99,k));}
            else{float f=t-1.3-q.y*.5;
              p=gate+vec3((q.y-.5)*7.*f,(fract(q.y*53.)*3.4)*f-4.6*f*f,-(1.+fract(q.y*17.)*4.)*f);p.y=max(p.y,-.4);col=vec3(1.,.16,.12);}
          }
          al=here*(ok>.5?1.:clamp(2.4-(t-1.3)*.55,.12,1.));
          vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=px*(a>=1.&&ok>.5?74.:52.)/-m.z;
        }`,
      fragmentShader: "varying vec3 col;varying float al;void main(){float k=smoothstep(.5,.12,length(gl_PointCoord-.5));gl_FragColor=vec4(col,k*al);}",
    }),
  )
  scene.add(people, seats)

  const floor = new T.Mesh(new T.CylinderGeometry(4.6, 4.6, 0.12, 96), new T.MeshStandardMaterial({ color: "#1d1512", roughness: 0.6 }))
  floor.position.set(0, -0.05, 0.3)
  const podium = new T.Mesh(new T.CylinderGeometry(2.1, 2.2, 0.35, 64), new T.MeshStandardMaterial({ color: "#3a2a22", roughness: 0.5 }))
  podium.position.set(0, 0.15, 0.2)
  const rim = new T.Mesh(new T.TorusGeometry(2.12, 0.03, 8, 96), new T.MeshBasicMaterial({ color: "#ff9a4d" }))
  rim.rotation.x = Math.PI / 2
  rim.position.set(0, 0.34, 0.2)
  const door = new T.MeshBasicMaterial({ color: "#8fb4ff" })
  const gate = new T.Mesh(new T.TorusGeometry(2.6, 0.028, 12, 120), door)
  gate.position.set(0, 3.5, -9)
  const cv = document.createElement("canvas")
  cv.width = 512
  cv.height = 160
  const x = cv.getContext("2d")!
  const map = new T.CanvasTexture(cv)
  const screen = new T.Mesh(new T.PlaneGeometry(4.8, 1.5), new T.MeshBasicMaterial({ map, side: T.DoubleSide }))
  screen.position.set(0, 2.2, -1.2)
  const lamp = new T.PointLight("#ff9a4d", 60, 16)
  lamp.position.set(0, 4, 1)
  scene.add(floor, podium, rim, gate, screen, lamp, new T.HemisphereLight("#ffcfa8", "#1a1020", 0.7))

  let run = -1
  let since = 0
  let last = ""
  g.start((t) => {
    if (state.run !== run) {
      run = state.run
      since = t
    }
    const u = still ? 6 : t - since
    uniforms.t.value = u
    uniforms.time.value = t
    uniforms.n.value = state.people
    uniforms.cap.value = state.mine ? 1e4 : USUAL
    uniforms.px.value = g.dots()
    const seated = state.mine ? state.people : Math.min(USUAL, state.people)
    const f = clamp((u - 1.9) / 1.6)
    const counts = `${Math.round(seated * f)},${Math.round((state.people - seated) * f)}`
    if (counts !== last) emit("counts", (last = counts))
    door.color.set(!state.mine && u > 1.3 && state.people > USUAL ? "#ff4238" : "#8fb4ff")
    x.fillStyle = "#120a06"
    x.fillRect(0, 0, 512, 160)
    for (let k = 0; k < 42; k++) {
      const h = Math.abs(Math.sin(t * 3 + k * 0.5) * Math.cos(t * 1.1 + k * 0.21)) * 120 + 6
      x.fillStyle = k % 6 ? "#e9d8c6" : "#ff7f3f"
      x.fillRect(10 + k * 12, 80 - h / 2, 6, h)
    }
    map.needsUpdate = true
    const y = Math.sin(t * 0.1) * 0.16 + g.mouse.sx * 0.3
    camera.position.set(Math.sin(y) * 17.5, 10.5 + g.mouse.sy * 1.5, Math.cos(y) * 18.5)
    camera.lookAt(0, 1.3, 2.4)
  })
  return g.dispose
}
export default storm
