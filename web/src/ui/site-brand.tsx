import { Atom } from "lucide-react";
import { Link } from "@/i18n/navigation";

export function SiteBrand() {
  return (
    <Link href="/" className="brand">
      <span className="brand-mark"><Atom size={24} strokeWidth={1.45} aria-hidden /></span>
      <span>MuseumLens<span className="brand-ai"> AI</span></span>
    </Link>
  );
}
