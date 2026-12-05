# MuseumLens AI — Roadmap de implementação

**Etapa 5 · 5 de dezembro de 2026 · Planejamento aprovado pelo proprietário**

O protótipo e as investigações têm como referência o commit `0b644843bd84275597e4cafc6fc2b5774b5a0681`. A aprovação da Etapa 5 encerra o planejamento. A fundação e os incrementos de visita são experimentáveis localmente, com a IA desativada por padrão. [Produto](PRODUCT.md) · [Arquitetura](ARCHITECTURE.md)

## Diretrizes de desenvolvimento

- **Entregas coerentes.** Agrupar tarefas relacionadas em fluxos completos e utilizáveis. Trabalhar com autonomia no escopo autorizado e envolver o proprietário somente diante de decisão relevante, autorização externa ou financeira, ou bloqueio real. Evitar subdivisões, checkpoints e aprovações intermediárias sem valor para a entrega.
- **Testes focados.** Verificar os comportamentos essenciais e ajustar a extensão à mudança e ao risco. Preservar as verificações de segurança, integridade de dados e controle financeiro. Dispensar metas artificiais de cobertura ou quantidade e a repetição de baterias completas após mudanças pequenas.
- **Implementação e verificação juntas.** Na mesma sessão, sempre que possível, implementar e verificar o que mudou. Encerrar o marco quando seus critérios de aceitação forem cumpridos. Tratar problemas secundários no próprio trabalho quando afetarem a entrega, sem criar fases de revisão repetitiva.
- **Simplicidade com benefício concreto.** Escolher a solução mais simples que satisfaça os requisitos. Justificar qualquer tecnologia, abstração, serviço, medida preventiva ou ampliação de escopo e esforço pelo benefício para a visita, a qualidade, a segurança, o custo ou a manutenção.
- **Visita experimentável cedo.** Usar uma pequena amostra de dados reais para liberar a interface enquanto a curadoria avança. Priorizar entregas incrementais, visualmente utilizáveis de ponta a ponta. Dar ao proprietário um fluxo para experimentar ao fim dos marcos relevantes e limitar o tempo dedicado à infraestrutura sem resultado perceptível na aplicação.

As diretrizes também se aplicam a tarefas pontuais no repositório. [Instruções do repositório](../AGENTS.md)

## Sequência, dependências e esforço

| Marco | Resultado experimentável | Dependência principal | Esforço aproximado |
| --- | --- | --- | --- |
| M0 · Foundation | Aplicação local de base com navegação nos três idiomas, dois temas e PostgreSQL migrável | Etapa 5 aprovada e início autorizado | 3–4 dias-pessoa |
| M1 · Collection Pipeline | Acervo piloto importado com imagens, direitos, localização e vetores reutilizados quando elegíveis | M0 para o contrato e a importação | 8–12 dias-pessoa |
| M2 · Digital Museum | Visita completa ao catálogo e às fichas, incluindo filtros e descoberta aleatória | M0 e amostra utilizável de M1 | 7–10 dias-pessoa |
| M3 · Intelligent Discovery | Descoberta em EN, IT e PT-BR com evidências, citações e painel técnico | M2 mínimo, vetores de M1 e controle de custo antecipado de M5 | 6–9 dias-pessoa |
| M4 · Exhibitions | Percursos editoriais e piloto de criação personalizada, com conversão de uma descoberta | M2 para editoriais, M3 e controle antecipado para geração | 6–9 dias-pessoa |
| M5 · Public AI Access | Cache, limites e degradação comprovados no ambiente de validação | Parte antecipada após M0, consolidação com M3 e M4 | 4–6 dias-pessoa |
| M6 · Collection Expansion | Versão candidata de lançamento, condicionada à curadoria e às franquias | M1, M2 e feedback de M3/M4; versão final após M5 | 7–12 dias-pessoa |
| M7 · Deployment | Site público no domínio e operação verificável | M5, M6 e autorizações de infraestrutura | 3–5 dias-pessoa |
| **Total** | **Uma pessoa, esforço líquido aproximado** | | **44–67 dias-pessoa** |

As faixas em dias-pessoa são referências de esforço para implementação, revisão focada e ajustes esperados. O calendário se ajusta às dependências, aos resultados dos lotes e à disponibilidade de acessos e serviços. A amostra de M1 libera M2 antes do lote de 2.000. O controle mínimo de M5 pode avançar junto com o catálogo. As horas do Budget Guard online são contabilizadas em M5, ainda que executadas antes de M3. O ledger de preparação offline é entregue em M1 antes de qualquer piloto pago de tradução ou geração de vetores.

