"use client";

import { ArrowDown, ArrowLeft, ArrowRight, BookOpen, ChevronDown, Clock3, Layers3, Link2 } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { natures } from "@/catalog/filters";
import type { CatalogObject } from "@/catalog/types";
import type { Tour, TourClaim } from "@/exhibitions/contracts";
import { Link } from "@/i18n/navigation";
import { CatalogPhoto } from "./catalog-photo";
import { ClaimSources } from "./discovery-notes";
import { objectHref } from "./object-card";

export function VisitFacts({ count }: { count: number }) {
  const t = useTranslations("Exhibitions");
  return <div className="visit-facts">
    <span><Layers3 size={16} aria-hidden />{t("objectCount", { count })}</span>
    <span><Clock3 size={16} aria-hidden />{t("minutes", { count: count + 1 })}</span>
  </div>;
}

function VisitJump({ target, children, className, current }: {
  target: string; children: ReactNode; className?: string; current?: "step";
}) {
  function focus(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    document.getElementById(target)?.focus({ preventScroll: true });
  }
  return <a className={className} href={`#${target}`} aria-current={current} onClick={focus}>{children}</a>;
}

function ObjectPhoto({ object, opening = false }: { object: CatalogObject; opening?: boolean }) {
  return <figure className={opening ? "visit-cover" : "visit-object-photo"}>
    <div>
      <CatalogPhoto photo={object.photo} sizes={opening ? "(min-width: 1000px) 48vw, 90vw" : "(min-width: 900px) 45vw, 90vw"}
        priority={opening} />
    </div>
    <figcaption><span>{object.title}</span><small>{object.photo.credit} · {object.photo.license}</small></figcaption>
  </figure>;
}

const stop = (position: number) => `stage-${position}`;

