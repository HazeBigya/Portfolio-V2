import { PROFILE } from "../data/cv"

export function SiteFooter() {
  return (
    <footer className="mx-auto mt-28 flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-3 px-5 pb-10 text-sm text-muted-foreground md:px-8">
      <a href="/" className="link">{PROFILE.name}</a>
      <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
        <a href="/projects" className="link">All projects</a>
        <a href="/case-studies" className="link">All case studies</a>
        <a href="/ai-demo" className="link">AI demo</a>
        <a href={PROFILE.githubUrl} target="_blank" rel="noreferrer" className="link">GitHub</a>
        <a href={PROFILE.linkedinUrl} target="_blank" rel="noreferrer" className="link">LinkedIn</a>
      </nav>
    </footer>
  )
}
