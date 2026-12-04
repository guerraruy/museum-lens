# MuseumLens AI

O proprietário aprovou este protótipo como referência visual e funcional para a futura aplicação MuseumLens AI. A [investigação do Smithsonian](../research/smithsonian/REPORT.md) e os [mockups aprovados](../research/design-references/) fazem parte da referência.

Protótipo local em React, TypeScript e Vite. Requer Node.js 20 ou superior.

```sh
cd prototype
npm ci
npm run dev
```

Abra [http://127.0.0.1:5173/](http://127.0.0.1:5173/). A interface oferece inglês, italiano e português brasileiro, com seletor de bandeiras em SVG e temas claro e escuro. O tema escuro e o inglês são os padrões. As preferências ficam salvas no navegador.

A busca é lexical e funciona sobre 27 registros locais. As exposições editoriais estão prontas para visita. A criação personalizada monta um percurso com os objetos encontrados e os resumos já existentes. Ao sair dos resultados de busca para a criação de uma exposição, o percurso reaproveita a consulta e os filtros selecionados. Os exemplos de resposta são notas editoriais.

Os dados e as traduções estão em `src/data/` e `src/i18n.ts`. As fotos em WebP vêm dos derivados IDS da curadoria e de mídias CC0 verificadas na amostra original. Os identificadores e a evidência CC0 ficam em `src/data/catalog.json`. As fotos e fontes tipográficas vêm com o protótipo. Os links externos para registros, imagens e visualizadores 3D dependem de internet.

Use `npm run build` para verificar o TypeScript e compilar. As capturas estão em `screenshots/`.
