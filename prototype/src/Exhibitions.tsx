import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { BookOpen, ChevronRight, Layers3, Play, Search } from 'lucide-react';
import { copy } from './i18n';
import { categories, exploreLink, objectLink, objects } from './data/objects';
import { exhibitions, getObject, notes, themes, type Exhibition } from './data/editorial';
import { exhibitionTopicParams, filterCollection, outsideScope, search } from './search';
import { CategoryIcon, Chips, ExhibitionCard, Eyebrow, focusSection, Hero, PhotoImage, PhotoStack, Reveal, SearchForm, usePageTitle, usePreferences } from './ui';
import { Missing } from './Info';

export function Exhibitions() {
  const { t } = usePreferences();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const theme = params.get('theme') ?? '';
  const initial = params.get('topic')?.trim() ?? '';
  const fromSearch = initial !== '' && params.get('from') === 'explore';
  const carried = fromSearch ? filterCollection(search(initial), params) : [];
  const [empty, setEmpty] = useState('');
  const list = exhibitions.filter(item => !theme || item.category === theme);
  const categoriesWithShows = categories.filter(category => exhibitions.some(show => show.category === category.id));
  usePageTitle(t(copy.exhibitions));
  function assemble(query: string) {
    const reuse = fromSearch && query === initial;
    if (!(reuse ? carried : search(query)).length) {
      setEmpty(query);
      return;
    }
    setEmpty('');
    navigate('/exhibitions/custom?' + exhibitionTopicParams(query, reuse ? params : undefined));
  }
  return <div className="wrap exhibitions-page">
    <header className="page-intro exhibitions-intro">
      <div><Eyebrow>{t(copy.exhibitions)}</Eyebrow><h1>{t(copy.exhibitTitle)}</h1><p>{t(copy.exhibitIntro)}</p></div>
      <Link className="button secondary" to="#editorial-shows"><BookOpen size={17}/>{t(copy.browseShows)}</Link>
    </header>
    <section className="build-panel exhibition-builder" aria-labelledby="create-title">
      <div className="build-copy"><Eyebrow>{t(copy.simulation)}</Eyebrow><h2 id="create-title">{t(copy.buildTitle)}</h2><p>{t(copy.createHelp)}</p>
        <SearchForm id="custom-theme" initial={initial} create onSearch={assemble}/>
        {fromSearch && <div className="carried-results">
          <p><Layers3 size={16}/> <span>{t(copy.fromSearch)} · {carried.length} {t(carried.length === 1 ? copy.oneObject : copy.objects)}</span></p>
          <small>{t(copy.editTopic)}</small>
        </div>}
        <Chips items={themes} onSelect={assemble}/>
        {empty && <p className="build-status" role="status"><Search size={16}/> <span>“{empty}” · {t(outsideScope(empty) ? copy.outside : copy.noQuery)}</span></p>}
        <p className="microcopy">{t(copy.future)}</p>
      </div>
      <PhotoStack/>
    </section>
    <Reveal className="section editorial-section">
        <section id="editorial-shows" tabIndex={-1}>
          <div className="section-head"><div><h2>{t(copy.editorialShows)}</h2></div></div>
          <div className="exhibition-filters" role="group" aria-label={t(copy.byTheme)}>
            {[{ id: '', title: copy.all }, ...categoriesWithShows].map(category => <button key={category.id} className="chip" aria-pressed={theme === category.id} onClick={() => {
              const next = new URLSearchParams(params);
              if (category.id) next.set('theme', category.id); else next.delete('theme');
              setParams(next, { preventScrollReset: true });
            }}>{category.id && <CategoryIcon id={category.id}/>} {t(category.title)} <span>{category.id ? exhibitions.filter(item => item.category === category.id).length : exhibitions.length}</span></button>)}
          </div>
          <div className="card-grid">{list.map(exhibition => <ExhibitionCard key={exhibition.id} exhibition={exhibition}/>)}</div>
        </section>
    </Reveal>
  </div>;
}

function getCustomExhibition(topic: string, params: URLSearchParams): Exhibition | undefined {
  if (!topic) return;
  const hits = search(topic);
  const matches = (params.get('from') === 'explore' ? filterCollection(hits, params) : hits)
    .sort((a, b) => (a.years[0] ?? Infinity) - (b.years[0] ?? Infinity));
  if (!matches.length) return;
  const category = [...categories].sort((a, b) =>
    matches.filter(object => object.category.id === b.id).length - matches.filter(object => object.category.id === a.id).length)[0];
  return { id: 'custom', title: [topic, topic, topic], intro: copy.customIntro, category: category.id, cover: matches[0].id, stops: matches.map(object => ({ id: object.id })) };
}

