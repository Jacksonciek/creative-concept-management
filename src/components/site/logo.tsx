import Image from "next/image";
import markWhite from "../../../public/brand/ccm-mark-white.png";
import markNavy from "../../../public/brand/ccm-mark-navy.png";
import full from "../../../public/brand/ccm-logo-white.webp";

/** The CC mark: navy for the white site, white for blue/navy bands. */
export function LogoMark({ className, priority, tone = "dark" }: { className?: string; priority?: boolean; tone?: "dark" | "light" }) {
  return <Image src={tone === "light" ? markWhite : markNavy} alt="Creative Concept Management" className={className} priority={priority} sizes="64px" />;
}

/** Full stacked logo (white, for the navy footer). */
export function LogoFull({ className }: { className?: string }) {
  return <Image src={full} alt="Creative Concept Management" className={className} sizes="240px" />;
}

