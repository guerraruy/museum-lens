import { createContext, useContext, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Atom, ChevronDown, ChevronRight, Compass, FlaskConical, Layers3, Menu, Moon, Radio, Rocket, Search, Sun, Telescope, X, Calculator, Plane, Zap } from 'lucide-react';
import { copy, languageFlags, languageNames, locales, type Locale, type Translation } from './i18n';
import { categories, objectLink, objects, type MuseumObject, type Photo } from './data/objects';
import type { Exhibition } from './data/editorial';
import { getObject } from './data/editorial';

type Preferences = { t: (text: Translation) => string; locale: Locale; setLocale: (locale: Locale) => void; theme: 'dark' | 'light'; toggleTheme: () => void };
const PreferencesContext = createContext<Preferences | null>(null);
export const usePreferences = () => useContext(PreferencesContext)!;

function read(key: string) {
  try { return localStorage.getItem('museumlens-' + key); } catch { return null; }
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>(() => {
    const saved = read('locale');
    return locales.find(option => option === saved) ?? 'en';
  });
  const [theme, setTheme] = useState<Preferences['theme']>(() => read('theme') === 'light' ? 'light' : 'dark');
  const t = (text: Translation) => text[locales.indexOf(locale)];
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem('museumlens-locale', locale);
      localStorage.setItem('museumlens-theme', theme);
    } catch { /* Preferences still apply for the current visit. */ }
  }, [locale, theme]);
  return <PreferencesContext.Provider value={{ t, locale, setLocale, theme, toggleTheme: () => setTheme(theme === 'dark' ? 'light' : 'dark') }}>{children}</PreferencesContext.Provider>;
}