## M0 — Foundation

**Estado.** Concluído e aprovado integralmente pelo proprietário, incluindo a aceitação visual da homepage com a fotografia do Hubble nos temas claro e escuro. [Execução local](../README.md)

**Objetivo e dependências.** Inicializar o monólito local quando houver autorização para começar M0, usando a interface e os estudos da base aprovada como referência.

**Entregáveis e tarefas.** Aplicação em `web/`, módulos, scripts de desenvolvimento e nomes de variáveis documentados sem valores reais. App Router, TypeScript strict, versões estáveis fixadas em lockfile, rotas `en`, `it` e `pt-br`, seletor de bandeiras, dois temas e tokens visuais. Preparar PostgreSQL local com pgvector, migrações reproduzíveis e uma fixture pequena. Adicionar workflow inicial com instalação determinística, lint, tipos, build e aplicação das migrações em banco descartável. Testar a fundação com cliente de IA simulado ou desativado.

**Aceitação.** Em ambiente limpo, a pessoa consegue iniciar a aplicação, abrir a navegação base nos três idiomas, alternar e recarregar os temas, executar migrações uma vez e reaplicá-las com segurança, e carregar a fixture. CI localmente reproduzível passa. O Next.js usa `web/` como raiz e ignora a credencial offline da raiz do repositório. O histórico e o conteúdo de `prototype/` e `research/` são preservados.

**Resultados.** Instalação limpa, tipos, lint e build passaram com Node.js 24. O Chromium confirmou a navegação nos três idiomas, a persistência de idioma e tema e a apresentação em desktop e celular, com movimento reduzido e sem transbordamento a 320 px. Em um PostgreSQL 17.11 descartável com pgvector 0.8.7, a primeira execução aplicou duas migrações e a segunda aplicou zero. A fixture CC0 do Hubble pôde ser carregada duas vezes e consultada pela conta de leitura com as três apresentações e as duas variantes da fotografia. O Next.js ignorou a variável de teste inserida na raiz. A verificação do bundle público e do histórico não encontrou credenciais, e o protótipo e a pesquisa foram preservados.

**Decisões de implementação.** TypeScript 6.0.3 em modo strict atende à faixa suportada pelo lint. A navegação serve uma amostra estática do Hubble. A página Explorar é provisória e será substituída pela galeria definitiva no M2. As migrações estabelecem o catálogo versionado, a mídia e o armazenamento vetorial. O schema de exposições e os contratos de cache e consumo entram com seus respectivos módulos.

**Autorizações.** O início do M0 depende de solicitação do proprietário. A etapa pode ser concluída com dependências públicas e PostgreSQL local. Acesso à Neon, vinculação ao GitHub, criação de remoto, publicação, DNS e gasto de API ficam para os marcos correspondentes. Usar ferramentas locais já disponíveis e solicitar acesso ao sistema quando uma instalação necessária o exigir.

## M1 — Collection Pipeline

**Objetivo e dependências.** Transformar os materiais locais em versões importáveis e publicar localmente uma primeira amostra representativa. A importação usa o contrato de dados de M0. Ler e projetar os insumos pode começar assim que o contrato estiver definido.

**Entregáveis e tarefas.** Selecionar aproximadamente 24–40 objetos com os oito temas, instituições, épocas, naturezas e diferentes níveis de evidência, mais um pequeno conjunto complementar. Aproveitar fotos, apresentações e casos já disponíveis e autorizados no protótipo quando cobrirem o recorte. Completar manualmente os campos localizados mínimos do piloto quando necessário, mantendo atribuição. Implementar os passos incrementais de importação, triagem, direitos por ativo, fotos responsivas, traduções, reaproveitamento de vetores e importação em staging. Ensaiar a entrega com fotos locais e, quando autorizado, com um bucket gratuito pequeno no Neon. Fazer piloto de tradução nos três idiomas antes do Batch e estender por lotes até aproximadamente 2.000 visuais aprovados.

**Aceitação.** É possível inspecionar no banco e experimentar nas telas assim que disponíveis a amostra com fotos verificadas, naturezas distintas, fontes complementares e textos localizados. Reexecutar um lote com as mesmas entradas preserva IDs e resultados, retoma após interrupção e comprova o reaproveitamento dos hashes elegíveis. O manifesto informa o que foi aceito ou rejeitado e por quê. Referências, mídia e créditos batem com os originais. A entrega real das fotos é exercitada com navegador anônimo. A expansão de desenvolvimento só conta fichas que passam nos controles de qualidade. Antes de processar traduções em escala, o piloto demonstra a preservação de fatos, ausências, terminologia, nomes, IDs e licenças nas três apresentações.

