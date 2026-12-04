import { useLayoutEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Box, CalendarDays, ChevronLeft, ChevronRight, Landmark, Maximize, X, ZoomIn, ZoomOut } from 'lucide-react';
import { copy, type Translation } from './i18n';
import { exploreLink, objects, types, type MuseumObject } from './data/objects';
import { getObject, notes } from './data/editorial';
import { Chips, Eyebrow, ObjectCard, PhotoImage, Reveal, SearchForm, usePageTitle, usePreferences } from './ui';
import { Missing } from './Info';

function PhotoGallery({ object }: { object: MuseumObject }) {
  const { t } = usePreferences();
  const photos = [object.image, ...object.extra];
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const [zoom, setZoom] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const expand = useRef<HTMLButtonElement>(null);
  const photo = photos[index];
  function step(direction: number) {
    setIndex((index + direction + photos.length) % photos.length);
    setZoom(false);
  }
  useLayoutEffect(() => {
    if (!open) return;
    const modal = dialog.current;
    if (modal && !modal.open) modal.showModal();
    closeButton.current?.focus();
  }, [open]);
  return <figure className="document-photo">
    <div className="photo-stage">
      <PhotoImage object={object} photo={photo} size="scene" eager/>
      <button ref={expand} className="icon-btn photo-expand" onClick={() => setOpen(true)} aria-label={t(copy.enlarge)} title={t(copy.enlarge)}><Maximize size={20}/></button>
    </div>
    {photos.length > 1 && <div className="thumbnails">
      {photos.map((item, i) => <button key={item.file} onClick={() => setIndex(i)} aria-label={`${t(copy.photo)} ${i + 1}`} aria-pressed={i === index}><PhotoImage object={object} photo={item}/></button>)}
    </div>}
    <figcaption className="figure-caption"><span>{object.museum} · {photo.rights}</span><a href={photo.url} rel="noreferrer" target="_blank">{t(copy.mediaSource)}</a></figcaption>
    <dialog ref={dialog} className="image-dialog" aria-label={t(copy.enlarge)} onClose={() => {
      setOpen(false);
      setZoom(false);
      expand.current?.focus();
    }} onClick={event => {
      if (event.target === dialog.current) dialog.current.close();
    }} onKeyDown={event => {
      if (photos.length > 1 && event.key === 'ArrowLeft') step(-1);
      if (photos.length > 1 && event.key === 'ArrowRight') step(1);
    }}>
      {open && <div className="dialog-content">
        <div className="dialog-header"><span>{t(object.title)} · {index + 1}/{photos.length}</span><div>
          <button className="icon-btn" onClick={() => setZoom(!zoom)} aria-label={zoom ? t(['Zoom out', 'Riduci', 'Reduzir imagem']) : t(copy.enlarge)} aria-pressed={zoom}>{zoom ? <ZoomOut/> : <ZoomIn/>}</button>
          <button ref={closeButton} className="icon-btn" aria-label={t(copy.close)} onClick={() => dialog.current?.close()}><X/></button>
        </div></div>
        <div className={zoom ? 'dialog-photo zoomed' : 'dialog-photo'}><PhotoImage object={object} photo={photo} size="full" eager/></div>
        {photos.length > 1 && <div className="dialog-nav">
          <button className="icon-btn" onClick={() => step(-1)} aria-label={t(copy.prev)}><ChevronLeft/></button>
          <button className="icon-btn" onClick={() => step(1)} aria-label={t(copy.next)}><ChevronRight/></button>
        </div>}
      </div>}
    </dialog>
  </figure>;
}

