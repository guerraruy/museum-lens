# MuseumLens AI

The owner approved this prototype as the visual and functional reference for the future MuseumLens AI application. The Smithsonian research and approved mockups are part of that reference. [Smithsonian research](../research/smithsonian/REPORT.md) · [Approved mockups](../research/design-references/)

The local prototype uses React, TypeScript, and Vite. It requires Node.js 20 or later.

```sh
cd prototype
npm ci
npm run dev
```

Open [http://127.0.0.1:5173/](http://127.0.0.1:5173/). The interface offers English, Italian, and Brazilian Portuguese with an SVG flag selector and light and dark themes. English and the dark theme are the defaults. The browser stores preferences.

Lexical search runs against 27 local records. The editorial exhibitions are ready to visit. The custom exhibition flow assembles a tour from the objects found and their existing summaries. When a visitor proceeds from search results to exhibition creation, the tour reuses the query and selected filters. The sample answers are editorial notes.

Data and translations are in `src/data/` and `src/i18n.ts`. The WebP photos come from the IDS derivatives used in curation and from CC0 media verified in the original sample. Identifiers and CC0 evidence are in `src/data/catalog.json`. The prototype bundles the photos and fonts. External links to records, images, and 3D viewers require an internet connection.

Use `npm run build` to check TypeScript and compile. Screenshots are in `screenshots/`.
