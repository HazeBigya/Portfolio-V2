import { ArrowUpRight } from "lucide-react"
import type { Project } from "../lib/projects"

/* Each project gets a cover: its real screen in a laptop frame, on a ground
 * from the site's own colours. Words sit under the picture, never on it.
 * Opens the case study when there is one, otherwise the live site. */
export function ProjectCard({ project: p, tone = 0, className = "" }: { project: Project; tone?: number; className?: string }) {
  const href = p.caseStudy ? `/case-studies/${p.caseStudy}` : p.href
  const shot = "block aspect-[16/10] w-full object-cover object-left-top"
  const body = (
    <>
      <div className={`cover cover-${tone % 4} relative overflow-hidden rounded-[28px]`}>
        <div className="cover-device">
          <div className="overflow-hidden rounded-[0.55rem] bg-black">
            <img src={p.img} alt={`${p.name} screen`} loading="lazy" decoding="async" className={`${shot} ${p.imgDark ? "dark:hidden" : ""}`} />
            {p.imgDark && <img src={p.imgDark} alt={`${p.name} screen, dark theme`} loading="lazy" decoding="async" className={`${shot} hidden dark:block`} />}
          </div>
        </div>
        {p.phone && (
          <div className="cover-phone">
            <img src={p.phone.light} alt="" loading="lazy" className="block w-full rounded-[0.85rem] dark:hidden" />
            <img src={p.phone.dark} alt="" loading="lazy" className="hidden w-full rounded-[0.85rem] dark:block" />
          </div>
        )}
      </div>
      <div className="mt-5 flex items-start justify-between gap-5 px-1">
        <div>
          <h3 className="text-2xl font-semibold tracking-tight">{p.name}</h3>
          <p className="mt-1 max-w-[44ch] text-pretty text-foreground/75">{p.desc}</p>
        </div>
        {href && (
          <span className="mt-1 grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand text-brand-foreground transition-transform duration-300 group-hover:rotate-45">
            <ArrowUpRight className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden="true" />
          </span>
        )}
      </div>
    </>
  )
  const cls = `group block ${className}`
  if (!href) return <div className={cls}>{body}</div>
  return (
    <a href={href} className={`${cls} press rounded-[28px]`} {...(p.caseStudy ? {} : { target: "_blank", rel: "noreferrer" })}>
      {body}
    </a>
  )
}
