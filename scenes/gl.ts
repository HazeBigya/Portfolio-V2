import * as T from "three"
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js"
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js"
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js"
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js"
export { clamp, progress, smooth } from "../lib/shot"

/** What a scene gets from React, and what it gives back. */
export type SceneProps<S> = {
  canvas: HTMLCanvasElement
  /** The section the scene belongs to; its scroll position drives the scene. */
  root: HTMLElement
  /** Plain object React writes to and the scene reads each frame. */
  state: S
  emit: (name: string, value: string | number) => void
  /** Reduced motion: settle at once and only draw when something changes. */
  still: boolean
}
export type Mount<S = Record<string, never>> = (p: SceneProps<S>) => () => void

export const lerp = (a: number, b: number, k: number) => a + (b - a) * k
/** Same sequence every visit, so layouts never surprise. */
export const random = (seed = 4242) => () => (seed = (seed * 16807) % 2147483647) / 2147483647

type Options = {
  fov: number
  far?: number
  bg: string
  bloom: [strength: number, radius: number, threshold: number]
  /** Move the subject right on wide screens, up on tall ones (share of the canvas). */
  shift?: number
  lift?: number
}

/** Renderer, camera, bloom, resize, pointer, one paused-when-hidden loop, and clean-up. */
export function stage({ canvas, root, still }: SceneProps<never> | SceneProps<any>, o: Options) {
  const renderer = new T.WebGLRenderer({ canvas, powerPreference: "high-performance" })
  renderer.toneMapping = T.ACESFilmicToneMapping
  const scene = new T.Scene()
  scene.background = new T.Color(o.bg)
  const camera = new T.PerspectiveCamera(o.fov, 1, 0.1, o.far ?? 200)
  const composer = new EffectComposer(renderer, new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, samples: 4 }))
  const bloom = new UnrealBloomPass(new T.Vector2(1, 1), ...o.bloom)
  const out = new OutputPass()
  composer.addPass(new RenderPass(scene, camera))
  composer.addPass(bloom)
  composer.addPass(out)

  const mouse = { x: 0, y: 0, sx: 0, sy: 0, px: -999, py: -999 }
  let baseFov = o.fov
  let dirty = true
  const fit = () => {
    const w = canvas.clientWidth
    const h = canvas.clientHeight
    if (!w || !h) return
    const dpr = Math.min(devicePixelRatio, w < 800 ? 1.5 : 1.75)
    renderer.setPixelRatio(dpr)
    renderer.setSize(w, h, false)
    composer.setPixelRatio(dpr)
    composer.setSize(w, h)
    camera.aspect = w / h
    camera.fov = baseFov = w < h ? o.fov * 1.5 : o.fov
    if (w > 900 && o.shift) camera.setViewOffset(w, h, -w * o.shift, 0, w, h)
    else if (w <= 900 && o.lift) camera.setViewOffset(w, h, 0, h * o.lift, w, h)
    else camera.clearViewOffset()
    camera.updateProjectionMatrix()
    dirty = true
  }
  const sized = new ResizeObserver(fit)
  sized.observe(canvas)
  fit()

  const move = (e: PointerEvent) => {
    const b = canvas.getBoundingClientRect()
    mouse.px = e.clientX - b.left
    mouse.py = e.clientY - b.top
    if (still || e.pointerType !== "mouse") return
    mouse.x = (e.clientX / innerWidth) * 2 - 1
    mouse.y = 1 - (e.clientY / innerHeight) * 2
  }
  const wake = () => (dirty = true)
  addEventListener("pointermove", move, { passive: true })
  addEventListener("scroll", wake, { passive: true })
  canvas.addEventListener("wake", wake)

  let gone = false
  let raf = 0
  let last = 0
  let clock = 0
  let draw: (t: number, dt: number) => void = () => {}
  const tick = (now: number) => {
    raf = requestAnimationFrame(tick)
    // The first stamp can predate the observer, so never step backwards.
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000))
    last = now
    // Another section covers this one completely.
    if (root.hasAttribute("data-off") && !still) return
    if (still) {
      if (!dirty) return
      dirty = false
      draw(6, 10)
    } else {
      clock += dt
      const k = 1 - Math.exp(-dt * 4)
      mouse.sx = lerp(mouse.sx, mouse.x, k)
      mouse.sy = lerp(mouse.sy, mouse.y, k)
      draw(clock, dt)
    }
    composer.render()
  }
  const seen = new IntersectionObserver(([e]) => {
    cancelAnimationFrame(raf)
    if (e.isIntersecting) {
      last = performance.now()
      dirty = true
      raf = requestAnimationFrame(tick)
    }
  })

  return {
    renderer,
    scene,
    camera,
    mouse,
    fov: () => baseFov,
    dots: () => (renderer.getPixelRatio() * canvas.clientHeight) / 900,
    start(fn: (t: number, dt: number) => void) {
      draw = fn
      // Build the shaders off the main thread first, so arriving does not stutter.
      renderer.setRenderTarget(composer.renderTarget1)
      const ready = renderer.compileAsync(scene, camera)
      renderer.setRenderTarget(null)
      ready.catch(() => {}).then(() => gone || seen.observe(canvas))
    },
    wake,
    dispose() {
      gone = true
      cancelAnimationFrame(raf)
      seen.disconnect()
      sized.disconnect()
      removeEventListener("pointermove", move)
      removeEventListener("scroll", wake)
      canvas.removeEventListener("wake", wake)
      scene.traverse((x) => {
        const m = x as T.Mesh
        m.geometry?.dispose()
        const mats = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : []
        for (const k of mats) {
          ;(k as T.MeshBasicMaterial).map?.dispose()
          k.dispose()
        }
        if (x instanceof T.InstancedMesh) x.dispose()
      })
      bloom.dispose()
      out.dispose()
      composer.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