**Autorizações.** Acesso à conta Neon para validação prática dos projetos gratuitos separados de banco e mídia quando forem usados. Para API paga offline, obter autorização de gasto com teto explícito para o piloto e para os lotes, que dependem do resultado do piloto. Apresentar modelo, volume, tokens estimados, vetores reaproveitáveis, margem e critérios de parada. Confirmar a disponibilidade e os termos aplicáveis às fontes e aos ativos usados. Registrar a reserva antes do envio e reconciliar o consumo antes de repetir tentativas com cobrança incerta.

## M2 — Digital Museum

**Objetivo e dependências.** Entregar uma visita completa ao museu com a base de M0 e a amostra inicial de M1. A ampliação do acervo continua enquanto as telas são construídas.

**Entregáveis e tarefas.** Início com destaque fotográfico, sugestões executáveis, áreas temáticas, destaques de exposições disponíveis e descoberta aleatória. Galeria, busca convencional, correspondências exatas, facetas e navegação temática. Fichas com ampliação, vistas adicionais, contexto disponível, natureza, relacionados, fonte, licença e 3D externo verificável. Implementar navegação institucional e os textos que já forem verificáveis. A criação e as visitas completas, inclusive o catálogo editorial, entram em M4. A visão de resultados comporta explicações e citações quando M3 for ligado.

**Aceitação.** O proprietário consegue percorrer início, galeria, filtro, ficha, ampliação e fonte original, incluindo uma réplica ou modelo identificado, uma ficha breve e um 3D externo aprovado. Pode alternar idioma preservando a ficha, usar teclado no fluxo principal e sortear dentro dos filtros. Comparar desktop, móvel, escuro, claro e reduced motion com as capturas aprovadas. A busca convencional e os filtros mantêm utilidade com IA desligada. [Referência visual](../prototype/screenshots/)

**Autorizações.** Acessos de catálogo e imagens já verificados em M1. Nenhum gasto de IA previsto para concluir este marco.

## M3 — Intelligent Discovery

**Objetivo e dependências.** Fazer a descoberta semântica acrescentar valor visível ao catálogo. Usa as telas essenciais de M2, registros e vetores de M1 e o Budget Guard de M5 antecipado antes do primeiro teste online pago.

**Entregáveis e tarefas.** Integrar `OpenAIEmbeddings`, cosseno exato, as duas finalidades de recuperação com um vetor por consulta, contexto compartilhado, `ChatOpenAI` e validação por schema e identificadores. Ligar perguntas sugeridas ao mesmo fluxo das livres. Implementar referências, refinamentos, insuficiência e fora de escopo, cache mínimo validado e painel recolhido. Verificar a integração primeiro com fixtures e respostas simuladas. Realizar depois o piloto de Luna somente com teto autorizado.

**Aceitação.** Demonstrar nos três idiomas uma correspondência exata sem chamada paga, consulta natural que recupera objetos ilustrados, resposta fundamentada em originais EN/DE, caso ambíguo, fora de escopo e insuficiência, com objetos e citações verificáveis. Demonstrar que complementos fundamentam sem aparecer como objetos de galeria. A revisão independente por afirmação, exemplar e passagem não aceita erro material de sustentação, identidade, natureza ou citação. O painel comprova as etapas, origem do resultado e métricas existentes, incluindo cache. Registrar p50/p95 iniciais de SQL quente e frio sem confundir com a avaliação local anterior.

**Autorizações.** Aprovar piloto online fechado com teto explícito, projeto/chave de desenvolvimento, preços, limites e amostra. Caso disponível, usar a amostra para avaliar também um percurso personalizado e validar a integração de tradução. Se Luna falhar, documentar o motivo e submeter a substituição proposta. A verba de operação mensal fica reservada à operação pública aprovada.

## M4 — Exhibitions

**Objetivo e dependências.** Entregar exposições editoriais e personalizadas com o mesmo formato de visita. Começar editoriais sobre M2 e incorporar a geração após M3.

**Entregáveis e tarefas.** Catálogo editorial temático, carga inicial baseada nas referências aprovadas e revisada nos três idiomas, visitas com etapas, progresso, navegação e fotografias. Implementar geração por tema e conversão de consultas com filtros. Reusar recuperação, seleção de passagens, validação, instrumentação e cache para narrativa e conexões. Usar percursos curtos somente quando tiverem conexão argumentada. Tratar evidência escassa com caminho para o catálogo.

