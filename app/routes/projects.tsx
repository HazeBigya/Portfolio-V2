import { ArrowLeft } from "lucide-react";
import { SiteHeader } from "../../components/site-header";
import { SiteFooter } from "../../components/site-footer";
import { ProjectCard } from "../../components/project-card";
import { ALL_PROJECTS_ORDERED } from "../../data/cv";
import { seo } from "../../lib/seo";

export function meta() {
  return seo({
    title: "Projects | Bigya Tuladhar",
    description:
      "Selected projects by Bigya Tuladhar: livestreaming platforms, AI analytics dashboards, e-commerce, CMS, and booking systems built end to end.",
    path: "/projects",
  });
}

export default function ProjectsPage() {
  return (
    <div className="relative min-h-[100dvh] overflow-clip text-foreground antialiased scroll-smooth">
      <SiteHeader />

      <main id="main" className="relative">
        <section className="relative pt-28 md:pt-36">
          <div className="mx-auto max-w-6xl px-5 md:px-8">
            <a href="/#projects" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-4 w-4" />
              {"Back to portfolio"}
            </a>
            <h1 className="mt-8 text-5xl sm:text-6xl">
              {"Projects"}
            </h1>
            <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
              {"Platforms, dashboards and apps, from live streaming and AI to e-commerce and logistics."}
            </p>

            <div className="mt-10 grid gap-x-7 gap-y-14 md:grid-cols-2">
              {ALL_PROJECTS_ORDERED.map((p, i) => (
                <ProjectCard key={p.name} project={p} tone={i} />
              ))}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
