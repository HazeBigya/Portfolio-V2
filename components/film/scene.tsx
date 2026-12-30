"use client"

import { useEffect, useRef, type MutableRefObject } from "react"
import type { Mount } from "../../scenes/gl"

/* Puts a WebGL scene in the page. It loads when its section is one screen away
 * and is thrown away again when it is far, so only a couple exist at a time.
 * The words around it never depend on it. */
export function Scene<S>({
  load,
  state,
  onEmit,
  className = "",
  skipWhenStill = false,
}: {
  load: () => Promise<{ default: Mount<S> }>
  state: MutableRefObject<S>
  onEmit?: (name: string, value: string | number) => void
  className?: string
  /** For scenes that are nothing but motion. */
  skipWhenStill?: boolean
}) {
  const box = useRef<HTMLDivElement>(null)
  const emit = useRef(onEmit)
  emit.current = onEmit

  useEffect(() => {
    const el = box.current!
    const root = el.closest<HTMLElement>("[data-film]") ?? el
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches
    if (still && skipWhenStill) return
    let stop: (() => void) | null = null
    let wanted = false
    const near = new IntersectionObserver(
      ([e]) => {
        wanted = e.isIntersecting
        if (!wanted) {
          stop?.()
          stop = null
          el.replaceChildren()
          return
        }
        load()
          .then(({ default: mount }) => {
            if (!wanted || stop) return
            const canvas = document.createElement("canvas")
            canvas.className = "film-canvas"
            el.replaceChildren(canvas)
            stop = mount({ canvas, root, state: state.current, still, emit: (n, v) => emit.current?.(n, v) })
          })
          .catch((e) => {
            // No WebGL: the section stands on its words.
            console.warn("Scene skipped:", e)
            el.replaceChildren()
          })
      },
      { rootMargin: "140% 0px" },
    )
    near.observe(root)
    return () => {
      wanted = false
      near.disconnect()
      stop?.()
      el.replaceChildren()
    }
  }, [load, state, skipWhenStill])

  return <div ref={box} aria-hidden="true" className={className} />
}

/** Tell a scene that only draws on change to draw again. */
export const wake = (el: Element | null) => el?.closest("[data-film]")?.querySelector("canvas")?.dispatchEvent(new Event("wake"))
