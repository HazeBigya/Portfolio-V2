"use client"

import { useRef, useState } from "react"
import type { ExperienceItem } from "../../data/cv"
import type { StripState } from "../../scenes/strip"
import { Scene } from "./scene"

const load = () => import("../../scenes/strip")

/** The years without the place, for the film frame. */
const years = (period: string) => period.split(" · ")[0].replace(" – ", " to ")

function Role({ it, big = false }: { it: ExperienceItem; big?: boolean }) {
  const first = big ? it.highlights.slice(0, 3) : []
  const rest = big ? it.highlights.slice(3) : it.highlights
  return (
    <>
      {big && first.length > 0 && (
        <ul className="mt-5 list-disc space-y-2 pl-5 marker:text-brand">
          {first.map((h, i) => <li key={h} className={i ? "max-lg:hidden" : ""}>{h}</li>)}
        </ul>
      )}
      <details className="more mt-4">
        <summary>{big && rest.length ? "Everything else I did there" : "What I did there"}</summary>
        {it.highlights.length > 0 && (
          <ul className="mt-3 list-disc space-y-2 pl-5 marker:text-brand">
            {/* Phones have room for one line up front; the others move in here. */}
            {first.slice(1).map((h) => <li key={h} className="lg:hidden">{h}</li>)}
            {rest.map((h) => <li key={h}>{h}</li>)}
          </ul>
        )}
        {it.tech && <p className="mt-4 text-muted-foreground">{it.tech.join(", ")}</p>}
      </details>
    </>
  )
}

export function Career({ main, others }: { main: (ExperienceItem & { img?: string })[]; others: ExperienceItem[] }) {
  const state = useRef<StripState>({ frames: main.map((m) => ({ img: m.img, title: m.company, years: years(m.period) })) })
  const [frame, setFrame] = useState(0)
  return (
    <>
      <section data-film id="experience" className="film-tall" style={{ "--film": `${main.length * 60}vh` } as React.CSSProperties}>
        <div className="film-stage">
          <Scene load={load} state={state} onEmit={(_, v) => setFrame(+v)} className="film-fill" />
          <div className="film-scrim film-scrim-side" />
          <h2 className="film-title career-title">The story so far</h2>
          <div className="beats career-words">
            {main.map((it, i) => (
              <article key={it.company} data-on={i === frame}>
                <h3 className="text-[1.65rem] font-semibold leading-tight tracking-tight">{it.role}</h3>
                <p className="mt-1 text-brand-text">
                  {it.href ? <a href={it.href} target="_blank" rel="noreferrer" className="link">{it.company}</a> : it.company}, {it.period.replace(" · ", ", ").replace(" – ", " to ")}
                </p>
                {it.note && <p className="mt-1 text-foreground/75">{it.note}</p>}
                <Role it={it} big />
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="film-pad !pt-10">
        <h2 className="text-2xl font-semibold tracking-tight">Also on the reel</h2>
        <div className="mt-8 grid gap-x-12 gap-y-9 md:grid-cols-2">
          {others.map((it) => (
            <article key={it.company + it.role}>
              <h3 className="text-xl font-semibold">{it.company}</h3>
              <p className="mt-1 text-muted-foreground">{it.role}, {it.period.replace(" · ", ", ").replace(" – ", " to ")}</p>
              <Role it={it} />
            </article>
          ))}
        </div>
      </section>
    </>
  )
}
