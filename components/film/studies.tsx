"use client"

import { useEffect, useRef, useState } from "react"
import { ArrowRight } from "lucide-react"
import type { PropsState } from "../../scenes/props"
import { Scene, wake } from "./scene"

const load = () => import("../../scenes/props")

export function Studies({ items }: { items: { slug: string; title: string; tagline: string }[] }) {
  const root = useRef<HTMLElement>(null)
  const state = useRef<PropsState>({ show: items[0].slug })
  const [on, setOn] = useState(items[0].slug)

  const show = (slug: string) => {
    if (state.current.show === slug) return
    state.current.show = slug
    setOn(slug)
    wake(root.current)
  }

  // The title in the middle takes the stage. On phones the stage fills the top
  // half, so there it is the middle of the lower half.
  useEffect(() => {
    const line = matchMedia("(max-width: 899px)").matches ? "-74% 0px -22% 0px" : "-48% 0px -48% 0px"
    const seen = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && show((e.target as HTMLElement).dataset.slug!)), { rootMargin: line })
    root.current!.querySelectorAll("[data-slug]").forEach((el) => seen.observe(el))
    return () => seen.disconnect()
  }, [])

  return (
    <section ref={root} data-film id="case-studies" className="studies">
      <div className="studies-stage">
        <Scene load={load} state={state} className="film-fill" />
      </div>
      <div className="studies-list">
        <h2 className="film-title">How I think</h2>
        <p className="film-text mt-5 max-w-[40ch]">Case studies: the problem, the options I turned down, the choice I made and what it changed.</p>
        <ul className="mt-14">
          {items.map((c) => (
            <li key={c.slug} data-slug={c.slug} data-on={on === c.slug}>
              <a href={`/case-studies/${c.slug}`} onPointerEnter={() => show(c.slug)} onFocus={() => show(c.slug)}>
                <h3>{c.title}</h3>
                <p>{c.tagline}</p>
                <span>
                  Read it <ArrowRight className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