export function focusSection(id: string, smooth = true) {
  const target = document.getElementById(id);
  if (!target) return;
  target.scrollIntoView({ behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant' });
  target.focus({ preventScroll: true });
}

export function PagePosition() {
  const { pathname, hash, key } = useLocation();
  const previous = useRef('');
  useEffect(() => {
    if (hash) {
      focusSection(decodeURIComponent(hash.slice(1)), previous.current === pathname);
    } else if (previous.current !== pathname) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      document.getElementById('main')?.focus({ preventScroll: true });
    }
    previous.current = pathname;
  }, [pathname, hash, key]);
  return null;
}

export function usePageTitle(title: string) {
  useEffect(() => { document.title = title ? title + ' · MuseumLens AI' : 'MuseumLens AI'; }, [title]);
}

export function Brand() {
  return <Link className="brand" to="/" aria-label="MuseumLens AI"><span className="brand-mark"><Atom size={25} strokeWidth={1.45}/></span><span>MuseumLens<span className="brand-ai"> AI</span></span></Link>;
}

export function Header() {
  const { t, locale, setLocale, theme, toggleTheme } = usePreferences();
  const location = useLocation();
  const menu = useRef<HTMLDetailsElement>(null);
  const menuButton = useRef<HTMLElement>(null);
  useEffect(() => { menu.current?.removeAttribute('open'); }, [location.key]);
  const links = [[copy.home, '/'], [copy.explore, '/explore'], [copy.exhibitions, '/exhibitions'], [copy.about, '/about']] as const;
  const nav = links.map(([label, path]) => <NavLink key={path} to={path} end={path === '/'}>{t(label)}</NavLink>);
  return <header className="site-header">
    <a className="skip" href="#main">{t(copy.skip)}</a>
    <div className="header-inner wrap">
      <Brand/>
      <nav className="desktop-nav" aria-label={t(copy.menu)}>{nav}</nav>
      <div className="header-controls">
        <Link className="icon-btn header-search" to="/explore#collection-search" aria-label={t(copy.search)} title={t(copy.search)}><Search size={19}/></Link>
        <button className="theme-toggle icon-btn" onClick={toggleTheme} aria-label={t(theme === 'dark' ? copy.light : copy.dark)} title={t(theme === 'dark' ? copy.light : copy.dark)}>
          <span className={theme === 'dark' ? 'selected' : ''}><Moon size={14}/></span><span className={theme === 'light' ? 'selected' : ''}><Sun size={15}/></span>
        </button>
        <div className="desktop-languages" role="group" aria-label={t(copy.language)}>
          {locales.map((option, i) => <button key={option} title={languageNames[i]} aria-label={languageNames[i]} aria-pressed={option === locale} onClick={() => setLocale(option)}>
            <img className="language-flag" src={languageFlags[option]} alt=""/>
          </button>)}
        </div>
        <label className="mobile-language">
          <span aria-hidden="true"><img className="language-flag" src={languageFlags[locale]} alt=""/><ChevronDown size={11}/></span>
          <select value={locale} onChange={event => setLocale(event.target.value as Locale)} aria-label={t(copy.language)}>
            {locales.map((option, i) => <option key={option} value={option}>{languageNames[i]}</option>)}
          </select>
        </label>
        <details ref={menu} className="mobile-nav" onKeyDown={event => {
          if (event.key === 'Escape') { menu.current?.removeAttribute('open'); menuButton.current?.focus(); }
        }}>
          <summary className="icon-btn" ref={menuButton} aria-label={t(copy.menu)}><Menu size={21}/></summary>
          <nav aria-label={t(copy.menu)}>{nav}</nav>
        </details>
      </div>
    </div>
  </header>;
}

export function Footer() {
  const { t } = usePreferences();
  return <footer className="footer"><div className="wrap footer-inner"><Brand/><p>{t(copy.independent)}</p><Link className="text-link" to="/about">{t(copy.sources)} <ChevronRight size={16}/></Link></div></footer>;
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return <div className="eyebrow">{children}</div>;
}

export function SearchForm({ id, initial = '', onSearch, create = false, discovery = false }: {
  id: string;
  initial?: string;
  onSearch: (query: string) => void;
  create?: boolean;
  discovery?: boolean;
}) {
  const { t } = usePreferences();
  const [value, setValue] = useState(initial);
  useEffect(() => { setValue(initial); }, [initial]);
  const label = create ? t(copy.themePlaceholder) : t(copy.discover);
  const placeholder = create || discovery ? label : t(['Ask a question…', 'Fai una domanda…', 'Faça uma pergunta…']);
  function submit(event: FormEvent) {
    event.preventDefault();
    if (create && !value.trim()) return;
    onSearch(value.trim());
  }
  return <form className="search-form" role="search" aria-label={create ? t(copy.buildTitle) : t(copy.searchLabel)} onSubmit={submit}>
    {create ? <Layers3 className="search-symbol" size={20}/> : <Search className="search-symbol" size={20}/>}
    <input id={id} type="search" value={value} onChange={event => setValue(event.target.value)} placeholder={placeholder} aria-label={label} required={create} maxLength={240}/>
    {value && <button className="clear-input icon-btn" type="button" aria-label={t(copy.clearQuery)} onClick={() => {
      setValue('');
      if (!create && initial) onSearch('');
      document.getElementById(id)?.focus();
    }}><X size={17}/></button>}
    <button className="button primary" type="submit" aria-label={t(create ? copy.assemble : copy.search)}>
      {discovery && <Search className="discovery-submit-icon" size={18}/>}
      <span>{t(create ? copy.assemble : copy.search)}</span>
    </button>
  </form>;
}

export function Chips({ items, onSelect, label = true }: { items: Translation[]; onSelect: (query: string) => void; label?: boolean }) {
  const { t } = usePreferences();
  return <div className="suggestions">
    {label && <span>{t(copy.inspiration)}</span>}
    <div className="chips">{items.map(item => <button className="chip" key={item[0]} onClick={() => onSelect(t(item))}>{t(item)}</button>)}</div>
  </div>;
}

export function imagePath(photo: Photo, large = false) {
  return photo.size[0] ? '/photos/' + photo.file + (large ? '-large' : '') + '.webp' : photo.url;
}

export function PhotoImage({ object, photo = object.image, eager = false, size = 'compact', className = '' }: { object: MuseumObject; photo?: Photo; eager?: boolean; size?: 'compact' | 'scene' | 'full'; className?: string }) {
  const { t } = usePreferences();
  const src = imagePath(photo, size === 'full');
  const compactWidth = Math.round(photo.size[0] * 640 / Math.max(...photo.size));
  const [failed, setFailed] = useState('');
  const alt = photo.file === object.image.file ? t(object.alt) : `${t(copy.photo)} · ${t(object.title)}`;
  return failed === src ? <a href={photo.url} className="photo-fallback">{t(copy.photoUnavailable)} · {t(copy.mediaSource)}</a> :
    <img className={className} key={src} src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : 'auto'} decoding="async" width={photo.size[0] || undefined} height={photo.size[1] || undefined}
      srcSet={size === 'scene' && Math.max(...photo.size) > 640 ? `${src} ${compactWidth}w, ${imagePath(photo, true)} ${photo.size[0]}w` : undefined}
      sizes={size === 'scene' ? '(max-width: 700px) 100vw, 65vw' : undefined}
      onError={event => {
        if (event.currentTarget.getAttribute('src') !== photo.url) {
          event.currentTarget.removeAttribute('srcset');
          event.currentTarget.src = photo.url;
        } else setFailed(src);
      }}/>;
}

