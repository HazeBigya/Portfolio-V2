"use client"

import { useEffect, useRef, useState } from "react"
import { Scene, wake } from "./scene"
import type { StormState } from "../../scenes/storm"

const loadStorm = () => import("../../scenes/storm")
const loadSystem = () => import("../../scenes/system")
const loadMeaning = () => import("../../scenes/meaning")
const loadAnswer = () => import("../../scenes/answer")

/* ---------------------------------------------- a whole room joins at once */
export function LoadTest() {
  const root = useRef<HTMLElement>(null)
  const state = useRef<StormState>({ people: 5000, mine: false, run: 0 })
  const [mine, setMine] = useState(false)
  const [people, setPeople] = useState(5000)
  const [[inside, away], setCounts] = useState([0, 0])
  const touched = useRef(false)

  const run = (next: boolean, n = state.current.people) => {
    state.current.people = n
    state.current.mine = next
    state.current.run++
    setMine(next)
    setPeople(n)
    wake(root.current)
  }

  // First time on screen: show the usual design fail, then the one that works.
  useEffect(() => {
    let timer = 0
    const seen = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        seen.disconnect()
        run(false)
        timer = window.setTimeout(() => !touched.current && run(true), 6500)
      },
      { rootMargin: "0px 0px -100% 0px" }, // its top edge has passed the top of the screen
    )
    seen.observe(root.current!)
    return () => {
      clearTimeout(timer)
      seen.disconnect()
    }
  }, [])

  const choose = (next: boolean) => {
    touched.current = true
    run(next)
  }
  return (
    <section ref={root} data-film data-cut data-hold id="live" className="film-tall [--film:300vh]">
      <div className="film-stage">
        <Scene load={loadStorm} state={state} onEmit={(_, v) => setCounts(String(v).split(",").map(Number) as [number, number])} className="film-fill" />
        <div className="film-scrim" />
        <div className="film-words">
          <h2 className="film-title">{people.toLocaleString("en")} people join in the same second</h2>
          <p className="film-text mt-5">
            {mine
              ? "For Nova I stopped counting viewers by their open connections. Each one sends a small check-in every 30 seconds, and Valkey counts them in memory. Polls and slides still travel over AppSync's live connection."
              : "The usual design counts viewers by holding a connection open for each one, and the gateway accepts about 500 new ones a second. A live event starts for everyone at once, so the rest see an error at the worst possible moment."}
          </p>
          <label className="mt-6 block text-lg">
            {people.toLocaleString("en")} joining at once
            <input
              type="range"
              min={200}
              max={5000}
              step={50}
              value={people}
              onChange={(e) => {
                touched.current = true
                run(state.current.mine, +e.target.value)
              }}
              className="mt-2 block w-full max-w-sm accent-[var(--brand)]"
            />
          </label>
          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <button type="button" aria-pressed={!mine} onClick={() => choose(false)} className="choice">The usual way</button>
            <button type="button" aria-pressed={mine} onClick={() => choose(true)} className="choice">The way I built it</button>
            <a href="/case-studies/live-telemetry-valkey" className="link ml-2">Read how</a>
          </div>
          <p className="mt-4 text-foreground/75">A simulation. Most events had a few hundred viewers. The largest had 3,000.</p>
        </div>
        <dl className="film-tally">
          <div><dd>{inside.toLocaleString("en")}</dd><dt>got in</dt></div>
          <div data-bad={away > 0}><dd>{away.toLocaleString("en")}</dd><dt>turned away</dt></div>
        </dl>
      </div>
    </section>
  )
}

/* -------------------------------------------- the live event system, running */
const PARTS: { title: string; text: string; link?: [string, string] }[] = [
  {
    title: "Inside a live event",
    text: "On the left, the audience. On the right, the people running the show. Everything between them is what I built and ran at Nova, for more than 50 events. Follow the light.",
  },
  {
    title: "IVS carries the picture",
    text: "Amazon IVS sends the stage to every screen over WebRTC with almost no delay, with live captions in each viewer's own language. Afterwards the recording becomes encrypted HLS, so only the right people can watch it.",
    link: ["/case-studies/ivs-low-latency-streaming", "Read about the streaming"],
  },
  {
    title: "AppSync keeps every phone in step",
    text: "A moderator opens a poll. That is one GraphQL mutation: AppSync writes it to DynamoDB and tells every phone in the same trip. If a phone drops off the Wi-Fi, it asks for the current state and is right again.",
    link: ["/case-studies/iot-core-to-appsync", "Read why I left IoT Core"],
  },
  {
    title: "Telemetry knows who is really there",
    text: "Every phone says \"still here\" every 30 seconds. A Lambda notes it in Valkey, and anyone silent for a minute drops off the count. The same signals stream through Firehose to S3, where Athena turns them into reports.",
    link: ["/case-studies/live-telemetry-valkey", "Read about the telemetry"],
  },
  {
    title: "Bedrock makes sense of it all",
    text: "Transcripts, questions, polls and numbers all land in S3. Amazon Bedrock reads from there, so a moderator can ask in plain words and get an answer while the event is still running.",
    link: ["/case-studies/ai-rag-event-copilot", "Read about the copilot"],
  },
]

