import type { Metadata } from "next";
import { alternatesFor } from "@/lib/seo";
import { Hero } from "@/components/home/hero";
import { Statement } from "@/components/home/statement";
import { Flagship } from "@/components/home/flagship";
import { Activations } from "@/components/home/activations";
import { Services } from "@/components/home/services";
import { Why } from "@/components/home/why";
import { Process } from "@/components/home/process";
import { Paths } from "@/components/home/paths";

export async function generateMetadata(): Promise<Metadata> {
  return { alternates: await alternatesFor("/") };
}

/**
 * Landing page, top to bottom: upcoming event (hero), who CCM is (statement + numbers), flagship
 * events, mall booth record, services, why brands return, process, and the three ways in.
 */
export default function HomePage() {
  return (
    <>
      <Hero />
      <Statement />
      <Flagship />
      <Activations />
      <Services />
      <Why />
      <Process />
      <Paths />
    </>
  );
}
