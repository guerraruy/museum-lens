# MuseumLens AI — Produto

**Etapa 5 · 5 de dezembro de 2026 · Planejamento aprovado pelo proprietário**

O MuseumLens AI é um museu digital público de história da ciência, das descobertas, da tecnologia e das invenções. A visita começa pela curiosidade, com fotografias, objetos reais e percursos editoriais. Quando uma pergunta pede interpretação, a descoberta inteligente mostra o que as fichas permitem explicar e quais registros sustentam a explicação. O projeto demonstra frontend, Next.js, TypeScript, LangChain e RAG multilíngue a partir dessa experiência de visita.

O escopo e a direção visual consolidam as decisões de produto e o protótipo da base `0b644843bd84275597e4cafc6fc2b5774b5a0681`. As decisões técnicas aprovadas e as validações pendentes estão na [arquitetura](ARCHITECTURE.md). O [roadmap](ROADMAP.md) organiza as entregas para que o proprietário possa experimentar os fluxos completos assim que estiverem disponíveis.

## Identidade e navegação

- **Identidade Científica Imersiva.** Preservar a fotografia como elemento central, a paleta azul profundo, dourado e bronze, a tipografia Montserrat, Inter e IBM Plex Mono e o contraste entre os elementos editoriais e as ações. O tema escuro é padrão. O claro tem superfícies, bordas, legibilidade e tratamento das fotos próprios. A preferência persiste no navegador.
- **Referência de implementação.** Usar o protótipo aprovado para hierarquia, comportamento e estados em desktop e celular. Os cinco mockups orientam as composições de início, exploração, ficha, catálogo de exposições e visita. A revisão visual cobre as telas escuras, a ficha no tema claro, o sumário e o progresso da visita e a composição móvel. [Protótipo aprovado](../prototype/README.md) · [Capturas](../prototype/screenshots/) · [Cinco mockups](../research/design-references/)
- **Movimento.** Usar transições suaves, animações discretas, profundidade moderada e gradientes dourados contidos. Exibir o efeito de fotos sobrepostas em perspectiva no máximo uma vez por página, quando pertinente. Em `prefers-reduced-motion`, manter conteúdo, progresso e navegação acessíveis com deslocamento direto e sem animação decorativa.
- **Idiomas.** Inglês como padrão, com italiano e português brasileiro disponíveis nas mesmas telas e estados. Usar as bandeiras retangulares estáticas dos Estados Unidos, Itália e Brasil. Preservar o grupo de seleção no desktop e o seletor nativo sobre a bandeira ativa no celular. Dar nome acessível às opções, indicar a seleção e guardar a preferência. A troca conserva a entidade em visita e os filtros aplicáveis. [Comportamento aprovado](../prototype/src/ui.tsx)
- **Controles de visita.** Usar teclado, foco visível, nomes acessíveis e contraste em ambos os temas. A ampliação de fotos deve permitir fechar com `Esc` e devolver o foco. Filtros, carregamento, vazios e erros devem funcionar em telas estreitas. A interface de descoberta apresenta resultados e uma explicação contextual à galeria. A informação técnica fica recolhida por padrão.

## Experiência do visitante

| Área | Comportamento e critérios de produto |
| --- | --- |
| Início | Apresentação fotográfica, propósito breve, pesquisa em linguagem natural, sugestões executáveis, objetos e exposições em destaque e exploração pelas oito áreas. O texto informa o foco em ciência e tecnologia e convida à formulação livre. Clicar numa sugestão abre o mesmo fluxo da pesquisa livre. |
| Explorar | Galeria paginada de objetos visitáveis, busca livre com recuperação semântica, correspondências exatas para nomes, modelos e identificadores, filtros por tema, instituição, período e tipo ou natureza quando catalogados. Oferecer descoberta aleatória dentro dos filtros ativos, objetos relacionados e ação para transformar uma descoberta em exposição. Indicar quando a pesquisa usa apenas o catálogo e permitir ajustar filtros vazios. |
| Ficha | Exibir fotografia principal, ampliação e vistas adicionais verificadas. Mostrar título e apresentação no idioma selecionado, contexto histórico e técnico quando sustentado, metadados úteis, natureza da peça, instituição, créditos e licenças de texto e mídia. Incluir registro original, relacionados e visualizador 3D externo quando o próprio recurso estiver verificado. |
| Descoberta inteligente | Exibir os objetos recuperados como cartões de museu. Acrescentar explicação breve quando a intenção e a evidência justificarem, com citações ligadas às afirmações e consultáveis na origem. Em ambiguidades materiais, oferecer refinamentos. Em escopo incompatível ou evidência escassa, informar a limitação e preservar caminhos úteis de exploração. Texto generativo fica reservado a sínteses que o justificam. |
| Exposições | Catálogo de visitas editoriais por tema e criação personalizada por tema livre, sugestão ou conversão de uma descoberta com seus filtros. O percurso tem introdução, etapas sequenciais com fotografia e narrativa, conexões fundamentadas, referências e indicador de progresso. O padrão da visita personalizada é de quatro a oito objetos distintos. Uma narrativa curta pode ter menos etapas se houver conexão sustentada. Com evidência aquém de um percurso, oferecer a seleção visual ou a reformulação do tema. |
| Institucional | About apresenta o projeto e a independência em relação às instituições. Architecture explica a recuperação, o grounding, o uso medido de IA e os limites. Privacidade explica o tratamento das consultas, as preferências, a proteção contra abuso e os provedores. Fontes, créditos e licenciamento informa as coleções, os materiais adaptados, as atribuições e as condições de reutilização. Todas têm versão nos três idiomas. |

