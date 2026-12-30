import * as T from "three"
import type { Mount } from "./gl"
import { paint } from "./stills"

/* A tiny video editor: three clips, two transitions, one shader. */
export const CLIP = 4
export const TOTAL = CLIP * 3
const CUT = 1.5
export type EditorState = { time: number; playing: boolean; kinds: [number, number]; fix: boolean }

const editor: Mount<EditorState> = ({ canvas, state, emit, still }) => {
  const r = new T.WebGLRenderer({ canvas })
  r.outputColorSpace = T.LinearSRGBColorSpace
  const tex = [0, 1, 2].map((i) => {
    const t = new T.CanvasTexture(paint(i))
    t.generateMipmaps = false
    t.minFilter = T.LinearFilter
    return t
  })
  const m = new T.ShaderMaterial({
    depthTest: false,
    uniforms: { a: { value: tex[0] }, b: { value: tex[1] }, f: { value: 0 }, k: { value: 0 }, za: { value: 0 }, zb: { value: 0 }, fix: { value: 0 }, asp: { value: 1.77 } },
    vertexShader: "varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `varying vec2 u;uniform sampler2D a,b;uniform float f,k,za,zb,fix,asp;
      vec2 fit(vec2 p,float z){vec2 q=(p-.5)/(1.05+z*.12);q*=asp>1.7778?vec2(1.,1.7778/asp):vec2(asp/1.7778,1.);return q+.5+vec2(z-.5,.2*z-.1)*.05;}
      vec3 A(vec2 p){return texture2D(a,fit(p,za)).rgb;}vec3 B(vec2 p){return texture2D(b,fit(p,zb)).rgb;}
      void main(){vec3 c;float e=f*f*(3.-2.*f);
        if(k<.5)c=mix(A(u),B(u),e);
        else if(k<1.5){float d=dot(u-.5,normalize(vec2(1.,-.35)))+.5,w=smoothstep(e*1.5-.25,e*1.5-.32,d);c=mix(A(u),B(u),w)+vec3(1.,.8,.55)*.5*smoothstep(.05,0.,abs(d-(e*1.5-.285)))*step(.001,f);}
        else if(k<2.5){float h=sin(f*3.1416),n=sin(u.y*5.+f*7.)*.5+sin(u.x*3.-f*4.)*.5;c=mix(A(u),B(u),smoothstep(.4,.6,f));c+=vec3(1.,.42,.12)*h*smoothstep(-.4,1.1,n+u.x)*1.15+vec3(1.,.85,.6)*pow(h,5.)*.55;}
        else{vec3 s=vec3(0.);float z=sin(f*3.1416);for(int i=0;i<14;i++){float t=float(i)/13.;vec2 p=(u-.5)*(1.-z*.55*t)+.5;s+=mix(A(p),B(p),smoothstep(.35,.65,f));}c=s/14.;}
        float l=dot(c,vec3(.3,.59,.11));vec3 old=(mix(vec3(l),c,.45)*.66+.17)*vec3(1.08,.99,.8);
        c=mix(old,mix(vec3(l),c,1.12)*1.04-.015,fix);float v=1.-dot(u-.5,u-.5)*.55;gl_FragColor=vec4(c*v,1.);}`,
  })
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), m)
  quad.frustumCulled = false
  const scene = new T.Scene().add(quad)
  const cam = new T.Camera()
  const fit = () => {
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (!w || !h) return
    r.setPixelRatio(Math.min(devicePixelRatio, 1.75))
    r.setSize(w, h, false)
    m.uniforms.asp.value = w / h
  }
  const sized = new ResizeObserver(fit)
  sized.observe(canvas)
  fit()
  let raf = 0
  let last = 0
  let told = -1
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick)
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
    last = now
    if (state.playing) state.time = (state.time + dt) % TOTAL
    const t = Math.min(TOTAL - 0.001, state.time)
    // The transition straddles each cut.
    const cut = t < TOTAL / 2 ? 0 : 1
    const f = Math.min(1, Math.max(0, (t - (CLIP * (cut + 1) - CUT / 2)) / CUT))
    const u = m.uniforms
    u.a.value = tex[cut]
    u.b.value = tex[cut + 1]
    u.f.value = f
    u.k.value = state.kinds[cut]
    u.za.value = (t - CLIP * cut) / CLIP
    u.zb.value = (t - CLIP * (cut + 1)) / CLIP
    u.fix.value += ((state.fix ? 1 : 0) - u.fix.value) * (still ? 1 : 1 - Math.exp(-dt * 5))
    r.render(scene, cam)
    if (Math.abs(t - told) > 0.03) emit("time", (told = t))
  }
  const seen = new IntersectionObserver(([e]) => {
    cancelAnimationFrame(raf)
    if (e.isIntersecting) {
      last = performance.now()
      raf = requestAnimationFrame(tick)
    }
  })
  seen.observe(canvas)
  return () => {
    cancelAnimationFrame(raf)
    seen.disconnect()
    sized.disconnect()
    tex.forEach((t) => t.dispose())
    quad.geometry.dispose()
    m.dispose()
    r.dispose()
    r.forceContextLoss()
  }
}
export default editor
