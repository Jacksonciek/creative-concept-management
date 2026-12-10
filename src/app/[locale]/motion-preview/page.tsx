// TEMPORARY visual check for the dial and venue map (deleted after verification).
import { EventsDial } from "@/components/home/events-dial";
import { VenueMap } from "@/components/events/venue-map";
import { Fireworks } from "@/components/motion/fireworks";

const events = ["2023 · Medan", "2024 · Medan", "2025 · Batam", "2026 · Jakarta", "2027 · Medan"].map((label, i) => ({
  id: String(i),
  href: "/events",
  title: `Placeholder Expo ${label.slice(0, 4)}`,
  label,
  meta: label,
  phaseLabel: i < 3 ? "Completed" : "Upcoming",
  cover: null,
}));

export default function Preview() {
  return (
    <div className="pt-24">
      <div className="h-[40vh]" />
      <EventsDial events={events} heading="Events we have run and will run" />
      <div className="mx-auto my-24 max-w-md glass overflow-hidden rounded-2xl p-6">
        <VenueMap lat={3.5952} lng={98.6722} />
        <p>Venue text</p>
      </div>
      <div className="relative mx-auto h-96 max-w-2xl rounded-2xl border border-border">
        <Fireworks />
      </div>
      <div className="h-[60vh]" />
    </div>
  );
}
