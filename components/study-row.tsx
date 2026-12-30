import { ArrowRight } from "lucide-react"
import type { CaseStudy } from "../lib/case-studies"

/* A case study as a line of text you can open, not a card. */
export function StudyRow({ study: c }: { study: CaseStudy }) {
  return (
    <a
      href={`/case-studies/${c.slug}`}
      className="group grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1 rounded-[18px] px-4 py-5 transition-colors hover:bg-surface md:px-6"
    >
      <h3 className="text-xl font-semibold leading-snug md:text-2xl">{c.title}</h3>
      <ArrowRight className="row-span-2 h-5 w-5 text-brand-text transition-transform duration-300 group-hover:translate-x-1" strokeWidth={1.75} aria-hidden="true" />
      <p className="text-pretty text-muted-foreground">
        {c.tagline}
        {c.duration && <span className="block text-sm md:inline md:before:content-['_/_']">{c.duration}</span>}
      </p>
    </a>
  )
}
