import { Link } from 'react-router-dom';
import { copy } from './i18n';
import { objects } from './data/objects';
import { Eyebrow, Hero, usePageTitle, usePreferences } from './ui';

export function About() {
  const { t } = usePreferences();
  usePageTitle(t(copy.about));
  return <>
    <Hero object={objects[1]} variant="about"><Eyebrow>{t(copy.about)}</Eyebrow><h1>{t(copy.aboutTitle)}</h1><p className="hero-intro">{t(copy.aboutIntro)}</p></Hero>
    <section className="wrap section about-section"><h2>{t(copy.sources)}</h2><p>{t(copy.aboutCollection)}</p><p>{t(copy.aboutReading)}</p><p>{t(copy.aboutDiagram)}</p>
      <ul><li><a className="text-link" href="https://www.si.edu/openaccess" rel="noreferrer" target="_blank">Smithsonian Open Access</a></li>
        <li><a className="text-link" href="https://iiif.si.edu/" rel="noreferrer" target="_blank">Smithsonian IIIF / IDS</a></li>
        <li><a className="text-link" href="https://creativecommons.org/publicdomain/zero/1.0/" rel="noreferrer" target="_blank">CC0 1.0 Universal</a></li></ul>
      <Link className="button primary" to="/explore">{t(copy.exploreCollection)}</Link>
    </section>
  </>;
}

export function Missing({ custom = false }: { custom?: boolean }) {
  const { t } = usePreferences();
  usePageTitle(t(custom ? copy.noQuery : copy.missing));
  return <section className="wrap section missing"><h1>{t(custom ? copy.noQuery : copy.missing)}</h1><Link className="button primary" to={custom ? '/exhibitions#custom-theme' : '/'}>{t(custom ? copy.createMine : copy.home)}</Link></section>;
}
