import { useDeferredValue, useEffect, useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowDown, BookOpen, ChevronDown, Compass, Layers3, MessageCircle, Search, Shuffle, SlidersHorizontal } from 'lucide-react';
import { copy, type Translation } from './i18n';
import { categories, exploreLink, museums, objectLink, objects, periods, types } from './data/objects';
import { exhibitions, notes, questions } from './data/editorial';
import { collectionFacets, exhibitionTopicParams, filterCollection, matchFacet, matchesEditorialQuestion, outsideScope, search, type CollectionFacet } from './search';
import { CategoryIcon, Chips, ExhibitionCard, Eyebrow, Hero, ObjectCard, PhotoImage, Reveal, SearchForm, usePageTitle, usePreferences } from './ui';

export function Home() {
  const { t } = usePreferences();
  const navigate = useNavigate();
  const featured = objects[4];
  const countdown = useRef('');
  const ask = (query: string) => navigate(exploreLink(query) + '#results');
  usePageTitle('');
  function surprise() {
    const choices = objects.filter(object => object.id !== countdown.current);
    const chosen = choices[Math.floor(Math.random() * choices.length)];
    countdown.current = chosen.id;
    navigate(objectLink(chosen));
  }
  return <>
    <Hero object={objects[0]} variant="home">
      <Eyebrow>{t(copy.scope)}</Eyebrow>
      <h1>{t(['Curiosity changed', 'La curiosità ha', 'A curiosidade'])}<br/><em>{t(['the world.', 'cambiato il mondo.', 'mudou o mundo.'])}</em></h1>
      <p className="hero-intro">{t(copy.homeIntro)}</p>
      <div className="home-search"><SearchForm id="home-search" onSearch={ask} discovery/><Chips items={questions} onSelect={ask}/></div>
      <div className="hero-actions"><Link className="button secondary" to="/explore"><Compass size={17}/>{t(copy.exploreCollection)}</Link><button className="button quiet" onClick={surprise}><Shuffle size={17}/>{t(copy.surprise)}</button></div>
    </Hero>
    <div className="collection-bar"><div className="wrap"><span><BookOpen size={16}/>Smithsonian Open Access</span><span>{objects.length} {t(copy.objects)} <i/> {categories.length} {t(['themes', 'temi', 'temas'])}</span><a href="#featured-object" aria-label={t(copy.featured)}><ArrowDown size={18}/></a></div></div>
    <div className="wrap">
      <Reveal className="section">
        <div className="feature-grid" id="featured-object" tabIndex={-1}>
          <div className="feature-photo"><PhotoImage object={featured} size="scene"/><span>{featured.museum} · {featured.image.rights}</span></div>
          <div className="feature-copy"><Eyebrow>{t(copy.featured)}</Eyebrow><h2>{t(featured.title)}</h2><p>{t(featured.summary)}</p>
            <div className="object-meta">{t(featured.date)} <i/> {featured.museum}</div>
            <Link className="button primary" to={objectLink(featured)}>{t(copy.viewObject)}</Link>
          </div>
        </div>
      </Reveal>
      <Reveal className="section">
        <div className="section-head"><div><Eyebrow>{t(copy.collection)}</Eyebrow><h2>{t(copy.themes)}</h2><p>{t(copy.themesIntro)}</p></div><Link className="text-link" to="/explore">{t(copy.exploreCollection)}</Link></div>
        <div className="category-grid">{categories.map(category => <Link className="category-card" key={category.id} to={exploreLink('', category.id) + '#results'}>
          <PhotoImage object={objects[category.cover]}/><div><CategoryIcon id={category.id}/><span>{t(category.title)}</span></div>
        </Link>)}</div>
      </Reveal>
      <Reveal className="section">
        <div className="section-head"><div><Eyebrow>{t(copy.exhibitions)}</Eyebrow><h2>{t(copy.featuredShows)}</h2></div><Link className="text-link" to="/exhibitions">{t(copy.allShows)}</Link></div>
        <div className="card-grid">{exhibitions.map(exhibition => <ExhibitionCard key={exhibition.id} exhibition={exhibition}/>)}</div>
      </Reveal>
      <Reveal className="section">
        <div className="home-build">
          <div><h2>{t(copy.buildTitle)}</h2><p>{t(copy.buildTeaser)}</p><Link className="button primary" to="/exhibitions#custom-theme"><Layers3 size={17}/>{t(copy.createMine)}</Link></div>
          <div className="home-build-photo"><PhotoImage object={objects[1]} size="scene"/></div>
        </div>
      </Reveal>
      <Reveal className="section how-section" >
        <h2>{t(copy.how)}</h2>
        <div className="how-grid">
          {([[MessageCircle, copy.ask, copy.askText], [Search, copy.find, copy.findText], [Layers3, copy.connect, copy.connectText]] as const).map(([Icon, title, description]) =>
            <div key={title[0]}><Icon size={28}/><h3>{t(title)}</h3><p>{t(description)}</p></div>)}
        </div>
      </Reveal>
    </div>
  </>;
}