**Aceitação.** O proprietário visita uma exposição editorial com IA desligada, navega etapas por mouse/teclado em desktop e celular e vê progresso também com reduced motion. No piloto, parte do tema livre ou de uma descoberta, recebe objetos distintos, referências válidas e uma narrativa de quatro a oito peças quando sustentada. Um caso curto mantém coerência sem preenchimento; um caso sem base oferece resultados visuais ou reformulação. As referências sustentam as transições e os fatos no exemplar certo. A revisão visual cobre capa, percurso, progresso e página de criação.

**Autorizações.** Revisão editorial dos percursos e das atribuições antes de publicar. A demonstração paga usa saldo de piloto explicitamente autorizado para esta operação ou requer teto próprio. Os percursos simulados e editoriais continuam disponíveis durante a validação.

## M5 — Public AI Access

**Objetivo e dependências.** Manter o museu público e anônimo dentro do orçamento. Antecipar o núcleo de reserva, tarifas, limites por chamada, ledger, shutdown e simulação após M0. Integrar com M3/M4 antes das respectivas chamadas, incluindo as de piloto.

**Entregáveis e tarefas.** Consolidar as janelas globais e individuais, controle transacional concorrente, cache persistente com versionamento e TTL, deduplicação, retomada conservadora, alerta mensal, políticas anônimas de frequência, interruptor operacional e página de privacidade. Testar o tratamento de confirmação atrasada, tentativas incertas, URLs de cache e saída localizada. Configurar produção para começar com chamadas desligadas.

**Aceitação.** Com provedor simulado e transações concorrentes, comprovar que as somas de reserva e gasto respeitam limites diário e mensal e que 10 perguntas e três exposições entram por visitante por dia enquanto houver verba. A próxima operação paga recebe mensagem adequada. Cache válido funciona sem debitar visitante e passa pelo limite geral. Demonstrar deduplicação da mesma chave, virada UTC, tratamento de timeout e reconciliação, alerta único a 80%, renovação/manipulação de cookie e cabeçalhos não confiáveis. Com orçamento esgotado ou falha da IA, catálogo, fichas, editoriais e cache válido funcionam. O bundle do navegador, logs públicos e previews não contêm credenciais, prompts integrais ou segredos.

**Autorizações.** Acesso ao projeto e criação futura da credencial de produção só com permissão do proprietário. Aprovar uso com cobrança ou forma de pagamento se a conta exigir ativação. Limites operacionais aprovados de US$ 5,00/mês e US$ 0,50/dia orientam configuração. O M7 autoriza o acionamento público após smoke tests e a validação final das condições.

## M6 — Collection Expansion

**Objetivo e dependências.** Preparar versão candidata ao lançamento com aproximadamente 5.000 objetos ilustrados, a partir do pipeline de M1 e dos sinais de uso dos marcos de visita e descoberta.

**Entregáveis e tarefas.** Expandir por tema, instituição e época, com revisão de séries, fotografias, proveniência e licenças. Adicionar complementos pelas lacunas de evidência observadas. Estimar previamente traduções e gerar vetores apenas para representações ausentes do cache dentro do teto autorizado. Medir ocupação de banco com versões, consumo de compute, bytes de fotos e variantes, transferência por sessão quente/fria e comportamento de cache do destino público. Fazer um ensaio de publicação e reversão da versão.

**Aceitação.** Manifesto de versão e relatório de exclusões quantificam o acervo aceito e seus recortes temáticos, institucionais e históricos. Toda ficha visual tem três apresentações, foto verificada e créditos. Verificações de integridade e checagem editorial proporcional passam. A amostra independente de descoberta continua encontrável e fundamentada após a ampliação. A capacidade medida e as condições de uso sustentam a escala escolhida. O comando de publicação promove a versão validada e reverte o ponteiro em um ensaio que respeita revogações. Se o conjunto de qualidade e capacidade resultar menor, registrar a diferença para revisão de lançamento.

**Autorizações.** Aprovar orçamento offline adicional apenas se hashes inéditos ou novas traduções o exigirem. Autorizar upload em escala e, caso a Neon bloqueie a entrega, revisar a alternativa gratuita, termos e acesso ao provedor. Qualquer cartão, plano pago ou fonte com tratamento especial precisa de decisão própria antes do uso.

## M7 — Deployment

**Objetivo e dependências.** Publicar em `museumlens.ruyguerra.dev` a versão aprovada do acervo, com operação de IA verificável. Depende de M5, M6 e acesso autorizado à infraestrutura.

