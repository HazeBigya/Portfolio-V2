"use client"

import { useEffect } from "react"
import Lenis from "lenis"
import { clamp, CUT, goTo, progress, setScroller, smooth } from "../../lib/shot"

const ramp = (x: number, a: number, b: number) => smooth((x - a) / (b - a))

/* The editor of this film: dissolves one pinned section into the next, and
 * gives the mouse wheel some weight. Touch keeps its native scrolling. */
export function Cuts() {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const lenis = new Lenis({ autoRaf: true, lerp: 0.085, allowNestedScroll: true })
    setScroller({ scrollTo: (y) => lenis.scrollTo(y, { duration: 1.6, easing: smooth }) })

    const shots = [...document.querySelectorAll<HTMLElement>(".film-tall")].map((el) => {
      const next = el.nextElementSibling as HTMLElement | null
      return { el, stage: el.querySelector<HTMLElement>(".film-stage")!, cut: el.hasAttribute("data-cut"), next: next?.hasAttribute("data-cut") ? next : null, a: 1 }
    })
    let raf = 0
    const lay = () => {
      raf = 0
      const vh = innerHeight
      shots.forEach((s, i) => {
        const b = s.el.getBoundingClientRect()
        // a: how far it has come in. z: how far it has gone.
        const a = !i ? 1 : s.cut ? clamp(-b.top / (CUT * vh)) : clamp((vh - b.top) / vh)
        const z = s.next ? clamp(-s.next.getBoundingClientRect().top / (CUT * vh)) : clamp((vh - b.bottom) / vh)
        s.a = a
        const gone = b.top > vh || b.bottom < 0 || a === 0 || z === 1
        s.el.toggleAttribute("data-off", gone)
        if (gone && z !== 1 && a !== 0) return
        const st = s.stage.style
        st.setProperty("--in", String(smooth(a) * (s.next ? 1 : 1 - smooth(z))))
        // Words leave before the next ones arrive, so two texts never overlap.
        st.setProperty("--words", String((i ? ramp(a, 0.55, 0.95) : 1) * (1 - ramp(z, 0, 0.42))))
        st.setProperty("--push", String(1 + (1 - smooth(a)) * 0.07 + smooth(z) * 0.09))
        st.setProperty("--p", String(progress(s.el)))
        st.pointerEvents = a > 0.6 && z < 0.4 ? "auto" : "none"
      })
    }
    const ask = () => (raf ||= requestAnimationFrame(lay))
    lay()
    addEventListener("scroll", ask, { passive: true })
    addEventListener("resize", ask)

    // Tabbing into a section that is still see-through brings it on screen.
    const focus = (e: FocusEvent) => {
      const s = shots.find((x) => x.el.contains(e.target as Node))
      if (s?.el.id && (s.a < 0.95 || s.el.hasAttribute("data-off"))) goTo(s.el.id)
    }
    document.addEventListener("focusin", focus)
    if (location.hash) requestAnimationFrame(() => goTo(location.hash.slice(1)))

    // Fetch the scenes while nothing else happens, so none arrives mid-scroll.
    const idle = window.setTimeout(async () => {
      for (const get of [
        () => import("../../scenes/storm"),
        () => import("../../scenes/system"),
        () => import("../../scenes/meaning"),
        () => import("../../scenes/answer"),
        () => import("../../scenes/editor"),
        () => import("../../scenes/props"),
        () => import("../../scenes/strip"),
        () => import("../../scenes/globe"),
        () => import("../../scenes/circuit"),
      ])
        await get().catch(() => {})
    }, 2500)

    return () => {
      clearTimeout(idle)
      cancelAnimationFrame(raf)
      removeEventListener("scroll", ask)
      removeEventListener("resize", ask)
      document.removeEventListener("focusin", focus)
      setScroller(null)
      lenis.destroy()
    }
  }, [])
  return null
}
