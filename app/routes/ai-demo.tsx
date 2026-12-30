import { ArrowLeft, ArrowRight, Bot, MessageSquare, Sparkles } from "lucide-react";
import { SiteHeader } from "../../components/site-header";
import { SiteFooter } from "../../components/site-footer";
import { AIEventCopilot } from "../../components/ai-event-copilot";
import { seo } from "../../lib/seo";

const MODES = [
  {
    icon: Sparkles,
    title: "AI Q&A Generation",
    body: "Generates audience questions from a knowledge base, each with a grounded answer and a cited source: the moderator copilot pattern.",
    accent: "text-brand-text",
  },
  {
    icon: MessageSquare,
    title: "RAG Chatbot",
    body: "Keyword-matches your question against the knowledge base and answers in a 'Based on [source]…' grounded style, with a friendly fallback when it can't.",
    accent: "text-brand-text",
  },
  {
    icon: Bot,
    title: "Agent Mode",
    body: "Plans a query, 'reads' a local dataset, and returns a conversational answer with an inline stat: the plain-language metrics agent pattern.",
    accent: "text-brand-text",
  },
];

export function meta() {
  return seo({
    title: "AI Event Copilot Demo | Bigya Tuladhar",
    description:
      "An original, client-side concept demo of the AI copilots I build for live enterprise events: RAG-grounded Q&A generation, a knowledge-base chatbot, and an agent that queries event data on demand. Fictional data.",
    path: "/ai-demo",
  });
}

export default function AIDemoPage() {
  return (
    <div className="relative min-h-[100dvh] overflow-clip text-foreground antialiased scroll-smooth">
      <SiteHeader />

      <main id="main" className="relative">
        <section className="relative pt-28 md:pt-36">
          <div className="mx-auto max-w-6xl px-5 md:px-8">
            <a href="/#ai-copilot" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-4 w-4" />
              {"Back to portfolio"}
            </a>
            <h1 className="mt-8 text-5xl sm:text-6xl">
              {"AI event copilot demo"}
            </h1>
            <p className="mt-4 max-w-3xl text-lg text-muted-foreground">
              {
                "This is an original, from-scratch recreation of the AI copilots I build for live enterprise events: the same patterns described in my AI/RAG case study, running entirely in your browser on fictional data. No backend, no API keys, no network calls."
              }
            </p>

            {/* what you're seeing */}
            <div className="mt-8 grid gap-4 sm:grid-cols-3">
              {MODES.map((m) => {
                const Icon = m.icon;
                return (
                  <div key={m.title} className="pane rounded-[28px] p-5">
                    <div className="flex items-center gap-2">
                      <Icon className={`h-5 w-5 ${m.accent}`} />
                      <div className="font-medium text-foreground">{m.title}</div>
                    </div>
                    <p className="mt-2 text-sm text-muted-foreground">{m.body}</p>
                  </div>
                );
              })}
            </div>

            {/* the interactive demo */}
            <div className="mt-10">
              <AIEventCopilot />
            </div>

            {/* production context */}
            <div className="mt-12 flex flex-wrap items-center justify-between gap-4 pane rounded-[28px] p-6">
              <div className="max-w-2xl text-muted-foreground">
                {
                  "In production this runs on AWS Bedrock: Knowledge Bases for managed RAG, Bedrock Agents for live metric queries, grounded in event data via a Kinesis Firehose → S3 pipeline."
                }
              </div>
              <a
                href="/case-studies/ai-rag-event-copilot"
                className="group inline-flex shrink-0 items-center gap-2 btn btn-brand"
              >
                {"Read the case study"}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </a>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
