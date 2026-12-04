import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Header, Footer, PagePosition, PreferencesProvider } from './ui';
import { Home, Explore } from './HomeExplore';
import { ObjectDetails } from './ObjectDetails';
import { Exhibitions, ExhibitionExperience } from './Exhibitions';
import { About, Missing } from './Info';
import './style.css';

createRoot(document.getElementById('root')!).render(
  <PreferencesProvider><BrowserRouter>
    <PagePosition/>
    <Header/>
    <main id="main" tabIndex={-1}>
      <Routes>
        <Route path="/" element={<Home/>}/>
        <Route path="/explore" element={<Explore/>}/>
        <Route path="/objects/:id" element={<ObjectDetails/>}/>
        <Route path="/exhibitions" element={<Exhibitions/>}/>
        <Route path="/exhibitions/:id" element={<ExhibitionExperience/>}/>
        <Route path="/about" element={<About/>}/>
        <Route path="*" element={<Missing/>}/>
      </Routes>
    </main>
    <Footer/>
  </BrowserRouter></PreferencesProvider>,
);