export function Explore() {
  const { t } = usePreferences();
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const shownQuery = useDeferredValue(query);
  const pending = query !== shownQuery;
  const hits = search(shownQuery);
  const filtering = collectionFacets.some(key => params.has(key));
  const options = {
    category: categories.map(item => [item.id, t(item.title)]),
    period: Object.entries(periods).map(([id, name]) => [id, t(name)]),
    type: Object.entries(types).map(([id, name]) => [id, t(name)]),
    museum: Object.entries(museums),
  };
  const visible = filterCollection(hits, params);
  const demo = shownQuery ? visible.slice(0, 2).find(object => {
    const note = notes[object.id];
    return note?.mechanism && note.question && matchesEditorialQuestion(shownQuery, note.question);
  }) : undefined;
  const createLink = query && !pending && visible.length > 0
    ? '/exhibitions?' + exhibitionTopicParams(query, params) + '#custom-theme'
    : undefined;
  const outside = shownQuery && !hits.length && outsideScope(shownQuery);
  const emptyLabel = outside ? copy.outside : hits.length ? copy.noFilter : copy.noQuery;
  const emptyHelp = outside ? copy.outsideHelp : copy.noQueryHelp;
  const directSearch = (word: string) => {
    const next = new URLSearchParams(params);
    if (word) next.set('q', word); else next.delete('q');
    setParams(next, { preventScrollReset: true });
    const results = document.getElementById('results');
    if (results && results.getBoundingClientRect().top > window.innerHeight * .8) {
      results.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    }
  };
  const setFacet = (key: CollectionFacet, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    setParams(next, { preventScrollReset: true });
  };
  const reset = () => setParams(query ? { q: query } : {}, { preventScrollReset: true });
  usePageTitle(t(copy.explore));
  useEffect(() => {
    if (params.get('category') && !categories.some(category => category.id === params.get('category'))) setFacet('category', '');
  }, [params]);
  return <>
    {!query && <div className="wrap page-intro explore-intro">
      <h1>{t(copy.exploreTitle)}</h1><p>{t(copy.exploreIntro)}</p>
    </div>}
    <div className="explore-toolbar"><div className="wrap"><SearchForm id="collection-search" initial={query} onSearch={directSearch}/></div></div>
    <div className="wrap explore-area">
      <Chips items={questions} onSelect={directSearch}/>
      <div className="explore-layout" id="results" tabIndex={-1}>
        <aside className="filters" aria-label={t(copy.filters)}>
          <div className="filter-title"><SlidersHorizontal size={19}/><h2>{t(copy.filters)}</h2></div>
          <div className="facet-grid">{collectionFacets.map(facet => <label className="facet" key={facet}>
            <span>{t(copy[facet])}</span><span className="select-shell">
              <select value={params.get(facet) ?? ''} onChange={event => setFacet(facet, event.target.value)}>
                <option value="">{t(copy.all)}</option>
                {options[facet].map(([value, name]) => <option value={value} key={value}>{name} ({hits.filter(object => matchFacet(object, facet, value)).length})</option>)}
              </select><ChevronDown size={16} aria-hidden="true"/>
            </span>
          </label>)}</div>
          {filtering && <button className="text-link" onClick={reset}>{t(copy.clearFilters)}</button>}
        </aside>
        <section className="results" aria-labelledby="results-title" aria-busy={pending}>
          <div className="results-heading"><div>
            {query ? <><h1 id="results-title">{t(copy.results)}</h1><p>{t(copy.localSearch)}</p></> : <h2 id="results-title">{t(copy.collection)}</h2>}
          </div>
            <span className="result-count" role="status">{pending ? t(copy.loading) : `${visible.length} ${t(visible.length === 1 ? copy.oneObject : copy.objects)}`}</span></div>
          {demo && <div className="demo-panel">
            <div><Eyebrow>{t(copy.demoNote)}</Eyebrow><h2>{t(demo.title)}</h2><p>{t(notes[demo.id].mechanism!)}</p>
              <p className="microcopy">{t(copy.demoExplain)}</p>
              <div className="demo-links"><Link className="text-link" to={objectLink(demo)}>{t(copy.viewObject)}</Link>
                <a className="text-link" href={demo.record} target="_blank" rel="noreferrer">{t(copy.original)}</a></div>
            </div>
            <figure className="demo-photo"><PhotoImage object={demo}/><figcaption>{demo.museum} · {demo.image.rights}</figcaption></figure>
          </div>}
          {createLink && <div className="discovery-action">
            <p>{t(copy.keepResults)}</p>
            <Link className="button secondary" to={createLink}><Layers3 size={17}/>{t(copy.turnInto)}</Link>
          </div>}
          {visible.length > 0 ? <div className="card-grid results-grid">{visible.map((object, i) => <ObjectCard key={object.id} object={object} eager={i < 3}/>)}</div> :
            !pending && <div className="empty-panel"><Search size={25}/><h3>{t(emptyLabel)}</h3>{!hits.length && <p>{t(emptyHelp)}</p>}
              {filtering && <button className="button secondary" onClick={reset}>{t(copy.clearFilters)}</button>}
              {!hits.length && <button className="button secondary" onClick={() => directSearch('')}>{t(copy.exploreCollection)}</button>}
            </div>}
          {shownQuery && visible.length > 0 && <div className="related-themes">
            <h3>{t(copy.continue)}</h3>
            <div className="chips">{categories.filter(category => visible.some(object => object.category.id === category.id)).map(category =>
              <Link className="chip" key={category.id} to={exploreLink('', category.id) + '#results'}><CategoryIcon id={category.id}/>{t(category.title)}</Link>)}
            </div>
          </div>}
        </section>
      </div>
    </div>
  </>;
}
