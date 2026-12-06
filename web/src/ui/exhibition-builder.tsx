"use client";

import { ArrowRight, BookOpen, Layers3, LoaderCircle, Sparkles } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { facets, queryLimit } from "@/catalog/filters";
import type { CatalogObject, Photo } from "@/catalog/types";
import type { ExhibitionResult, Topic } from "@/exhibitions/contracts";
import { Link, useRouter } from "@/i18n/navigation";
import { CatalogPhoto } from "./catalog-photo";
import { DiscoveryDetails } from "./discovery-details";
import { ExhibitionVisit, VisitFacts } from "./exhibition-visit";
import { ObjectCard } from "./object-card";

let carriedTopic: Topic | undefined;
let currentVisit: { id: string; locale: string; technical: ExhibitionResult["technical"] } | undefined;

export function carryExhibitionTopic(topic: Topic) {
  carriedTopic = topic;
}

export type ExhibitionCardData = { slug: string; title: string; intro: string; cover: CatalogObject; count: number };

export function ExhibitionCatalog({ exhibitions }: { exhibitions: ExhibitionCardData[] }) {
  const t = useTranslations("Exhibitions");
  const [category, select] = useState("");
  const themes = new Map(exhibitions.map(({ cover }) => [cover.category, cover.categoryName]));

  return <section className="editorial-catalog" id="editorial-exhibitions" aria-labelledby="editorial-heading">
    <h2 id="editorial-heading">{t("editorial")}</h2>
    {themes.size > 1 && <div className="exhibition-chips" role="group" aria-label={t("themes")}>
      <button type="button" className="museum-chip" aria-pressed={!category} onClick={() => select("")}>{t("all")}</button>
      {[...themes].map(([key, title]) => <button key={key} type="button" className="museum-chip"
        aria-pressed={category === key} onClick={() => select(key)}>{title}</button>)}
    </div>}
    {exhibitions.length ? <div className="exhibition-cards">
      {exhibitions.filter(({ cover }) => !category || cover.category === category).map(({ slug, title, intro, cover, count }) => (
        <Link key={slug} href={`/exhibitions/${slug}`} className="exhibition-card">
          <div className="exhibition-card-image">
            <CatalogPhoto photo={cover.photo} decorative sizes="(min-width: 1150px) 24vw, (min-width: 620px) 45vw, 90vw" />
          </div>
          <div className="exhibition-card-copy">
            <span className="exhibition-eyebrow">{cover.categoryName}</span>
            <h3>{title}</h3>
            <p>{intro}</p>
            <VisitFacts count={count} />
            <span className="text-link">{t("visit")}<ArrowRight size={17} aria-hidden /></span>
          </div>
        </Link>
      ))}
    </div> : <p>{t("editorialUnavailable")}</p>}
  </section>;
}

function useExhibitionRequest() {
  const locale = useLocale();
  const lock = useRef(false);
  const [pending, setPending] = useState(false);
  const [response, setResponse] = useState<ExhibitionResult>();
  const [error, setError] = useState<"invalid" | "unavailable" | "rate_limited">();

  async function submit(input: Topic | { visit: string }) {
    if (lock.current) return;
    lock.current = true;
    setPending(true);
    setError(undefined);
    try {
      const reply = await fetch("/api/exhibitions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...input, locale }),
      });
      if (!reply.ok) {
        setError(reply.status === 429 ? "rate_limited" : reply.status === 400 ? "invalid" : "unavailable");
        return;
      }
      const result: ExhibitionResult = await reply.json();
      setResponse(result);
      if (result.visit && result.tour) currentVisit = { id: result.visit, locale, technical: result.technical };
      return result;
    } catch {
      setError("unavailable");
    } finally {
      lock.current = false;
      setPending(false);
    }
  }

  return { submit, response, pending, error };
}

export function ExhibitionTechnical({ result }: { result: ExhibitionResult }) {
  const t = useTranslations("Exhibitions");
  const locale = useLocale();
  const [current, setCurrent] = useState<ExhibitionResult["technical"]>();
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (currentVisit && currentVisit.id === result.visit && locale === currentVisit.locale) {
        setCurrent(currentVisit.technical);
        currentVisit = undefined;
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [locale, result.visit]);
  return <DiscoveryDetails result={{ technical: current ?? result.technical }} exhibition={{ title: t("technical"), response: t(`states.${result.state}`) }} />;
}

function ResultNotice({ result }: { result: ExhibitionResult }) {
  const t = useTranslations("Exhibitions");
  return <div className="exhibition-result">
    <div role="status">
      <h3>{t(`states.${result.state}`)}</h3>
      {result.limitation && <p>{result.limitation}</p>}
      {(["allowance", "budget", "disabled", "provider_unavailable", "unavailable"].includes(result.state)) &&
        <Link className="text-link" href="#editorial-exhibitions">{t("editorial")}</Link>}
    </div>
    {Object.keys(result.technical.current.latency).length > 0 && <ExhibitionTechnical result={result} />}
    {result.selection.length > 0 && <>
      <h3>{t("selection")}</h3>
      <div className="museum-grid">
        {result.selection.map((object) => <ObjectCard key={object.id} object={object} />)}
      </div>
    </>}
  </div>;
}

