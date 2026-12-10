import Image, { type ImageProps } from "next/image";

/**
 * Photo reveal (CLAUDE.md 6.12.5), the one component every revealed photo uses. Mechanic from
 * the reference: the photo slides up into place while a slight skew straightens out as it
 * settles. Our version also eases the image itself from a small zoom. The frame keeps its
 * aspect ratio (no layout shift); reduced motion shows the final image at once (CSS).
 */
export function RevealImage({
  className = "",
  frameClassName = "",
  alt,
  ...image
}: ImageProps & { frameClassName?: string }) {
  return (
    <div data-reveal="photo" className={`relative overflow-hidden ${frameClassName}`}>
      <Image {...image} alt={alt} className={`reveal-photo-img ${className}`} />
    </div>
  );
}
