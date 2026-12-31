"use client"

import { useEffect, useRef, useState } from "react"
import { Pause, Play } from "lucide-react"
import type { GlobeState } from "../../scenes/globe"
import { Scene, wake } from "./scene"

const load = () => import("../../scenes/globe")
const HOME = { lat: 27.7, lon: 85.3, zone: "Asia/Kathmandu" }
const PLACES = [
  { name: "Hong Kong", lat: 22.3, lon: 114.2, zone: "Asia/Hong_Kong" },
  { name: "Sydney", lat: -33.9, lon: 151.2, zone: "Australia/Sydney" },
  { name: "Riyadh", lat: 24.7, lon: 46.7, zone: "Asia/Riyadh" },
  { name: "New York", lat: 40.7, lon: -74, zone: "America/New_York" },
  { name: "San Francisco", lat: 37.8, lon: -122.4, zone: "America/Los_Angeles" },
  { name: "London", lat: 51.5, lon: -0.1, zone: "Europe/London" },
]
type Place = (typeof PLACES)[number]

function km(p: Place) {
  const r = Math.PI / 180
  const c = Math.sin(HOME.lat * r) * Math.sin(p.lat * r) + Math.cos(HOME.lat * r) * Math.cos(p.lat * r) * Math.cos((p.lon - HOME.lon) * r)
  return Math.round((Math.acos(c) * 6371) / 10) * 10
}
const clock = (zone: string) => new Intl.DateTimeFormat("en-GB", { timeZone: zone, hour: "2-digit", minute: "2-digit" }).format(new Date())

export function Distance() {
  const root = useRef<HTMLElement>(null)
  const [at, setAt] = useState(PLACES[0])
  const [mine, setMine] = useState("")
  const [now, setNow] = useState<[string, string] | null>(null)
  const state = useRef<GlobeState>({ lat: at.lat, lon: at.lon })

  const go = (p: Place) => {
    Object.assign(state.current, { lat: p.lat, lon: p.lon })
    setAt(p)
    wake(root.current)
  }
  // Only the browser's own time zone setting is used, and it stays here.
  useEffect(() => {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
    const p = PLACES.find((x) => x.zone === zone)
    if (p) {
      setMine(p.name)
      go(p)
    }
  }, [])
  useEffect(() => {
    const tell = () => setNow([clock(at.zone), clock(HOME.zone)])
    tell()
    const id = setInterval(tell, 10_000)
    return () => clearInterval(id)
  }, [at])

  // The globe tours by itself: a flight, a moment to read, the next city.
  const [tour, setTour] = useState(true)
  useEffect(() => {
    if (!tour || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let id = 0
    const next = () => setAt((now) => {
      const p = PLACES[(PLACES.indexOf(now) + 1) % PLACES.length]
      Object.assign(state.current, { lat: p.lat, lon: p.lon })
      return p
    })
    const seen = new IntersectionObserver(
      ([e]) => {
        clearInterval(id)
        if (e.isIntersecting) id = window.setInterval(next, 2600)
      },
      { rootMargin: "-40% 0px" },
    )
    seen.observe(root.current!)
    return () => {
      clearInterval(id)
      seen.disconnect()
    }
  }, [tour])

  const d = km(at)
  return (
    <section ref={root} data-film data-hold id="anywhere" className="film-tall [--film:180vh]">
      <div className="film-stage">
        <Scene load={load} state={state} className="film-fill" />
        <div className="film-scrim" />
        <div className="film-words">
          <h2 className="film-title min-h-[4.4em] sm:min-h-[3.3em]">
            <span key={at.name} className="swap">{mine === at.name ? "You are" : `${at.name} is`} {d.toLocaleString("en")} km from my desk.</span> You will not notice.
          </h2>
          <p className="film-text mt-5">
            Light in a fibre needs about {Math.round(d / 200)} ms to cover it. The rest is my job. I have worked with Hong Kong and Australia, and across Saudi and US hours.
          </p>
          <p className="film-text mt-3 min-h-[1.6em] tabular-nums">{now && `${now[0]} there, ${now[1]} in Kathmandu.`}</p>
          <div className="mt-6 flex flex-wrap gap-2">
            <button type="button" onClick={() => setTour(!tour)} aria-label={tour ? "Pause the tour" : "Play the tour"} className="choice grid !w-11 place-items-center !px-0 motion-reduce:hidden">
              {tour ? <Pause className="h-4 w-4" fill="currentColor" strokeWidth={0} /> : <Play className="h-4 w-4" fill="currentColor" strokeWidth={0} />}
            </button>
            {PLACES.map((p) => (
              <button
                key={p.name}
                type="button"
                aria-pressed={p.name === at.name}
                onClick={() => {
                  setTour(false)
                  go(p)
                }}
                className="choice"
              >
                {p.name}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
