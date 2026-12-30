"use client"

import { useRef, useState } from "react"
import { BRANCHES, linked } from "../../data/skill-tree"
import type { CircuitState } from "../../scenes/circuit"
import { Scene, wake } from "./scene"

const load = () => import("../../scenes/circuit")
const LAST = BRANCHES.length + 1

const list = (xs: string[]) => (xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`)

export function Skills() {
  const root = useRef<HTMLElement>(null)
  const state = useRef<CircuitState>({ pick: "" })
  const [beat, setBeat] = useState(0)
  const [pick, setPick] = useState("")
  const hold = (name: string) => {
    state.current.pick = name
    wake(root.current)
  }
  return (
    <section ref={root} data-film data-cut id="skills" className="film-tall [--film:800vh]">
      <div className="film-stage">
        <Scene load={load} state={state} onEmit={(n, v) => (n === "beat" ? setBeat(+v) : setPick(String(v)))} className="film-fill" />
        <div className={`film-scrim ${beat === LAST ? "film-scrim-low" : ""}`} />
        <div className="film-words">
          <div className="beats">
            <div data-on={beat === 0}>
              <h2 className="film-title">No tool works alone</h2>
              <p className="film-text mt-5">This is everything I build with, wired the way I use it: six branches from one processor. Follow the copper.</p>
            </div>
            {BRANCHES.map((b, i) => (
              <div key={b.title} data-on={beat === i + 1}>
                <h3 className="film-title">{b.title}</h3>
                <p className="film-text mt-5">{b.text}</p>
                <ul className="mt-5 flex flex-wrap gap-x-4 gap-y-1.5 text-lg">
                  {b.tools.map((t) => (
                    <li key={t}>
                      <button
                        type="button"
                        className="tool"
                        data-on={pick === t}
                        onPointerEnter={() => hold(t)}
                        onPointerLeave={() => hold("")}
                        onFocus={() => hold(t)}
                        onBlur={() => hold("")}
                        aria-label={`${t}, works with ${list(linked(t))}`}
                      >
                        {t}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <div data-on={beat === LAST}>
              <h3 className="film-title">One system</h3>
              <p className="film-text mt-5">Knowing a tool is the easy part. The work is in the wires between them. Point at any chip to see what it works with.</p>
            </div>
          </div>
          <p aria-hidden="true" className="mt-5 min-h-[3.4em] text-lg text-brand-text">{beat > 0 && pick && linked(pick).length > 0 && `${pick} works with ${list(linked(pick))}.`}</p>
        </div>
      </div>
    </section>
  )
}

export function Credits({ groups, education }: { groups: { title: string; items: string[] }[]; education: string }) {
  const said = new Set(BRANCHES.flatMap((b) => b.tools))
  const rest = groups.map((g) => ({ title: g.title, items: g.items.filter((i) => !said.has(i) && said.add(i)) })).filter((g) => g.items.length)
  return (
    <section className="film-pad">
      <h2 className="text-center text-3xl">Also in the credits</h2>
      <dl className="credits">
        {rest.map((g) => (
          <div key={g.title}>
            <dt>{g.title}</dt>
            <dd>{g.items.join(", ")}</dd>
          </div>
        ))}
        <div id="education">
          <dt>Education</dt>
          <dd>{education}</dd>
        </div>
      </dl>
    </section>
  )
}
