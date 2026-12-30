import { useParams } from "react-router";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, X } from "lucide-react";
import { SiteHeader } from "../../components/site-header";
import { SiteFooter } from "../../components/site-footer";
import { FlowDiagram } from "../../components/flow-diagram";
import { getCaseStudy } from "../../lib/case-studies";
import { seo, SITE_URL, SITE_NAME } from "../../lib/seo";

export function meta({ params }: { params: { slug?: string } }) {
  const study = getCaseStudy(params.slug);
  if (!study) {
    return seo({ title: "Case study not found · Bigya Tuladhar", description: "Case study not found.", path: "/case-studies" });
  }
  const path = `/case-studies/${study.slug}`;
  return [
    ...seo({
      title: `${study.title} · Case Study | Bigya Tuladhar`,
      description: study.tagline + ". " + study.problem.slice(0, 150),
      path,
      type: "article",
    }),
    {
      "script:ld+json": {
        "@context": "https://schema.org",
        "@type": "TechArticle",
        headline: study.title,
        description: study.tagline,
        author: { "@type": "Person", name: SITE_NAME, url: SITE_URL },
        publisher: { "@type": "Person", name: SITE_NAME, url: SITE_URL },
        mainEntityOfPage: { "@type": "WebPage", "@id": `${SITE_URL}${path}` },
        image: `${SITE_URL}/og.png`,
        inLanguage: "en",
        articleSection: "Case Study",
        keywords: study.stack.join(", "),
        about: study.stack.map((s) => ({ "@type": "Thing", name: s })),
      },
    },
  ];
}

