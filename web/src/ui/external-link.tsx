import { useTranslations } from "next-intl";
import type { ComponentProps } from "react";

type Props = Omit<ComponentProps<"a">, "href" | "target" | "rel"> & { href: string };

export function ExternalLink({ children, href, ...props }: Props) {
  const t = useTranslations("Site");
  return (
    <a {...props} href={href} target="_blank" rel="noopener noreferrer">
      {children}<span className="sr-only"> {t("newTab")}</span>
    </a>
  );
}