export function Hero({ object, children, variant = 'standard', caption = true }: { object: MuseumObject; children: ReactNode; variant?: string; caption?: boolean }) {
  const { t } = usePreferences();
  return <section className={`hero hero-${variant}`}>
    <div className="hero-visual">
      {variant === 'electric' ? <img className="electric-cutout" src="/photos/morse-hero.webp" alt={t(object.alt)} fetchPriority="high"/> : <PhotoImage object={object} size="scene" eager/>}
      <div className="instrument-grid" aria-hidden="true"><div className="orbit"><i/><i/><i/></div></div>
    </div>
    <div className="wrap hero-inner">
      <div className="hero-copy">{children}</div>
      {caption && <Link className="hero-caption" to={objectLink(object)}><span><span className="caption-dot"/>{t(object.title)}</span><small>{object.museum} · {object.image.rights}</small></Link>}
    </div>
  </section>;
}

export function ObjectCard({ object, summary = true, eager = false }: { object: MuseumObject; summary?: boolean; eager?: boolean }) {
  const { t } = usePreferences();
  return <article className="object-card card">
    <Link to={objectLink(object)}>
      <div className="card-photo"><PhotoImage object={object} eager={eager}/></div>
      <div className="card-body"><div className="card-meta"><span>{t(object.date)}</span><span>{object.museum}</span></div><h3>{t(object.title)}</h3>
        {summary && <p>{t(object.summary)}</p>}
      </div>
    </Link>
  </article>;
}

export function ExhibitionCard({ exhibition }: { exhibition: Exhibition }) {
  const { t } = usePreferences();
  const object = getObject(exhibition.cover)!;
  return <article className="exhibition-card card"><Link to={'/exhibitions/' + exhibition.id}>
    <div className="card-photo"><PhotoImage object={object}/></div>
    <div className="card-body"><div className="card-meta">{t(object.category.title)}</div><h3>{t(exhibition.title)}</h3>
      <p>{t(exhibition.intro)}</p><span className="exhibit-count"><Layers3 size={16}/> {exhibition.stops.length} {t(copy.objects)}</span>
    </div>
  </Link></article>;
}

const themeIcons = [Telescope, Atom, FlaskConical, Radio, Calculator, Plane, Compass, Zap];

export function CategoryIcon({ id }: { id: string }) {
  const index = categories.findIndex(category => category.id === id);
  const Icon = themeIcons[index] ?? Rocket;
  return <Icon size={20} strokeWidth={1.55}/>;
}

export function PhotoStack({ items = [objects[17], objects[10], objects[0]] }: { items?: MuseumObject[] }) {
  return <div className="photo-stack" aria-hidden="true">{items.slice(0, 3).map((object, i) =>
    <div className={`stack-photo stack-${i}`} key={object.id}>
      <img src={object.id === 'nmah_1096762' ? '/photos/morse-hero.webp' : imagePath(object.image)} loading="lazy" decoding="async" alt=""/>
    </div>)}</div>;
}

export function Reveal({ children, className = '' }: { children: ReactNode; className?: string }) {
  const section = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = section.current;
    if (!element || !('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      if (entry.boundingClientRect.top > 32) element.classList.add('revealed');
      observer.disconnect();
    }, { threshold: .12 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return <div ref={section} className={`reveal ${className}`}>{children}</div>;
}
