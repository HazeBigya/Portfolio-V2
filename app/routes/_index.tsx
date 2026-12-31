import { ContactActions } from "../../components/contact-actions";
import { Career } from "../../components/film/career";
import { Cuts } from "../../components/film/cuts";
import { CuttingRoom } from "../../components/film/cutting-room";
import { Distance } from "../../components/film/distance";
import { Creed, Opener } from "../../components/film/opener";
import { Answer, LiveSystem, LoadTest, Meaning } from "../../components/film/proof";
import { Reel } from "../../components/film/reel";
import { Credits, Skills } from "../../components/film/skills";
import { Studies } from "../../components/film/studies";
import { SiteFooter } from "../../components/site-footer";
import { SiteHeader } from "../../components/site-header";
import { CASE_STUDIES } from "../../lib/case-studies";
import { seo, SITE_URL, SITE_NAME } from "../../lib/seo";
import { EDUCATION, EXPERIENCE, HOME_PROJECTS, META, PROFILE, PROJECTS, SKILL_GROUPS } from "../../data/cv";

export function meta() {
  return [
    ...seo({ title: META.title, description: META.description, path: "/" }),
    {
      "script:ld+json": {
        "@context": "https://schema.org",
        "@type": "Person",
        name: SITE_NAME,
        jobTitle: PROFILE.shortTitle,
        url: SITE_URL,
        email: `mailto:${PROFILE.email}`,
        address: { "@type": "PostalAddress", addressLocality: "Kathmandu", addressCountry: "Nepal" },
        sameAs: [PROFILE.linkedinUrl, PROFILE.githubUrl],
        knowsAbout: META.knowsAbout,
      },
    },
    {
      "script:ld+json": {
        "@context": "https://schema.org",
        "@type": "WebSite",
        name: SITE_NAME,
        url: SITE_URL,
      },
    },
  ];
}

/* The jobs that get a frame of film each, and the picture on it if there is a real one. */
const FRAMES: Record<string, string | undefined> = {
  "Memories Labs": "/memories-home.webp",
  "Nova Dynamic Media": "/nova-dynamic-media-dashboard.webp",
  "Tissha Cosmetics": "/tissha-homepage.png",
  "Swivt Technologies": undefined,
  "Upaya Business Solutions": "/ubs-portal.webp",
};
const main = EXPERIENCE.filter((e) => e.company in FRAMES).map((e) => ({ ...e, img: FRAMES[e.company] }));
const others = EXPERIENCE.filter((e) => !(e.company in FRAMES));
const studies = CASE_STUDIES.map(({ slug, title, tagline }) => ({ slug, title, tagline }));

export default function HomePage() {
  return (
    <div className="relative">
      <SiteHeader />
      <Cuts />
      <main id="main">
        <Opener />
        <Creed text="Anyone can demo a thing that works once. I care about the thousandth person, the dropped signal, and the second request that arrives in the same millisecond." />
        <LoadTest />
        <LiveSystem />
        <Meaning />
        <Answer />
        <CuttingRoom />
        <Reel projects={HOME_PROJECTS} total={PROJECTS.length} />
        <Studies items={studies} />
        <Career main={main} others={others} />
        <Distance />

        <Skills />
        <Credits groups={SKILL_GROUPS} education={`${EDUCATION.degree}, ${EDUCATION.school}, ${EDUCATION.period}`} />

        <section id="contact" className="film-pad flex min-h-[92dvh] flex-col items-center justify-center text-center">
          <h2 className="film-title !text-[clamp(2.4rem,6.6vw,6rem)]">Your turn</h2>
          <p className="film-text mt-5 max-w-[46ch]">Open to consulting and interesting conversations. Tell me what you are working on. I reply within 24 to 48 hours.</p>
          <ContactActions email={PROFILE.email} linkedinUrl={PROFILE.linkedinUrl} githubUrl={PROFILE.githubUrl} />
          <a href={PROFILE.resumeUrl} download className="btn btn-brand mt-9">Download my CV</a>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
