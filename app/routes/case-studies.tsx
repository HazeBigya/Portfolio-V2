import { ArrowLeft } from "lucide-react";
import { SiteHeader } from "../../components/site-header";
import { SiteFooter } from "../../components/site-footer";
import { StudyRow } from "../../components/study-row";
import { CASE_STUDIES } from "../../lib/case-studies";
import { seo } from "../../lib/seo";

export function meta() {
  return seo({
    title: "Case Studies | Bigya Tuladhar",
    description:
      "Engineering case studies by Bigya Tuladhar: a private workout journal, AI event copilots, AppSync, live telemetry with Valkey, and AWS cost.",
    path: "/case-studies",
  });
}

export default function CaseStudiesIndex() {
  return (
    <div className="relative min-h-[100dvh] overflow-clip text-foreground antialiased scroll-smooth">
      <SiteHeader />

      <main id="main" className="relative">
        <section className="relative pt-28 md:pt-36">
          <div className="mx-auto max-w-6xl px-5 md:px-8">
            <a href="/#case-studies" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-4 w-4" />
              {"Back to portfolio"}
            </a>
            <h1 className="mt-8 text-5xl sm:text-6xl">
              {"Case studies"}
            </h1>
            <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
              {
                "The problem, the options I weighed, the choice I made and what it changed."
              }
            </p>

            <div className="pane mt-12 rounded-[28px] p-2 md:p-4">
              {CASE_STUDIES.map((c) => (
                <StudyRow key={c.slug} study={c} />
              ))}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
