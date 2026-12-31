"use client"

import { useRef, useState } from "react"
import { PROFILE } from "../../data/cv"
import { goTo } from "../../lib/shot"
import { Scene } from "./scene"

const load = () => import("../../scenes/tunnel")

const BEATS = [
  ["I am Bigya. I build software that has to work live.", "Senior engineer in Kathmandu, eight years in. I work across the full stack, AWS and AI. Scroll, and ride through how I got here."],
  ["It started with parcels and invoices.", "At Upaya I built the accounting system that businesses kept their books in, and a delivery platform that followed every rider by GPS. On-time delivery went up 40%."],
  ["Then I had a team.", "At Swivt I led five to eight engineers. We built shops, booking systems and an online school, and I brought in code review and automated releases."],
  ["Then the room was live.", "Four years at Nova, more than 50 live productions: video, questions, polls and slides, in sync on every screen. I went on to own the whole AI platform."],
  ["How I work.", "I look for what breaks first, and test it before a crowd does. I let the database decide the truth, and keep the moving parts few. I lead, and I still write the code."],
  ["Now I build for families.", "At Memories Labs I work on the editors people use to remember someone, and I protect the photos and videos inside. Here is the work."],
]

export function Opener() {
  const state = useRef({})
  const [beat, setBeat] = useState(0)
  const [year, setYear] = useState(2018)
  return (
    <section data-film data-hold id="top" className="film-tall [--film:380vh] motion-reduce:h-auto">
      <div className="film-stage motion-reduce:h-auto">
        <Scene load={load} state={state} skipWhenStill onEmit={(n, v) => (n === "beat" ? setBeat(+v) : setYear(+v))} className="film-fill" />
        <div className="film-scrim" />
        <div className="beats film-words">
          {BEATS.map(([title, text], i) => {
            const H = i ? "h2" : "h1"
            return (
              <div key={title} data-on={i === beat}>
                <H className="film-title">{title}</H>
                <p className="film-text mt-5">{text}</p>
                {i === 0 && (
                  <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 text-lg">
                    <a
                      href="#experience"
                      className="btn btn-brand"
                      onClick={(e) => {
                        e.preventDefault()
                        goTo("experience")
                        history.replaceState(null, "", "#experience")
                      }}
                    >
                      See my experience
                    </a>
                    <a href={PROFILE.resumeUrl} download className="link">Download CV</a>
                  </div>
                )}
              </div>
            )
          })}
        </div>
        <p aria-hidden="true" className="film-clock motion-reduce:hidden">{year}</p>
      </div>
    </section>
  )
}

/** A sentence that lights up word by word as it is scrolled past. */
export function Creed({ text }: { text: string }) {
  const words = text.split(" ")
  return (
    <section data-cut data-hold className="film-tall creed [--film:280vh]">
      <div className="film-stage">
        <p>
          {words.map((w, i) => (
            <span key={i} style={{ "--i": i / words.length } as React.CSSProperties}>
              {w}{" "}
            </span>
          ))}
        </p>
      </div>
    </section>
  )
}
