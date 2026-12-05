# MuseumLens AI

Museu digital independente de história da ciência, da tecnologia e das invenções. A fundação oferece a primeira tela do museu, navegação em três idiomas e uma amostra do Smithsonian Open Access com crédito e licença.

## Execução local

Use Node.js 24 LTS (veja `.nvmrc`), npm e Docker com Docker Compose v2 ativo. A interface da fundação funciona mesmo com o banco parado.

Na raiz do repositório, execute:

```sh
cd web
npm ci
npm run db:setup
npm run db:start
npm run db:migrate
npm run db:fixture
npm run dev
```

Abra [http://127.0.0.1:3000/](http://127.0.0.1:3000/). O primeiro acesso usa inglês e tema escuro. O seletor salva o idioma em um cookie, e o tema fica no armazenamento local do navegador.

Para interromper, pressione `Ctrl+C` no terminal do Next.js e rode `npm run db:stop` em `web/`. O volume do banco persiste entre execuções. Depois da primeira configuração, use `npm run db:start` e `npm run dev` para voltar. Para executar o build de produção, rode `npm run build` seguido de `npm start`.

## Banco, migrações e configuração

`npm run db:setup` gera as duas credenciais locais e preserva arquivos existentes. O PostgreSQL 17 com pgvector 0.8.7 aceita conexões em `127.0.0.1:55432`. Para usar outra porta na primeira configuração, execute `MUSEUMLENS_DB_PORT=<porta> npm run db:setup`. Com um volume existente, mantenha as senhas usadas na inicialização.

| Arquivo local, ignorado pelo Git | Variáveis |
| --- | --- |
| `web/.env.local` | `DATABASE_URL` para a conta de leitura da aplicação |
| `db/local/.env` | `POSTGRES_PASSWORD`, `CATALOG_READER_PASSWORD`, `MUSEUMLENS_DB_PORT` e `MIGRATION_DATABASE_URL` para o banco local e as operações privilegiadas |
| `.env.local` da raiz | Configuração independente da pesquisa offline. O Next.js carrega a configuração a partir de `web/`. |

O pool usa `pg` com consultas parametrizadas e configuração exclusiva do servidor. Cada ambiente usa banco e credenciais próprios. As migrações numeradas em `db/migrations/` são aplicadas em ordem, com uma transação e um lock mantido pelo `node-pg-migrate`. O histórico fica em um schema separado. Execute `npm run db:migrate` após mudanças de schema. Reexecutar esse comando aplica somente migrações pendentes.

`npm run db:fixture` carrega uma ficha CC0 do modelo do Hubble, com três apresentações e duas variantes da foto. O comando aceita conexão local e pode ser repetido. A fixture preserva um ponteiro ativo já existente. As telas da fundação usam uma amostra estática da mesma peça, disponível antes da carga do banco.

## Verificações essenciais

Em `web/`:

```sh
npm run typecheck
npm run lint
npm run build
npm run db:check
```

O último comando usa a conta de leitura para verificar PostgreSQL, pgvector, privilégios e integridade da amostra ativa. O GitHub Actions repete as verificações em um checkout limpo, aplica as migrações e a fixture duas vezes em um banco descartável e consulta a amostra.

## Estrutura

- `web/src/app/`, `ui/` e `i18n/` contêm as rotas, a interface e as mensagens.
- `web/src/config/` e `data/` guardam a validação de ambiente e o acesso ao PostgreSQL.
- `db/` contém migrações, configuração local e a fixture.
- `prototype/` e `research/` guardam as referências aprovadas.

[Produto](docs/PRODUCT.md) · [Arquitetura](docs/ARCHITECTURE.md) · [Roadmap](docs/ROADMAP.md)
