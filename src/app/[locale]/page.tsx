import type { Metadata } from "next";
import { alternatesFor } from "@/lib/seo";
import { Hero } from "@/components/home/hero";
import { BrandIntro } from "@/components/home/brand-intro";
import { events, type CcmEvent } from "@/content/events";
import type { ServiceKey } from "@/content/services";
import { Statement } from "@/components/home/statement";
import { Flagship } from "@/components/home/flagship";
import { Activations } from "@/components/home/activations";
import { Services } from "@/components/home/services";
import { Why } from "@/components/home/why";
import { Process } from "@/components/home/process";
import { Paths } from "@/components/home/paths";
import { Finale } from "@/components/home/finale";

export async function generateMetadata(): Promise<Metadata> {
  return { alternates: await alternatesFor("/") };
}

/**
 * Landing page, top to bottom: upcoming event (hero), who CCM is (statement + numbers), flagship
 * events, mall booth record, services, why brands return, process, and the three ways in.
 */
/** Up to three events per service, linked under the open item of the "What we do" list. */
function serviceWork(): Record<ServiceKey, { title: string; href: string }[]> {
  const pick = (test: (e: CcmEvent) => boolean) =>
    events
      .filter(test)
      .slice(0, 3)
      .map((e) => ({ title: e.title, href: `/events/${e.slug}` }));
  return {
    expo: pick((e) => e.kind === "expo"),
    booth: pick((e) => e.category === "boothBuild"),
    venue: pick((e) => e.category === "mallBooth"),
    rundown: pick((e) => e.kind === "managed"),
    private: pick((e) => e.category === "privateDinner" || e.category === "grandOpening" || e.category === "openHouse"),
    b2b: [],
  };
}

export default function HomePage() {
  return (
    <>
      <BrandIntro wall={events.slice(0, 9).map((e) => ({ title: e.title, tag: String(e.year) }))} work={serviceWork()} />
      <Hero />
      <Statement />
      <Flagship />
      <Activations />
      <Services />
      <Why />
      <Process />
      <Paths />
      <Finale />
    </>
  );
}