function Visit({ exhibition }: { exhibition: Exhibition }) {
  const { t } = usePreferences();
  const [active, setActive] = useState(0);
  const steps = useRef<(HTMLElement | null)[]>([]);
  const cover = getObject(exhibition.cover)!;
  const title = t(exhibition.title);
  const custom = exhibition.id === 'custom';
  const themeObjects = objects.filter(object => object.category.id === exhibition.category);
  const routeObjects = exhibition.stops.map(stop => getObject(stop.id)!);
  const stackObjects = [...themeObjects.filter(object => !routeObjects.includes(object)), ...routeObjects].slice(0, 3);
  usePageTitle(title);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      const readingLine = window.innerHeight * .48;
      const current = steps.current.findLastIndex(element => !!element && element.getBoundingClientRect().top <= readingLine);
      setActive(Math.max(0, current));
    };
    const sync = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', sync);
      window.removeEventListener('resize', sync);
    };
  }, [exhibition.id, title]);
  return <>
    <Hero object={cover} variant={exhibition.id === 'electric-message' ? 'electric' : 'visit'}>
      <div className="breadcrumbs"><Link to="/exhibitions">{t(copy.exhibitions)}</Link><ChevronRight size={14}/><span aria-current="page">{t(custom ? copy.simulation : copy.show)}</span></div>
      <Eyebrow>{t(custom ? copy.simulation : copy.show)}</Eyebrow><h1>{title}</h1><p className="hero-intro">{t(exhibition.intro)}</p>
      <div className="visit-facts"><Layers3 size={18}/> {routeObjects.length} {t(routeObjects.length === 1 ? copy.oneObject : copy.objects)}</div>
      <div className="hero-actions"><button className="button primary" onClick={() => focusSection('stop-1')}><Play size={16}/>{t(copy.startVisit)}</button><a className="button secondary" href="#references">{t(copy.sources)}</a></div>
    </Hero>
    <div className="wrap visit-body">
      <div className="visit-route">
        <nav className="progress-nav" aria-label={t(copy.route)} style={{ '--progress': routeObjects.length === 1 ? 1 : active / (routeObjects.length - 1) } as React.CSSProperties}>
          <h2>{t(copy.route)}</h2>
          <div className="progress-track"><div/></div>
          <ol>{routeObjects.map((object, i) => <li key={object.id}><button onClick={() => focusSection('stop-' + (i + 1))} aria-current={i === active ? 'step' : undefined}><span>{String(i + 1).padStart(2, '0')}</span><span>{t(object.title)}</span></button></li>)}</ol>
        </nav>
        <div className="visit-stops">{routeObjects.map((object, i) => {
          const note = notes[object.id];
          const stop = exhibition.stops[i];
          return <section ref={element => { steps.current[i] = element; }} className="visit-stop" tabIndex={-1} id={'stop-' + (i + 1)} key={object.id}>
            <Reveal>
              <div className="stop-header"><Eyebrow>{t(copy.stop)} {String(i + 1).padStart(2, '0')} <span> / {String(routeObjects.length).padStart(2, '0')}</span></Eyebrow><span className="stop-date mono">{t(object.date)}</span></div>
              <h2>{t(stop.heading ?? object.title)}</h2>
              {stop.transition && <p className="stop-transition">{t(stop.transition)}</p>}
              <figure className="stop-photo"><PhotoImage object={object} size="scene"/><figcaption className="figure-caption"><span>{t(object.title)}</span><span>{object.museum} · {object.image.rights}</span></figcaption></figure>
              <div className="stop-text">
                <p>{t(custom ? object.summary : note?.history ?? object.summary)}</p>
                {!custom && note?.mechanism && <p>{t(note.mechanism)}</p>}
                <Link className="button secondary" to={objectLink(object)}>{t(copy.viewObject)}</Link>
              </div>
            </Reveal>
          </section>;
        })}</div>
      </div>
      <Reveal className="section">
        <div className="build-panel visit-continue">
          <PhotoStack items={stackObjects}/>
          <div className="build-copy"><h2>{t(copy.continue)}</h2><p>{t(copy.exploreLinksText)}</p>
            <div className="hero-actions"><Link className="button primary" to={exploreLink('', exhibition.category) + '#results'}>{t(copy.seeConnections)}</Link>
              <Link className="button secondary" to="/exhibitions#custom-theme">{t(copy.createAnother)}</Link></div>
          </div>
        </div>
      </Reveal>
      <section className="references section" id="references" tabIndex={-1}>
        <h2>{t(copy.sources)}</h2>
        <ul>{routeObjects.map(object => <li key={object.id}><a className="text-link" href={object.record} rel="noreferrer" target="_blank">{t(object.title)}</a> <span>{object.museum} · {object.image.rights}</span></li>)}</ul>
      </section>
    </div>
  </>;
}

export function ExhibitionExperience() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const topic = params.get('topic')?.trim() ?? '';
  const exhibition = id === 'custom' ? getCustomExhibition(topic, params) : exhibitions.find(show => show.id === id);
  return exhibition ? <Visit key={id === 'custom' ? params.toString() : id} exhibition={exhibition}/> : <Missing custom={id === 'custom'}/>;
}
