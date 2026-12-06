# MuseumLens AI

An independent digital museum of the history of science, technology, and inventions. Explore objects from Smithsonian Open Access and the Deutsches Museum through an illustrated gallery and editorial tours in English, Italian, and Brazilian Portuguese. MuseumLens uses Next.js, TypeScript, PostgreSQL, pgvector, and LangChain for source-grounded discovery and personalized exhibitions.

The public museum has 4,984 illustrated objects, 503 complementary sources, and four editorial exhibitions. AI-assisted discovery and personalized exhibition generation are paused while production activation is pending. [Visit MuseumLens AI](https://museumlens.ruyguerra.dev) · [Production runbook](docs/PRODUCTION.md)

## Running locally

Use Node.js 24 LTS (see `.nvmrc`), npm, and Docker with Docker Compose v2 running. The visitor catalog reads from the active release in PostgreSQL.

Use the [local collection instructions](docs/COLLECTION.md#m6-local-launch-release) to try the launch release with existing local artifacts. For a clean checkout with the Hubble fixture, run these commands from the repository root.

```sh
cd web
npm ci
npm run db:setup
npm run db:start
npm run db:migrate
npm run db:fixture
npm run dev
```

Open [http://127.0.0.1:3000/](http://127.0.0.1:3000/). The first visit uses English and the dark theme. The language selector saves the language in a cookie, and the theme is saved in browser local storage.

To stop, press `Ctrl+C` in the Next.js terminal and run `npm run db:stop` in `web/`. The database volume persists between runs. After initial setup, use `npm run db:start` and `npm run dev` to restart. To run the production build, use `npm run build` followed by `npm start`.

## Intelligent discovery

Home and Explore accept catalog terms and natural-language questions in all three visitor languages. The local app keeps conventional search available by default. To enable the authorized paid pilot, use the dedicated development project and follow the [discovery setup and evaluation guide](docs/DISCOVERY.md).

Use the Budget Guard owner commands to inspect spend, pause new paid requests, and reconcile unknown charges. Public limits are ready for M7 activation. [Public access and owner controls](docs/DISCOVERY.md#public-ai-access-and-owner-controls)

## Exhibitions

The [local exhibitions catalog](http://127.0.0.1:3000/en/exhibitions) has four multilingual editorial visits and a topic-based builder. Intelligent discovery results can also start a personalized visit. [Exhibition tours, local validation, and spending](docs/EXHIBITIONS.md)

## Database, migrations, and configuration

`npm run db:setup` generates both local credentials and preserves existing files. PostgreSQL 17 with pgvector 0.8.7 accepts connections at `127.0.0.1:55432`. To use another port during initial setup, run `MUSEUMLENS_DB_PORT=<port> npm run db:setup`. When using an existing volume, keep the passwords set at initialization.

| Local file ignored by Git | Variables |
| --- | --- |
| `web/.env.local` | `DATABASE_URL` for the catalog reader and optional local discovery settings |
| `db/local/.env` | `POSTGRES_PASSWORD`, `CATALOG_READER_PASSWORD`, `MUSEUMLENS_DB_PORT`, and `MIGRATION_DATABASE_URL` for the local database and privileged operations |
| Root `.env.local` | Separate configuration for offline research. Next.js loads its configuration from `web/`. |

The pool uses `pg` with parameterized queries and server-only configuration. Each environment uses its own database and credentials. `node-pg-migrate` applies the numbered migrations in `db/migrations/` in order, within a transaction and under a lock. Migration history lives in a separate schema. Run `npm run db:migrate` after schema changes. Rerunning the command applies only pending migrations.

`npm run db:fixture` loads a CC0 record for the Hubble model with three localized presentations and two photo variants. The command accepts a local connection and can be rerun. The fixture preserves any existing active release pointer. Once loaded, the fixture is available from the same home, gallery, and object routes as the local catalog.

## Essential checks

Run these commands in `web/`.

```sh
npm run typecheck
npm run lint
npm run build
npm run db:check
```

The last command uses the runtime account to verify PostgreSQL, pgvector, privileges, and the integrity of the active sample. GitHub Actions repeats the checks in a clean checkout, applies the migrations and fixture twice in a disposable database, and queries the sample.

## Structure

- `web/src/app/`, `ui/`, and `i18n/` contain the routes, UI, and messages.
- `web/src/catalog/`, `config/`, and `data/` contain catalog queries and contracts, environment validation, and PostgreSQL access.
- `web/src/discovery/` contains semantic retrieval, source selection, grounded generation, and the shared online Budget Guard and visitor admission controls.
- `web/src/exhibitions/` contains revision-bound editorial content, discovery handoff validation, and personalized tour composition.
- `scripts/collection/` contains the sample curation, multilingual presentation inputs, and local preparation tool.
- `db/` contains migrations, local configuration, and the fixture.
- `prototype/` and `research/` contain the approved references.

[Product](docs/PRODUCT.md) · [Architecture](docs/ARCHITECTURE.md) · [Roadmap](docs/ROADMAP.md)