**Entregáveis e tarefas.** Confirmar elegibilidade do Vercel Hobby, franquias do Neon Free e ambiente de imagens escolhido. Vincular GitHub, GitHub Actions e Vercel, preparar ambientes isolados, controlar a migração de produção e associar DNS e TLS. Configurar o pool de PostgreSQL para o runtime serverless e verificar sua reutilização sob concorrência moderada. Configurar metadados localizados, sitemap, `hreflang`, canonicals e exclusão de buscas e percursos temporários. Documentar a rotina de publicação, reversão, desligamento de IA, reconciliação e resposta a esgotamento de quotas. Executar smoke tests em preview e produção. Habilitar a IA após as verificações de produção bem-sucedidas e a autorização aplicável.

**Aceitação.** Domínio responde por HTTPS. É possível visitar o museu em três idiomas, carregar imagens responsivas, abrir registros originais, usar busca, visitar exposição editorial e recuperar uma descoberta válida em cache durante bloqueio de IA. Com autorização de uso, uma consulta e uma exposição de produção são contabilizadas de forma verificável e exibem fontes reais. Verificar ausência de credenciais em artefatos e rotas públicas, limites, cache, SEO e telemetria segura. O proprietário consegue desligar IA e reverter uma publicação sem comprometer as funções convencionais.

**Autorizações.** Acesso à conta ou repositório GitHub e visibilidade acordada, Vercel Hobby, Neon Free e destino de imagens. Permissão da zona DNS e titularidade do domínio. Aprovação da versão editorial, publicação pública e uso da credencial OpenAI de produção dentro do orçamento. Acesso pago, cartão ou vínculo fora do plano gratuito requer autorização específica.

## Verificação proporcional

| Tipo | Cobertura e momento |
| --- | --- |
| CI essencial | Instalação reprodutível, lint, tipos e build em alterações do aplicativo. Migrações e integridade de fixture em PostgreSQL descartável quando schema ou pipeline mudarem. Previews usam dados e respostas simuladas. |
| Vitest | Normalização de IDs/consulta/filtros, chave de cache, validação de referências e contratos, cálculos do orçamento e estados de degradação. Priorizar erros com impacto em publicação ou cobrança. |
| Integração PostgreSQL | Integridade de versão e consultas por finalidade, migração, reutilização idempotente, reservas simultâneas e fechamento com consumo desconhecido. Com OpenAI simulado, reproduzir falhas sem pagar. |
| React Testing Library | Controles cujo comportamento merece regressão isolada, como seleção de língua, ampliação com foco e estados de busca. |
| Playwright e revisão visual | Um conjunto curto de fluxos de visita definidos nos marcos M2, M4, M5 e M7. Revisão manual de desktop e celular, ambos os temas e reduced motion onde relevante, conferindo as capturas do protótipo. Rodar E2E focado ao alterar o fluxo e smoke no candidato a lançamento. |
| Avaliação editorial e factual | M1 avalia traduções e mídia por risco. M3/M4 revisam afirmação, evidência e exemplar no conjunto independente. M6 verifica saneamento, deriva de qualidade na expansão e capacidade. Reexecutar apenas o recorte afetado por mudanças de fonte, prompt, schema ou modelo, além do smoke de publicação. |

## Questões que pedem decisão ou prova

- **Aprovado.** Produto, stack e infraestrutura de referência, incluindo `web/`, `pg` com SQL parametrizado e publicação transacional do acervo com reversão por ponteiro. Os projetos Neon de banco e mídia são separados, condicionados à disponibilidade gratuita e à validação prática. O experimento ancora a configuração da recuperação exata multilíngue. [Arquitetura](ARCHITECTURE.md) · [Decisões de recuperação](../research/retrieval-evaluation/PRODUCT-DECISIONS.md)
- **Detalhes propostos.** Resolução de referências no servidor, configuração de cache por versão e parâmetros iniciais de reservas, retenção e limites técnicos, conforme descritos na arquitetura. A contingência de imagens só entra diante de impedimento concreto. [Arquitetura](ARCHITECTURE.md)
- **A validar.** Luna no projeto e nos três idiomas, funcionamento do pool na Vercel, acesso aos projetos Neon Free e entrega do Object Storage sem cartão, transferência real e elegibilidade do Hobby. A transferência da Neon é a restrição de infraestrutura mais sensível. A capacidade de entrega das fotos ainda pode limitar a escala ou exigir a contingência. [Luna](https://developers.openai.com/api/docs/models/gpt-6-luna) · [Neon](https://neon.com/pricing) · [Vercel Hobby](https://vercel.com/docs/plans/hobby)
