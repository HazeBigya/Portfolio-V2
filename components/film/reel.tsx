"use client"

import { useEffect, useRef } from "react"
import type { Project } from "../../data/cv"
import { progress } from "../../lib/shot"

/* Projects on a turning drum; scrolling turns it. Each card is placed on its own
 * instead of nesting 3D contexts, so every browser agrees on what is in front. */
export function Reel({ projects, total }: { projects: Project[]; total: number }) {
  const root = useRef<HTMLElement>(null)
  const step = 360 / projects.length

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const el = root.current!
    const cards = [...el.querySelectorAll<HTMLElement>("li")]
    let raf = 0
    let turn = -1
    const place = () => {
      raf = 0
      const at = progress(el) * (cards.length - 1)
      // Rest a little on each project instead of sliding past all of them.
      const i = Math.floor(at)
      const f = Math.min(1, Math.max(0, (at - i - 0.2) / 0.6))
      const next = (i + f * f * (3 - 2 * f)) * step
      if (next === turn) return
      turn = next
      cards.forEach((c, n) => {
        const a = n * step - turn
        const front = Math.cos((a * Math.PI) / 180)
        c.style.setProperty("--a", `${a}deg`)
        c.style.setProperty("--dim", String(Math.max(0, Math.min(1, (front + 0.05) * 1.35))))
        c.style.zIndex = String(Math.round(front * 100) + 100)
        // Cards on the far side leave the tab order too, unless one has focus.
        c.style.visibility = front > 0.05 || c.contains(document.activeElement) ? "visible" : "hidden"
      })
    }
    const ask = () => (raf ||= requestAnimationFrame(place))
    place()
    addEventListener("scroll", ask, { passive: true })
    addEventListener("resize", ask)
    return () => {
      cancelAnimationFrame(raf)
      removeEventListener("scroll", ask)
      removeEventListener("resize", ask)
    }
  }, [step])

  return (
    <section ref={root} id="projects" className="film-tall reel">
      <div className="film-stage">
        <h2 className="film-title reel-title">Now showing</h2>
        <div className="reel-space">
          <ul className="reel-drum">
            {projects.map((p, i) => {
              const href = p.caseStudy ? `/case-studies/${p.caseStudy}` : p.href
              return (
                <li key={p.name} style={{ "--a": `${i * step}deg` } as React.CSSProperties}>
                  <a href={href} {...(p.caseStudy ? {} : { target: "_blank", rel: "noreferrer" })}>
                    <img src={p.imgDark ?? p.img} alt="" loading="lazy" decoding="async" />
                    <span className="reel-label">
                      <b>{p.name}</b>
                      <span>{p.desc}</span>
                    </span>
                  </a>
                </li>
              )
            })}
          </ul>
        </div>
        <a href="/projects" className="link reel-all">{`See all ${total} projects`}</a>
      </div>
    </section>
  )
}