export function ExhibitionVisit({ tour, cover, related = [], children, personalized = false }: {
  tour: Tour; cover: CatalogObject; related?: { slug: string; title: string }[];
  children?: ReactNode; personalized?: boolean;
}) {
  const t = useTranslations("Exhibitions");
  const catalog = useTranslations("Catalog");
  const format = useFormatter();
  const [active, setActive] = useState(0);
  const articles = useRef<(HTMLElement | null)[]>([]);
  const conclusion = useRef<HTMLElement>(null);
  const total = tour.stages.length;

  useEffect(() => {
    let frame = 0;
    function update() {
      const readingLine = window.innerHeight * 0.48;
      const position = articles.current.findLastIndex((element) => element && element.getBoundingClientRect().top <= readingLine) + 1;
      const reachedEnd = conclusion.current && conclusion.current.getBoundingClientRect().top <= readingLine;
      setActive(reachedEnd ? total + 1 : position);
    }
    function onScroll() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    }
    const observer = new ResizeObserver(onScroll);
    if (conclusion.current?.parentElement) observer.observe(conclusion.current.parentElement);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [total, tour.title]);

  function natureLabel(object: CatalogObject) {
    const nature = natures.find((value) => value === object.nature);
    return nature ? catalog(`choices.${nature}`) : null;
  }

  function evidence(claim: TourClaim) {
    return <ClaimSources references={tour.references} evidenceIds={claim.evidenceIds} />;
  }

  return <>
    <header className="exhibition-opening">
      <div className="wrap">
        <Link href="/exhibitions" className="text-link visit-back"><ArrowLeft size={16} aria-hidden />{t("title")}</Link>
        <div className="visit-opening-grid">
          <div className="visit-opening-copy">
            <p className="exhibition-eyebrow">{t(personalized ? "personalized" : "editorialLabel")}</p>
            <h1>{tour.shortened ? t("shortenedTitle") : tour.title}</h1>
            <p>{tour.shortened ? t("shortenedIntro") : tour.introduction.text}</p>
          </div>
          <ObjectPhoto object={cover} opening />
          <div className="visit-opening-controls">
            <VisitFacts count={total} />
            <div className="visit-actions">
              <VisitJump target={stop(1)} className="button-primary">{t("start")} <ArrowDown size={16} aria-hidden /></VisitJump>
              <VisitJump target="exhibition-sources" className="museum-button"><BookOpen size={16} aria-hidden />{t("sources")}</VisitJump>
            </div>
            {tour.introduction.evidenceIds.length > 0 && <details className="visit-intro-sources discovery-source">
              <summary>{t("introSources")}<ChevronDown size={16} aria-hidden /></summary>
              {evidence(tour.introduction)}
            </details>}
          </div>
        </div>
      </div>
    </header>
    <div className="wrap visit-layout">
      <nav className="visit-outline" aria-label={t("outline")}>
        <h2>{t("outline")}</h2>
        <div className="visit-meter">
          <progress aria-label={t("progress")} value={active} max={total + 1} />
          <span>{active > total ? t("finished") : t("visited", { position: active, total })}</span>
        </div>
        <ol role="list">
          {tour.stages.map(({ object }, index) => <li key={object.id}>
            <VisitJump target={stop(index + 1)} current={active === index + 1 ? "step" : undefined}>
              <span>{format.number(index + 1)}</span><span>{object.title}</span>
            </VisitJump>
          </li>)}
          <li><VisitJump target="conclusion" current={active > total ? "step" : undefined}>
            <span aria-hidden="true">✓</span><span>{t("conclusion")}</span>
          </VisitJump></li>
        </ol>
      </nav>
      <div className="visit-narrative">
        {tour.stages.map(({ object, heading, claims, connection }, index) => <section
          className="visit-stage" id={stop(index + 1)} tabIndex={-1} aria-labelledby={`stage-title-${index}`}
          ref={(element) => { articles.current[index] = element; }} key={object.id}>
          {connection && <div className="visit-connection">
            <span className="visit-connection-icon" aria-hidden="true"><Link2 size={16} /></span>
            <div className="visit-connection-copy">
              <p className="visit-connection-label">{t("connection")}</p>
              <p className="visit-connection-text">{connection.text}</p>
              {evidence(connection)}
            </div>
          </div>}
          <div className="visit-stage-heading">
            <p className="exhibition-eyebrow">{t("stage", { position: index + 1, total })}</p>
            <h2 id={`stage-title-${index}`}>{heading}</h2>
          </div>
          <div className="visit-stage-grid">
            <ObjectPhoto object={object} />
            <div className="visit-object-copy">
              {(object.date || object.nature) && <p className="object-meta">
                {[object.date, natureLabel(object)].filter(Boolean).join(" · ")}
              </p>}
              {claims.map((claim, i) => <div key={i}><p>{claim.text}</p>{evidence(claim)}</div>)}
              <Link className="museum-button" href={objectHref(object.slug)}>{catalog("viewObject")}<ArrowRight size={16} aria-hidden /></Link>
            </div>
          </div>
        </section>)}
        <section className="visit-conclusion" id="conclusion" ref={conclusion} tabIndex={-1}>
          <h2>{t("conclusion")}</h2>
          <p>{tour.shortened ? t("shortenedConclusion") : tour.conclusion.text}</p>
          {evidence(tour.conclusion)}
          {tour.limitation && <p className="visit-limitation"><strong>{t("limitations")}</strong> {tour.limitation}</p>}
        </section>
        <section className="visit-references" id="exhibition-sources" tabIndex={-1}>
          <h2>{t("sources")}</h2>
          <ClaimSources references={tour.references} evidenceIds={tour.references.map(({ id }) => id)} />
        </section>
        {children}
        {related.length > 0 && <section className="visit-related">
          <h2>{t("related")}</h2>
          {related.map(({ slug, title }) => <Link key={slug} href={`/exhibitions/${slug}`} className="text-link">{title}<ArrowRight size={17} aria-hidden /></Link>)}
        </section>}
      </div>
    </div>
  </>;
}
