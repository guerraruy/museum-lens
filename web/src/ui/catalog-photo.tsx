import Image from "next/image";
import type { Photo } from "@/catalog/types";

export function CatalogPhoto({
  photo, sizes, priority = false, largeOnly = false, decorative = false, compactBelow,
}: {
  photo: Photo;
  sizes: string;
  priority?: boolean;
  largeOnly?: boolean;
  decorative?: boolean;
  compactBelow?: string;
}) {
  const { compact, large } = photo;
  return (
    <picture>
      {!largeOnly && compact.width !== large.width && (
        compactBelow
          ? <source media={`(max-width: ${compactBelow})`} srcSet={compact.url} />
          : <source srcSet={`${compact.url} ${compact.width}w, ${large.url} ${large.width}w`} sizes={sizes} />
      )}
      <Image
        src={large.url}
        alt={decorative ? "" : photo.alt}
        width={large.width}
        height={large.height}
        unoptimized
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
      />
    </picture>
  );
}
