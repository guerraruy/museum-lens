import Image from "next/image";
import { useTranslations } from "next-intl";

export const originalRecord = "https://n2t.net/ark:/65665/nv934b60e0f-1aa6-4246-96ac-cec566f3a069";
export const photoLicense = "https://creativecommons.org/publicdomain/zero/1.0/";

export function FeaturedPhoto({ priority = false }: { priority?: boolean }) {
  const t = useTranslations("Object");

  return (
    <picture>
      <source media="(max-width: 700px)" srcSet="/photos/nasm_A19830233000.webp" />
      <Image
        src="/photos/nasm_A19830233000-large.webp"
        alt={t("alt")}
        width={1567}
        height={1600}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        unoptimized
      />
    </picture>
  );
}