Uma ficha com metadados breves pode ser boa para visitação. Quando o catálogo distingue original, réplica, modelo, protótipo ou reprodução, conservar o tipo e seu contexto. Em casos inconclusivos, usar o tipo literal ou a indicação localizada de natureza indeterminada. Designações industriais como “Model 47” e o tipo histórico *patent model* precisam de interpretação catalográfica própria. Datas mantêm o papel documentado, como fabricação, patente ou evento. [Identidade e natureza no Smithsonian](../research/smithsonian/REPORT.md) · [Normalização entre instituições](../research/collection-expansion/REPORT.md)

### Estados da descoberta

| Situação | Resultado apresentado |
| --- | --- |
| Navegação, filtros ou pedido simples com correspondência exata suficiente | Resultados do catálogo. Fornecer a ficha, a lista ou a faceta pertinente e registrar a estratégia efetivamente usada. |
| Consulta aberta sobre objetos | Resultados semânticos quando o serviço está disponível, com correspondências exatas identificadas quando pertinentes. O visitante pode seguir para a ficha ou montar uma exposição. |
| Pergunta histórica, técnica ou comparativa com evidência | Explicação localizada dentro da experiência de exploração, com citações próximas às afirmações. Evidências complementares aparecem nas referências, mantendo as fichas visuais como destino da visita. |
| Referência ambígua, tema fora do acervo ou sustentação insuficiente | Refinamentos ou mensagem contextual localizada. Preservar os objetos realmente pertinentes e as alternativas de navegação. Uma comparação precisa indicar a qual peça pertence cada fato. |
| Limite atingido, IA desativada ou indisponibilidade | Manter catálogo, fichas, filtros e exposições editoriais. Servir resultados válidos em cache quando houver. Explicar a interrupção temporária com linguagem de visita e oferecer a pesquisa convencional. |

Os resultados preparados, recuperados do cache, gerados agora ou editoriais têm identificação fiel à sua origem. O painel técnico, compacto e expansível, pode mostrar modelos executados, dimensões, estratégia e filtros, IDs recuperados por finalidade, evidências usadas, latências, tokens disponíveis, cache e resultado da validação de referências. Uma consulta de catálogo ou um resultado reaproveitado indica somente as etapas realizadas nessa visita. [Decisões de recuperação](../research/retrieval-evaluation/PRODUCT-DECISIONS.md)

## Acervo e apresentação localizada

O Smithsonian Open Access, especialmente NMAH e NASM, e o Deutsches Museum formam o acervo principal. A seleção preserva diversidade temática, institucional e histórica, incluindo séries e exemplares distintos quando acrescentam valor. As áreas de visitação são:

1. Astronomia e exploração espacial.
2. Física e instrumentos científicos.
3. Medicina e biologia.
4. Comunicação.
5. Computação e matemática.
6. Transportes e aviação.
7. Navegação e medição do tempo.
8. Energia e indústria.

Uma amostra pequena e representativa libera o desenvolvimento das telas. A meta durante o desenvolvimento é de aproximadamente 2.000 objetos ilustrados. A meta de lançamento é de aproximadamente 5.000, condicionada à qualidade visual, informativa e jurídica. Fontes complementares sustentam explicações e visitas sem entrar na contagem de objetos visitáveis. A curadoria só publica fichas com identidade, direitos, imagem e apresentação verificados, preservando a diversidade acima mesmo quando a quantidade final ficar abaixo da meta. [Regras de seleção](../research/collection-sizing/selection-rules.json) · [Decisões do acervo](../research/collection-expansion/PRODUCT-DECISIONS.md) · [Manifesto inicial](../research/retrieval-evaluation/corpus-manifest.jsonl)

Preparar títulos, resumos, campos históricos e técnicos essenciais, categorias e textos alternativos sustentados nos três idiomas. Preservar nomes próprios, identificadores, créditos e literais relevantes. O texto inglês original pode servir à apresentação em inglês quando adequado. Mostrar o idioma e o vínculo dos originais em inglês e alemão nas referências. O texto integral das fontes complementares permanece no idioma de origem. Registrar licenças e adaptações na apresentação, incluindo traduções de material CC BY-SA 4.0. [Fontes e licenças](../research/collection-expansion/sources-and-licenses.json)

## Acesso e limites aprovados

O acesso é público e anônimo. A navegação convencional e as exposições editoriais funcionam independentemente do orçamento de IA. Os limites de uso são configuráveis. A proteção geral de frequência se aplica também às respostas em cache.

| Limite | Valor inicial aprovado |
| --- | --- |
| Orçamento global de IA | US$ 5,00 por mês e US$ 0,50 por dia |
| Alerta mensal | 80%, equivalente a US$ 4,00 |
| Perguntas com IA | 10 por visitante por dia |
| Exposições personalizadas | 3 por visitante por dia |
| Reutilização de resultado válido em cache | Sem débito na franquia individual de IA |

O lançamento exclui contas, convites, aprovações individuais ou via Telegram, favoritos persistentes, histórico pessoal, memória conversacional, uploads e renderizador 3D próprio. O orçamento público cobre a operação do museu. A preparação do acervo e a avaliação paga têm autorizações e tetos próprios. [Arquitetura e controle de consumo](ARCHITECTURE.md#5-controle-de-consumo-e-privacidade)
