import Image from "next/image";
import { PLACEHOLDER_PARTNERS, partners } from "@/content/partners";

/** The partner logos as tiles; empty rounded tiles until logos are supplied. */
export function partnerTiles(className: string) {
  if (partners.length === 0) {
    return Array.from({ length: PLACEHOLDER_PARTNERS }, (_, i) => <div key={i} aria-hidden className={`placeholder-tile rounded-[1.25rem] ${className}`} />);
  }
  return partners.map((p) => (
    <div key={p.name} className={`flex items-center justify-center rounded-[1.25rem] bg-white p-5 ring-1 ring-border ${className}`}>
      <Image src={p.logo} alt={p.name} width={p.width} height={p.height} className="max-h-full w-auto object-contain" />
    </div>
  ));
}