export function LiveSystem() {
  const state = useRef({})
  const [beat, setBeat] = useState(0)
  return (
    <section data-film data-cut data-hold id="system" className="film-tall [--film:420vh]">
      <div className="film-stage">
        <Scene load={loadSystem} state={state} onEmit={(_, v) => setBeat(+v)} className="film-fill" />
        <div className="film-scrim" />
        <div className="beats film-words">
          {PARTS.map((q, i) => {
            const H = i ? "h3" : "h2"
            return (
              <div key={q.title} data-on={i === beat}>
                <H className="film-title">{q.title}</H>
                <p className="film-text mt-5">{q.text}</p>
                {q.link && <a href={q.link[0]} className="link mt-5 inline-block text-lg">{q.link[1]}</a>}
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------- grouping the questions */
const ASKED = ["When does it go on sale?", "Will there be a recording?", "How much will it cost?", "Is there a limit on attendees?", "Can I get the slides?", "Which regions are supported?", "Does it work on a phone?", "Who do I contact for help?"]
/** The stages of the run, and the beat in which each one happens. */
const FLOW: [string, number][] = [["Read", 0], ["Clean", 1], ["Translate", 1], ["Embed", 1], ["Group", 2], ["Rank", 3]]

export function Meaning() {
  const state = useRef({})
  const [beat, setBeat] = useState(0)
  const [count, setCount] = useState("7,857")
  const [hit, setHit] = useState(-1)
  const tip = useRef<HTMLParagraphElement>(null)
  return (
    <section
      data-film
      data-cut
      data-hold
      id="ai"
      className="film-tall [--film:400vh]"
      onPointerMove={(e) => tip.current && (tip.current.style.transform = `translate(${Math.min(e.clientX + 18, innerWidth - 270)}px, ${e.clientY + 14}px)`)}
    >
      <div className="film-stage">
        <Scene load={loadMeaning} state={state} onEmit={(n, v) => (n === "beat" ? setBeat(+v) : n === "count" ? setCount(String(v)) : setHit(+v))} className="film-fill" />
        <div className="film-scrim" />
        <div className="film-words">
          <div className="beats">
            <div data-on={beat === 0}>
              <h2 className="film-title">7,857 questions from one development session</h2>
              <p className="film-text mt-5">Each point is one of them. No moderator can read that while people wait for answers. So I built an agent that does, on Amazon Bedrock AgentCore, with Step Functions leading it through every stage.</p>
            </div>
            <div data-on={beat === 1}>
              <h3 className="film-title">Different words, same question</h3>
              <p className="film-text mt-5">The agent cleans each question, translates it, and turns it into a position by meaning. "When does it go on sale?" in English and in Cantonese now land side by side, which no keyword search would ever do.</p>
            </div>
            <div data-on={beat === 2}>
              <h3 className="film-title">They gather into 69 meanings</h3>
              <p className="film-text mt-5">A group forms only when every pair inside it is at least 0.77 alike. I measured that number on questions labelled by hand, because one wrong merge hides somebody's question. Point at a group to see what it asks.</p>
            </div>
            <div data-on={beat === 3}>
              <h3 className="film-title">And become a list one person can read</h3>
              <p className="film-text mt-5">The most asked comes first, in words a real attendee wrote. The agent can only read, never change the data, and if a stage fails it hands over a rougher list, never a shorter one.</p>
              <a href="/case-studies/agentcore-qna-grouping" className="link mt-5 inline-block text-lg">Read how the grouping works</a>
              <p className="mt-4 text-foreground/75">7,857 and 69 are real. The bar lengths and example questions are not.</p>
            </div>
          </div>
          <ol className="flow" aria-label="Stages of the run">
            {FLOW.map(([name, b]) => (
              <li key={name} data-state={b < beat ? "done" : b === beat ? "now" : "next"} aria-current={b === beat ? "step" : undefined}>{name}</li>
            ))}
          </ol>
        </div>
        <p aria-hidden="true" className="film-clock motion-reduce:hidden">
          {count}
          <span>{beat >= 2 ? "meanings" : "questions"}</span>
        </p>
        <p ref={tip} aria-hidden="true" className={`pointer-events-none fixed left-0 top-0 z-20 max-w-[250px] rounded-xl bg-foreground px-4 py-2.5 text-lg font-medium text-background transition-opacity ${hit < 0 ? "opacity-0" : "!opacity-100"}`}>
          {ASKED[Math.max(0, hit) % 8]}
        </p>
      </div>
    </section>
  )
}

/* ------------------------------------------------ many files, one answer */
export function Answer() {
  const state = useRef({})
  const [beat, setBeat] = useState(0)
  return (
    <section data-film data-cut id="rag" className="film-tall [--film:340vh]">
      <div className="film-stage">
        <Scene load={loadAnswer} state={state} onEmit={(_, v) => setBeat(+v)} className="film-fill" />
        <div className="film-scrim" />
        <div className="beats film-words">
          <div data-on={beat === 0}>
            <h2 className="film-title">An event leaves a pile of files</h2>
            <p className="film-text mt-5">Transcripts, slides, questions, poll results. The answer somebody needs is in there, and nobody has an hour to look for it.</p>
          </div>
          <div data-on={beat === 1}>
            <h3 className="film-title">I turn the pile into shelves</h3>
            <p className="film-text mt-5">Every file is cut into small pieces and stored by meaning, in a knowledge base on Amazon Bedrock that belongs to that event alone.</p>
          </div>
          <div data-on={beat === 2}>
            <h3 className="film-title">A question finds its pieces</h3>
            <p className="film-text mt-5">Only the few pieces that match are taken out. The model sees those and nothing else, so it has no room to make things up.</p>
          </div>
          <div data-on={beat === 3}>
            <h3 className="film-title">One answer, with its sources</h3>
            <p className="film-text mt-5">Moderators use it live, and the audience after the event. An agent beside it answers from live numbers too: "How many people from Japan are watching?" When one region is busy the call moves to another, which cut throttling failures by 60 to 70%.</p>
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 text-lg">
              <a href="/ai-demo" className="btn btn-brand">Try the demo</a>
              <a href="/case-studies/ai-rag-event-copilot" className="link">Read how it works</a>
            </div>
            <p className="mt-4 text-foreground/75">The page shown is an example.</p>
          </div>
        </div>
      </div>
    </section>
  )
}