export function ExhibitionBuilder({ artwork }: { artwork: Photo[] }) {
  const t = useTranslations("Exhibitions");
  const catalog = useTranslations("Catalog");
  const router = useRouter();
  const [topic, setTopic] = useState("");
  const [carry, setCarry] = useState<Topic>();
  const { submit, pending, response, error } = useExhibitionRequest();

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (!carriedTopic) return;
      setTopic(carriedTopic.topic);
      setCarry(carriedTopic);
      carriedTopic = undefined;
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  async function create(value: string) {
    const clean = value.trim();
    if (!clean || pending) return;
    setTopic(clean);
    const input = carry?.topic === clean ? carry : { topic: clean, filters: {} };
    if (input !== carry) setCarry(undefined);
    const result = await submit(input);
    if (result?.visit && result.tour) router.push(`/exhibitions/custom/${result.visit}`);
  }

  return <>
    <section className="exhibition-builder" id="exhibition-builder" aria-labelledby="builder-heading" aria-busy={pending}>
      {artwork.length === 5 && <div className="exhibition-stack" aria-hidden="true">
        <div className="exhibition-stack-scene">
          <div className="exhibition-stack-panels">
            {artwork.map((photo) => <div key={photo.id} className="exhibition-panel">
              <CatalogPhoto photo={photo} decorative sizes="(max-width: 680px) 34vw, 180px" />
            </div>)}
          </div>
        </div>
      </div>}
      <div className="exhibition-builder-copy">
        <h2 id="builder-heading">{t("builder")}</h2>
        <p id="topic-help">{t("help")}</p>
        <form className="exhibition-form" onSubmit={(event) => {
          event.preventDefault();
          void create(topic);
        }}>
          <div className="exhibition-input">
            <Layers3 size={20} aria-hidden />
            <input id="exhibition-topic" type="text" aria-label={t("topic")} aria-describedby="topic-help" required
              maxLength={queryLimit} value={topic} placeholder={t("topic")} autoComplete="off" disabled={pending}
              onChange={(event) => { setTopic(event.target.value); setCarry(undefined); }} />
          </div>
          <button type="submit" className="button-primary" disabled={pending}>
            {pending ? <LoaderCircle className="exhibition-spinner" size={18} aria-hidden /> : <Sparkles size={17} aria-hidden />}
            {t("create")}
          </button>
        </form>
        {carry && <div className="exhibition-carried">
          <p><Layers3 size={15} aria-hidden />{t("carried", { count: carry.context?.ids.length ?? 0 })}</p>
          {facets.flatMap((facet) => {
            const value = carry.filters[facet];
            return value ? <span className="museum-chip" key={facet}>{catalog(`choices.${value}`)}</span> : [];
          })}
        </div>}
        <div className="exhibition-suggestions">
          <p>{t("suggestions")}</p>
          <div className="exhibition-chips">
            {(["one", "two", "three"] as const).map((id) => {
              const suggestion = t(`topics.${id}`);
              return <button key={id} type="button" className="museum-chip" disabled={pending}
                onClick={() => void create(suggestion)}>{suggestion}</button>;
            })}
          </div>
        </div>
        {pending && <p className="exhibition-status" role="status">{t("building")}</p>}
        {error && <p className="exhibition-status" role="alert">{t(error === "invalid" ? "invalid" : `states.${error}`)}</p>}
      </div>
    </section>
    {!pending && !error && response && !response.visit && !response.tour && <ResultNotice result={response} />}
    {!pending && !error && response?.tour && !response.visit && <ExhibitionVisit tour={response.tour}
      cover={response.tour.stages[0].object} personalized><ExhibitionTechnical result={response} /></ExhibitionVisit>}
  </>;
}

export function ExhibitionTranslation({ result, visit }: { result: ExhibitionResult; visit: string }) {
  const t = useTranslations("Exhibitions");
  const router = useRouter();
  const { submit, pending, response, error } = useExhibitionRequest();
  const generated = response?.tour;
  if (generated) return <ExhibitionVisit tour={generated} cover={generated.stages[0].object} personalized>
    <ExhibitionTechnical result={response} />
  </ExhibitionVisit>;
  return <section className="wrap content-section exhibition-translation" aria-busy={pending}>
    <Link href="/exhibitions" className="text-link"><BookOpen size={16} aria-hidden />{t("title")}</Link>
    <h1>{t("personalized")}</h1>
    <p>{t("states.translation")}</p>
    <button type="button" className="button-primary" disabled={pending} onClick={async () => {
      const translated = await submit({ visit });
      if (translated?.tour && translated.visit) router.refresh();
    }}>{pending ? t("building") : t("generateLanguage")}</button>
    {(error || response) && <p role="status">{t(error === "invalid" ? "invalid" : `states.${error ?? response?.state ?? "unavailable"}`)}</p>}
    <div className="museum-grid">
      {result.selection.map((object) => <ObjectCard key={object.id} object={object} />)}
    </div>
    {response && <ExhibitionTechnical result={response} />}
  </section>;
}