export default function CaseStudyDetail() {
  const { slug } = useParams();
  const study = getCaseStudy(slug);

  if (!study) {
    return (
      <div className="relative min-h-[100dvh] overflow-clip text-foreground">
        <SiteHeader />
        <div className="mx-auto flex min-h-[100dvh] max-w-4xl flex-col items-center justify-center gap-4 px-6 text-center">
          <h1 className="text-2xl font-semibold">{"Case study not found"}</h1>
          <a href="/case-studies" className="link">
            {"← All case studies"}
          </a>
        </div>
      </div>
    );
  }

  const reveal = {
    initial: { opacity: 0, y: 20 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: "-10%" },
    transition: { duration: 0.35, ease: "easeOut" },
  } as const;

  return (
    <div className="relative min-h-[100dvh] overflow-clip text-foreground antialiased scroll-smooth">
      <SiteHeader />

      <main id="main" className="relative">
        {/* HERO */}
        <section className="relative pt-28 md:pt-36">
          <div className="mx-auto max-w-4xl px-5 md:px-8">
            <a href="/case-studies" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-4 w-4" />
              {"All case studies"}
            </a>

            <p className="mt-8 text-muted-foreground">{[study.duration, study.role].filter(Boolean).join(", ")}</p>

            <h1 className="mt-3 text-4xl sm:text-6xl">{study.title}</h1>
            <p className="mt-4 text-lg text-muted-foreground">{study.tagline}</p>

            <p className="mt-4 max-w-[65ch] text-sm leading-relaxed text-muted-foreground">{study.stack.join(", ")}</p>

            {study.demoHref && (
              <a
                href={study.demoHref}
                className="btn btn-brand group mt-8"
              >
                {study.demoLabel ?? "Try the live demo"}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </a>
            )}

          </div>
        </section>

        {study.cover && (
          <div className="mx-auto mt-12 max-w-5xl px-5 md:px-8">
            <img src={study.cover.light} alt={study.cover.alt} className={`lit w-full rounded-[28px] ${study.cover.dark ? "dark:hidden" : ""}`} />
            {study.cover.dark && <img src={study.cover.dark} alt={study.cover.alt} className="lit hidden w-full rounded-[28px] dark:block" />}
          </div>
        )}

        {/* RESULTS up top — the payoff first */}
        <section className="relative mt-12">
          <div className="mx-auto max-w-4xl px-5 md:px-8">
            <motion.div {...reveal} className="pane rounded-[28px] p-6 md:p-9">
              <h2 className="text-2xl">What changed</h2>
              <dl className="mt-5 grid gap-x-10 gap-y-4 sm:grid-cols-[auto_1fr]">
                {study.results.map((r) => (
                  <div key={r.metric} className="sm:contents">
                    <dt className="font-semibold tabular-nums">{r.value}</dt>
                    <dd className="text-muted-foreground">{r.metric}</dd>
                  </div>
                ))}
              </dl>
            </motion.div>
          </div>
        </section>

        {/* PROBLEM (terse studies only — sectioned studies fold this into their article) */}
        {!study.sections && (
          <Section title="The problem" reveal={reveal}>
            <p className="text-foreground/85 leading-relaxed">{study.problem}</p>
          </Section>
        )}

        {/* OPTIONS */}
        {study.options.length > 0 && (
          <Section title="Options on the table" reveal={reveal}>
            <div className="space-y-3">
              {study.options.map((o) => {
                const chosen = o.verdict === "chosen";
                return (
                  <div
                    key={o.label}
                    className={`flex gap-3 rounded-[18px] border p-4 ${
                      chosen ? "border-brand/40 bg-brand-weak/40" : "border-hairline bg-surface"
                    }`}
                  >
                    <div
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                        chosen ? "bg-brand text-brand-foreground" : "bg-surface-2 text-muted-foreground"
                      }`}
                    >
                      {chosen ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
                    </div>
                    <div>
                      <div className="font-medium text-foreground">{o.label}</div>
                      <div className="mt-0.5 text-sm text-muted-foreground">{o.note}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </Section>
        )}

        {/* ARCHITECTURE DIAGRAM — real image if provided, else node-flow */}
        {(study.diagramImage || study.diagram) && (
          <Section title="Architecture at a glance" reveal={reveal}>
            {study.diagramImage ? (
              <a
                href={study.diagramImage}
                target="_blank"
                rel="noreferrer"
                className="block overflow-hidden rounded-2xl border border-hairline bg-white"
              >
                <img
                  src={study.diagramImage}
                  alt={`${study.title} — architecture diagram`}
                  loading="lazy"
                  decoding="async"
                  className="w-full"
                />
              </a>
            ) : (
              <div className="overflow-x-auto pane rounded-[28px] p-5">
                <FlowDiagram nodes={study.diagram!} />
              </div>
            )}
          </Section>
        )}

        {/* LONG-FORM ARTICLE (sectioned studies) or terse decision/architecture */}
        {study.sections ? (
          study.sections.map((s) => (
            <Section key={s.heading} title={s.heading} reveal={reveal}>
              {s.paragraphs?.map((p, i) => (
                <p key={i} className="mt-4 text-[17px] max-w-[68ch] leading-relaxed text-foreground/85 first:mt-0">
                  {p}
                </p>
              ))}
              {s.bullets && (
                <ul className="mt-5 space-y-4">
                  {s.bullets.map((b, i) => (
                    <li key={i} className="flex gap-3">
                      <span
                        className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{ background: "var(--brand)" }}
                      />
                      <span className="text-[17px] leading-relaxed text-foreground/85">
                        {b.label && <span className="font-semibold text-foreground">{b.label}: </span>}
                        {b.text}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Section>
          ))
        ) : (
          <>
            <Section title="The decision" reveal={reveal}>
              <p className="text-foreground/85 leading-relaxed">{study.decision}</p>
            </Section>
            <Section title="How it works" reveal={reveal}>
              <ol className="space-y-3">
                {study.architecture.map((step, i) => (
                  <li key={i} className="flex gap-3">
                    <span
                      className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-brand-foreground"
                      style={{ background: "var(--brand)" }}
                    >
                      {i + 1}
                    </span>
                    <span className="text-foreground/85">{step}</span>
                  </li>
                ))}
              </ol>
            </Section>
          </>
        )}

        {/* LESSON */}
        <Section title="What I took away" reveal={reveal}>
          <div className="max-w-[60ch] text-pretty text-xl leading-relaxed">
            {study.lesson}
          </div>
        </Section>

        {/* CTA */}
        <section className="relative mt-16">
          <div className="mx-auto max-w-4xl px-5 md:px-8">
            <div className="flex flex-wrap items-center justify-between gap-4 pane rounded-[28px] p-6">
              <div className="text-foreground/85">{"Want to talk through a system like this?"}</div>
              <a
                href="/#contact"
                className="btn btn-brand"
              >
                {"Get in touch"}
                <ArrowRight className="h-4 w-4" />
              </a>
            </div>
            <div className="mt-8">
              <a href="/case-studies" className="text-sm text-muted-foreground hover:text-foreground">
                {"← All case studies"}
              </a>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

function Section({
  title,
  reveal,
  children,
}: {
  title: string;
  reveal: object;
  children: React.ReactNode;
}) {
  return (
    <section className="relative mt-14">
      <div className="mx-auto max-w-4xl px-5 md:px-8">
        <motion.div {...reveal}>
          <h2 className="mb-5 text-3xl">{title}</h2>
          {children}
        </motion.div>
      </div>
    </section>
  );
}