function RecordDetails({ object }: { object: MuseumObject }) {
  const { t } = usePreferences();
  return <aside className="record-panel" id="object-sources" tabIndex={-1}>
    <h2>{t(copy.sources)}</h2>
    <dl><dt>{t(copy.originalEn)}</dt><dd lang="en">{object.originalTitle}</dd>
      <dt>{t(copy.catalogueId)}</dt><dd className="mono">{object.id}</dd>
      {object.credit.length > 0 && <><dt>{t(copy.credit)}</dt><dd lang="en">{object.credit.join(' · ')}</dd></>}
      <dt>{t(copy.photo)}</dt><dd>{object.museumName} · {object.image.rights}</dd>
    </dl>
    <a className="text-link" href={object.record} target="_blank" rel="noreferrer">{t(copy.original)} <span className="mono" aria-label="English">EN</span></a>
  </aside>;
}

function ObjectPage({ object }: { object: MuseumObject }) {
  const { t } = usePreferences();
  const navigate = useNavigate();
  const note = notes[object.id];
  const sections = [
    { id: 'history', title: copy.history, text: note?.history },
    { id: 'mechanism', title: copy.mechanism, text: note?.mechanism },
    { id: 'significance', title: copy.significance, text: note?.significance },
  ].filter(section => section.text);
  const related = objects.filter(other => other.category.id === object.category.id && other.id !== object.id);
  const suggestions: Translation[] = [note?.question ?? object.title, object.category.title];
  const ask = (query: string) => navigate(exploreLink(query) + '#results');
  usePageTitle(t(object.title));
  return <div className="wrap detail-page">
    <div className="breadcrumbs"><Link to={exploreLink('', object.category.id)}>{t(copy.explore)}</Link><ChevronRight size={14}/><span>{t(object.category.title)}</span></div>
    <section className="detail-top">
      <PhotoGallery object={object}/>
      <div className="detail-intro"><Eyebrow>{t(object.category.title)}</Eyebrow><h1>{t(object.title)}</h1><p>{t(object.summary)}</p>
        <dl className="detail-metadata">
          <div><CalendarDays/><dt>{t(copy.originalDate)}</dt><dd className="mono">{t(object.date)}</dd></div>
          <div><Box/><dt>{t(copy.type)}</dt><dd>{t(types[object.type])}</dd></div>
          <div><Landmark/><dt>{t(copy.museum)}</dt><dd>{object.museumName}</dd></div>
        </dl>
        <div className="detail-actions"><a className="button primary" href={object.record} rel="noreferrer" target="_blank">{t(copy.original)}</a>
          {object.viewer && <a className="button secondary" href={object.viewer} rel="noreferrer" target="_blank"><Box size={17}/>{t(copy.view3d)}</a>}</div>
      </div>
    </section>
    <nav className="detail-tabs" aria-label={t(copy.overview)}>
      {sections.map(section => <a key={section.id} href={'#' + section.id}>{t(section.title)}</a>)}
      <a href="#related">{t(copy.related)}</a><a href="#object-sources">{t(copy.sources)}</a><a href="#object-search">{t(copy.search)}</a>
    </nav>
    <div className="detail-body">
      <div className="detail-reading">
        {sections.map(section => <section key={section.id} className="detail-note" id={section.id} tabIndex={-1}>
          <h2>{t(section.title)}</h2><p>{t(section.text!)}</p>
        </section>)}
        <section className="object-search"><h2>{t(copy.discover)}</h2><SearchForm id="object-search" onSearch={ask}/><Chips items={suggestions} onSelect={ask}/></section>
      </div>
      <RecordDetails object={object}/>
    </div>
    <Reveal className="section">
      <section id="related" tabIndex={-1}><div className="section-head"><div><h2>{t(copy.related)}</h2><p>{t(copy.sameTheme)}</p></div><Link className="text-link" to={exploreLink('', object.category.id) + '#results'}>{t(copy.seeConnections)}</Link></div>
        <div className="card-grid">{related.slice(0, 3).map(other => <ObjectCard key={other.id} object={other} summary={false}/>)}</div>
      </section>
    </Reveal>
  </div>;
}

export function ObjectDetails() {
  const { id } = useParams();
  const object = id ? getObject(id) : undefined;
  return object ? <ObjectPage key={object.id} object={object}/> : <Missing/>;
}
