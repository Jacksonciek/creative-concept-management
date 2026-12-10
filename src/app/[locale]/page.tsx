import { getHeroEvent, getPublishedEvents, getSiteSettings } from "@/lib/data/public";
import { Hero } from "@/components/home/hero";
import { EventsShowcase } from "@/components/home/events-showcase";
import { StatsBar } from "@/components/home/stats-bar";
import { HowItWorks } from "@/components/home/how-it-works";
import { Services } from "@/components/home/services";
import { PartnersMarquee } from "@/components/home/partners-marquee";
import { ContactCta } from "@/components/home/contact-cta";
import { alternatesFor } from "@/lib/seo";

export async function generateMetadata() {
  return { alternates: await alternatesFor("/") };
}

// Section order: CLAUDE.md section 5. Booth explorer (7) arrives with the 3D phase.
export default async function HomePage() {
  const [events, heroEvent, settings] = await Promise.all([getPublishedEvents(), getHeroEvent(), getSiteSettings()]);

  return (
    <>
      <Hero event={heroEvent} />
      <EventsShowcase events={events} />
      <StatsBar stats={settings.stats} />
      <HowItWorks />
      <Services />
      <PartnersMarquee />
      <ContactCta />
    </>
  );
}
