"use client"

import { useEffect, useRef, useState } from "react"
import { Pause, Play } from "lucide-react"
import type { EditorState } from "../../scenes/editor"
import { paint, PLACES } from "../../scenes/stills"
import { Scene } from "./scene"

const load = () => import("../../scenes/editor")
const TOTAL = 12
const KINDS = ["Dissolve", "Wipe", "Light leak", "Zoom"]

/* Memories: a small, working video editor. Not the product, the same ideas. */
export function CuttingRoom() {
  const state = useRef<EditorState>({ time: 0, playing: true, kinds: [2, 1], fix: true })
  const [, draw] = useState(0)
  const [time, setTime] = useState(0)
  const [thumbs, setThumbs] = useState<string[]>([])
  const track = useRef<HTMLDivElement>(null)
  const box = useRef<HTMLElement>(null)
  const s = state.current

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      state.current.playing = false
      state.current.time = 4.1
      draw((n) => n + 1)
    }
    const near = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        near.disconnect()
        setThumbs(PLACES.map((_, i) => paint(i, 320, 180).toDataURL("image/jpeg", 0.8)))
      },
      { rootMargin: "80% 0px" },
    )
    near.observe(box.current!)
    return () => near.disconnect()
  }, [])

  const set = (patch: Partial<EditorState>) => {
    Object.assign(state.current, patch)
    draw((n) => n + 1)
  }
  const seek = (t: number) => {
    set({ time: Math.min(TOTAL - 0.01, Math.max(0, t)), playing: false })
    setTime(state.current.time)
  }
  const drag = (e: React.PointerEvent) => {
    const b = track.current!.getBoundingClientRect()
    seek(((e.clientX - b.left) / b.width) * TOTAL)
  }
  return (
    <section ref={box} data-film id="editor" className="film-pad">
      <h2 className="film-title max-w-[13em]">Every family has a story to cut together</h2>
      <p className="film-text mt-5 max-w-[56ch]">
        At Memories Labs I work on the editors families use to make a video tribute: transitions, audio, automatic photo correction and print-ready export. Here is the idea in miniature. Drag it, break it, change the cuts.
      </p>
      <div className="mt-10 overflow-hidden rounded-[22px] bg-surface p-2.5 sm:p-3.5">
        <div className="relative aspect-video overflow-hidden rounded-[14px] bg-black lg:aspect-[21/10]">
          <Scene load={load} state={state} onEmit={(_, v) => setTime(+v)} className="film-fill" />
        </div>
        <div className="flex flex-wrap items-center gap-3 px-1 py-3.5">
          <button type="button" onClick={() => set({ playing: !s.playing })} aria-label={s.playing ? "Pause" : "Play"} className="grid h-11 w-11 place-items-center rounded-full bg-brand text-brand-foreground transition-transform active:scale-95">
            {s.playing ? <Pause className="h-5 w-5" fill="currentColor" strokeWidth={0} /> : <Play className="ml-0.5 h-5 w-5" fill="currentColor" strokeWidth={0} />}
          </button>
          <span className="w-24 tabular-nums text-foreground/80">0:{String(Math.floor(time)).padStart(2, "0")} / 0:12</span>
          <button type="button" role="switch" aria-checked={s.fix} onClick={() => set({ fix: !s.fix })} className="choice ml-auto" data-on={s.fix}>
            Photo correction {s.fix ? "on" : "off"}
          </button>
        </div>
        <div
          ref={track}
          role="slider"
          tabIndex={0}
          aria-label="Playhead"
          aria-valuemin={0}
          aria-valuemax={TOTAL}
          aria-valuenow={Math.round(time)}
          aria-valuetext={`${Math.floor(time)} seconds, ${PLACES[Math.min(2, Math.floor(time / 4))]}`}
          onKeyDown={(e) => {
            const by = { ArrowRight: 0.25, ArrowLeft: -0.25 }[e.key]
            if (by) {
              e.preventDefault()
              seek(state.current.time + by)
            }
          }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            drag(e)
          }}
          onPointerMove={(e) => e.buttons && drag(e)}
          className="relative cursor-ew-resize touch-none select-none"
        >
          <div className="grid grid-cols-3 gap-[3px]">
            {PLACES.map((name, i) => (
              <div key={name} className="relative h-16 overflow-hidden rounded-lg bg-surface-2 sm:h-20" style={thumbs[i] ? { backgroundImage: `url(${thumbs[i]})`, backgroundSize: "auto 100%" } : undefined}>
                <span className="absolute bottom-1.5 left-2 rounded bg-black/65 px-1.5 text-sm">{name}</span>
              </div>
            ))}
          </div>
          <Wave time={time} />
          <div className="pointer-events-none absolute inset-y-0 w-[3px] -translate-x-1/2 rounded-full bg-foreground" style={{ left: `${(time / TOTAL) * 100}%` }}>
            <span className="absolute -top-1.5 left-1/2 h-3.5 w-3.5 -translate-x-1/2 rounded-full bg-foreground" />
          </div>
        </div>
        <div className="grid gap-x-8 gap-y-4 px-1 pb-2 pt-5 md:grid-cols-2">
          {([0, 1] as const).map((c) => (
            <fieldset key={c} className="flex flex-wrap items-center gap-2">
              <legend className="mb-2 text-foreground/80">{`${PLACES[c]} to ${PLACES[c + 1].toLowerCase()}`}</legend>
              {KINDS.map((k, i) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={s.kinds[c] === i}
                  className="choice"
                  onClick={() => {
                    const kinds: [number, number] = [...s.kinds]
                    kinds[c] = i
                    // Start just before the cut, so the choice can be seen at once.
                    set({ kinds, time: 4 * (c + 1) - 1.1, playing: true })
                  }}
                >
                  {k}
                </button>
              ))}
            </fieldset>
          ))}
        </div>
      </div>
      <p className="mt-4 text-muted-foreground">A demo made for this page, not a screen from the product. The pictures are painted by code.</p>
    </section>
  )
}

/* The sound under the pictures, dipping at each cut. */
function Wave({ time }: { time: number }) {
  return (
    <div aria-hidden="true" className="mt-[3px] flex h-10 items-center gap-[2px] overflow-hidden rounded-lg bg-surface-2 px-1">
      {Array.from({ length: 120 }, (_, i) => {
        const t = (i / 120) * TOTAL
        const dip = Math.min(1, Math.abs(t - 4) * 0.9 + 0.2, Math.abs(t - 8) * 0.9 + 0.2, t + 0.1, TOTAL - t)
        const h = (18 + Math.abs(Math.sin(i * 0.9) * Math.cos(i * 0.31)) * 78) * dip
        return <span key={i} className={`flex-1 rounded-full ${t <= time ? "bg-brand" : "bg-foreground/30"}`} style={{ height: `${Math.round(h)}%` }} />
      })}
    </div>
  )
}
