# MuseumLens AI — Investigação do Smithsonian Open Access

**Consulta em 4 de dezembro de 2026, horário de Roma.** Exportação S3 observada de 30 de novembro de 2026. Unidades investigadas: National Museum of American History (NMAH) e National Air and Space Museum (NASM).

## Síntese

O Smithsonian Open Access sustenta o conceito de um museu digital com busca livre e exposições baseadas em objetos reais. A evidência mais forte está em **aviação e exploração espacial**, pela combinação de fotografias e narrativas, e em **instrumentação, história do cálculo, comunicações e eletrificação**, pelas relações documentadas entre peças do NMAH. Uma coleção de **100 mil objetos que atendam simultaneamente a relevância, diversidade, riqueza textual e fotografia reutilizável permanece uma hipótese**.

- Dos **369 registros** da análise, **130 (35,2%)** têm descrição narrativa, **135 (36,6%)** têm ao menos uma imagem explicitamente CC0 e **1** inclui um modelo digital 3D CC0. Todos têm título, identificador do catálogo, ARK e campo de direitos de metadados CC0.
- No sorteio geral, o NASM teve **98/100** registros com imagem CC0 e o NMAH, **1/100**. A busca direcionada encontrou um conjunto ilustrado relevante no NMAH. As proporções do sorteio descrevem o recorte observado.
- **260/369 (70,5%)** têm menos de 40 palavras de narrativa, incluindo os registros sem descrição. Esses itens ainda podem sustentar descoberta visual, filtros e comparações pontuais. Uma explicação histórica dependeria de evidência mais rica.
- A galeria reúne **27 objetos, 27 fotografias verificadas e links para dois modelos 3D**, com seleção deliberada de imagens e temas. [Galeria](gallery.html) · [Dados da curadoria](curated-objects.json)

## 1. Fontes, formatos e acesso

| Fonte | Confirmado nesta investigação | Uso mais prático |
| --- | --- | --- |
| [Registro AWS](https://registry.opendata.aws/smithsonian-open-access/) e [índice EDAN](https://smithsonian-open-access.s3.us-west-2.amazonaws.com/metadata/edan/index.txt) | S3 público em `us-west-2` com listagem e GET anônimos. Índices por unidade, incluindo [NMAH](https://smithsonian-open-access.s3.us-west-2.amazonaws.com/metadata/edan/nmah/index.txt) e [NASM](https://smithsonian-open-access.s3.us-west-2.amazonaws.com/metadata/edan/nasm/index.txt). Arquivos `.txt` com um objeto JSON por linha. O bucket também tem `images/`, `media/` e `3d/`. A AWS indica atualização semanal. | Fonte primária para leitura em lote dos metadados. O S3 aceitou intervalos de bytes na amostragem. |
| [API Smithsonian](https://edan.si.edu/openaccess/apidocs/) | Base `https://api.si.edu/openaccess/api/v1.0/`. `search` funcionou com o parâmetro `api_key=DEMO_KEY`. A documentação inclui `content/:id`, `stats`, busca por categoria, termos indexados, `start`, `rows` (0 a 1.000), `type`, `row_group`, ordenação e filtros `fqs`. Sem chave, a consulta recebeu 403. | Busca direcionada, contagens de consultas e atualização de registros específicos. Para uso regular, há [cadastro de chave](https://edan.si.edu/openaccess/signup/form). O [api.data.gov](https://api.data.gov/docs/developer-manual/) documenta 30 requisições/hora e 50/dia por IP com `DEMO_KEY`, e 1.000/hora como limite padrão de chaves regulares, sujeito ao serviço. |
| [GitHub Smithsonian/OpenAccess](https://github.com/Smithsonian/OpenAccess) | Arquivado em 21/05/2026. O próprio README registra a migração do arquivo em lote para AWS em 2021 e explica a divisão pelo prefixo de dois caracteres do hash. | Documentação histórica sobre o formato. |
| [Collections Search Center](https://collections.si.edu/), [Open Access](https://www.si.edu/openaccess) e catálogos dos museus | Interfaces públicas para pesquisa e consulta das fichas. Parte das páginas `si.edu` e dos destinos finais dos ARKs devolveu uma tela de verificação HTTP 403 ao cliente automatizado local. As páginas oficiais indexadas, a API, o S3, o resolvedor ARK e o IDS puderam ser consultados. | Navegação e conferência editorial. Usar os links das fontes e a API ou o S3 para coleta programática. |
| [Smithsonian IIIF](https://iiif.si.edu/) e [Voyager](https://smithsonian.github.io/dpo-voyager/explorer/usage/) | IDS entrega imagens. O IIIF oferece informações e transformações por URL. Voyager expõe visualizadores para pacotes 3D, e foram localizadas cenas e malhas no S3. | Carregar fotografias em tamanhos adequados e abrir modelos 3D quando a própria mídia tiver liberação. |

As páginas [Developer Tools](https://www.si.edu/openaccess/devtools) e [FAQ](https://www.si.edu/openaccess/faq) ainda mencionam o GitHub. Para coletar em lote, a indicação operacional é o S3 ativo. Na listagem, o NMAH tinha **256 shards não vazios, 2,510 GB** de JSONL, e o NASM, **256 shards, 251 não vazios, 11,626 MB**. Os tamanhos excluem os índices e usam unidades decimais. Os dois conjuntos foram publicados em 30/11/2026. [Registro AWS](https://registry.opendata.aws/smithsonian-open-access/) · [Índice oficial](https://smithsonian-open-access.s3.us-west-2.amazonaws.com/metadata/edan/index.txt)

### Identidade e estrutura dos registros

- `id` identifica a linha no EDAN e `url` é uma referência lógica como `edanmdm:nmah_1096762`. `content.descriptiveNonRepeating.record_ID` é o identificador do catálogo, como `nmah_1096762` ou `nasm_A19610048000`. Números de catálogo, inventário e aquisição ficam em `freetext.identifier[]` com rótulos próprios. Um número de aquisição pode corresponder a vários itens.
- `descriptiveNonRepeating.guid` traz o ARK resolvível, adequado para citar o registro original. `record_link` também aparece no NASM e, nos casos observados, repete o ARK. O resolvedor foi conferido pelo redirecionamento em quatro exemplos. Para links externos da galeria foi usada a forma HTTPS do ARK fornecido.
- `freetext` guarda pares rótulo–conteúdo, `indexedStructured` guarda facetas e `descriptiveNonRepeating` contém título, fonte, direitos e mídia. Campos, capitalização dos rótulos e granularidade variam por unidade. `hash`, `docSignature`, datas de atualização e localização no shard ajudam a rastrear snapshots. [EDAN](https://edan.si.edu/openaccess/docs/) · [Documentação da API](https://edan.si.edu/openaccess/apidocs/)

Para uma coleção ampla, a rota mais prática é **ler seletivamente o JSONL oficial das unidades relevantes**, filtrar por tipo, subcoleção, termos e relevância, e contar os objetos elegíveis por família antes de baixar mídia. O S3 evita paginação por relevância e limites da API. A API complementa o lote com busca direcionada e contagens, usando `unit_code`, `object_type`, `topic` e termos livres. A busca `media_usage:CC0` ajuda a localizar candidatos e o direito de cada mídia deve ser conferido no retorno. Por exemplo, `online_media_type:Images` retornou `nmah_556223` entre suas correspondências, mas a resposta Open Access desse próprio item não expôs nenhuma mídia. Conservar ARK, `record_ID`, papel da data e evidência da licença permite reproduzir as decisões em um novo snapshot. [API](https://edan.si.edu/openaccess/apidocs/) · [Índice S3](https://smithsonian-open-access.s3.us-west-2.amazonaws.com/metadata/edan/index.txt)

## 2. Como a amostra foi obtida

O script usou semente **42567**. No NMAH, escolheu 20 shards sem reposição e leu uma janela de 512 KiB com início aleatório em cada um, descartando linhas cortadas. No NASM, leu 48 shards não vazios inteiros, também sorteados sem reposição. Vieram **5.397** candidatos NMAH e **212** NASM do tipo `edanmdm`, com **12.864.831 bytes** de conteúdo JSONL transferidos. O manifesto em [sample-records.json](sample-records.json) registra intervalo, tamanho, ETag e modificação de cada shard. Cada registro mantém o JSON original, a fonte, o deslocamento em bytes e o estrato.

1. **Geral, 200 registros.** Sorteio de 100 por unidade, sem exigir foto, licença de mídia, tema ou descrição.
2. **Temático, 169 registros adicionais.** Busca por expressões em inglês sobre título, tipos e assuntos catalogados. Até 26 registros por tema, com alternância entre museus onde havia candidatos. Foram priorizados os temas com menos candidatos na atribuição e cada registro entrou uma única vez. As coincidências múltiplas continuam registradas. Nenhum filtro de imagem ou qualidade textual foi aplicado.
3. **Curadoria visual.** Seleção manual entre registros recuperados no S3 e resultados de uma busca da API com `media_usage:CC0`. Os objetos adicionais da API ficam em [curated-objects.json](curated-objects.json), com a consulta e os trechos originais que sustentam a seleção.

Os estratos equilibram a investigação e têm pesos diferentes da composição do acervo. A janela por bytes pode excluir com maior frequência linhas muito longas no NMAH. A amostra temática mede o que essa busca lexical encontrou nos shards, com lacunas de sinônimos, sobreposição e falsos positivos. A máquina eletrostática de Holtz caiu em computação por causa da faceta de matemática, e o protótipo GPS caiu em espaço. As contagens de categoria são úteis para testar a seleção, sem valor de censo. [Script](explore.py) · [Registros](sample-records.json)

| Tema atribuído | NMAH | NASM | Total | Com narrativa | Com ≥120 palavras | Com foto CC0 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Astronomia e exploração espacial | 5 | 7 | 12 | 9 | 4 | 6 |
| Física e instrumentos científicos | 8 | 1 | 9 | 6 | 3 | 1 |
| Medicina e biologia | 26 | 0 | 26 | 7 | 1 | 0 |
| Comunicação | 26 | 0 | 26 | 10 | 7 | 1 |
| Computação e matemática | 25 | 1 | 26 | 22 | 9 | 1 |
| Transportes e aviação | 13 | 13 | 26 | 16 | 13 | 14 |
| Navegação e medição do tempo | 13 | 13 | 26 | 5 | 1 | 13 |
| Energia e indústria | 18 | 0 | 18 | 4 | 3 | 0 |
| **Temático** | **134** | **35** | **169** | **79** | **41** | **36** |

## 3. Qualidade textual e metadados

### Narrativa e evidência disponível

A contagem usa as notas descritivas, históricas e de propósito identificadas pelos rótulos, como `Description (Brief)`, `Summary` e `Long Description`. Exclui localização de exposição, chamadas de crowdsourcing e ficha física. Remove duplicatas exatas de parágrafo dentro da ficha. Os limiares de 40 e 120 palavras servem como indicadores de triagem. A classificação qualitativa exige leitura do conteúdo.

| Estrato | Registros | Narrativa presente | Ausente ou <40 palavras | ≥120 palavras | Mediana e média entre descritos |
| --- | ---: | ---: | ---: | ---: | ---: |
| Geral NMAH | 100 | 15 | 90 | 3 | 61 / 77,27 |
| Geral NASM | 100 | 36 | 66 | 25 | 150 / 444,92 |
| Temático NMAH | 134 | 60 | 86 | 26 | 100,5 / 152,82 |
| Temático NASM | 35 | 19 | 18 | 15 | 729 / 735,74 |
| **Todos** | **369** | **130** | **260** | **69** | **129 / 310,18** |

Entre os 130 descritos, o intervalo foi de **8 a 1.952 palavras**, com p25 de 59, p75 de 322 e p90 de 869. Incluindo as fichas sem narrativa, a mediana cai a **zero** e a média a **109,28**. Fichas com descrição física detalhada podem ajudar a comparar materiais ou formato mesmo quando a narrativa falta. Textos longos às vezes repetem tópicos entre resumo e descrição longa.

- **Alta.** O Wright Flyer tem data, contexto de pesquisa, descrição técnica, histórico de restaurações e uso de componentes. A ficha da segunda mesa de controle do cíclotron de Berkeley tem 1.274 palavras de narrativa sobre uso, componentes e construção. O ano de 1944 aparece apenas na nota. [Wright Flyer, `nasm_A19610048000`](https://n2t.net/ark:/65665/nv9aa91e7c2-85b2-4904-aff0-d990694b6f1d) · [Cíclotron, `nmah_700148`](https://n2t.net/ark:/65665/ng49ca746b2-7118-704b-e053-15f76fa0b4fa)
- **Média.** O relé de corrente simples da Western Union tem 69 palavras e explica a retransmissão de pulsos enfraquecidos. Serve para responder como um relé ajuda a ampliar o alcance do telégrafo. A ficha deixa em aberto quando este exemplar foi fabricado ou instalado. [Relé, `nmah_890853`](https://n2t.net/ark:/65665/ng49ca746a7-1f4d-704b-e053-15f76fa0b4fa)
- **Baixa para explicações.** O indicador de posição de flape `nasm_A19602834000` tem fabricante, materiais, medidas e sete imagens, com narrativa vazia e data ausente. Um exemplar intitulado *certified proof* tem identificadores, mas o título genérico e a falta de narrativa dão pouca base para uma resposta histórica. [Indicador, `nasm_A19602834000`](https://n2t.net/ark:/65665/nv98da64ca0-4aee-4624-bf57-0535f2574364) · [Prova, `nmah_1687222`](https://n2t.net/ark:/65665/ng49ca746af-c4ee-704b-e053-15f76fa0b4fa)

Foram encontrados **369 IDs de catálogo distintos**, **17 grupos de título normalizado repetido** envolvendo **61 registros** e nenhuma repetição exata do par título normalizado e narrativa presente. Há séries próximas com inventários distintos, como 20 fichas *certified proof* e quatro intituladas *Voltmeter / Ammeter, German*. Comparar o inventário e a série antes de agrupar ou excluir preserva peças diferentes. O algoritmo não mede similaridade semântica nem detecta paráfrases. A curadoria também encontrou a mesma foto de conjunto listada tanto na ficha da seringa quanto na da vacina de Salk, um exemplo de relação muitos-para-muitos. [Prova `nmah_1544641`](https://n2t.net/ark:/65665/ng49ca746b0-3b20-704b-e053-15f76fa0b4fa) · [Voltímetro `nasm_A19602791000`](https://n2t.net/ark:/65665/nv94a28770d-c307-4766-a061-66ef747767ac) · [Seringa e vacina](curated-objects.json)

Uma heurística de título e tipo marcou **26 registros com sinais de modelo físico**, **1 réplica explícita** e nenhuma reprodução explícita. Isso é uma triagem lexical: *Model 47* é uma designação industrial e um *patent model* é um artefato histórico de patente. O termômetro `nmah_1184009` é uma réplica moderna de um instrumento florentino do século XVII. O Hubble `nasm_A19830233000` é um modelo físico a 1:5 do módulo de suporte. Os tubos `nmah_1287485` foram feitos depois da desativação do ENIAC e servem para exibição. Essas distinções afetam o que se pode afirmar sobre uso, data ou originalidade. [Termômetro](https://n2t.net/ark:/65665/ng49ca746aa-423e-704b-e053-15f76fa0b4fa) · [Modelo do Hubble](https://n2t.net/ark:/65665/nv934b60e0f-1aa6-4246-96ac-cec566f3a069) · [Tubos ENIAC](https://n2t.net/ark:/65665/ng49ca746ab-aaac-704b-e053-15f76fa0b4fa)

### Campos que podem sustentar exploração

Os números indicam presença, antes de revisão da correção ou normalização dos valores. Cada coluna geral tem denominador 100, e a coluna total tem denominador 369.

| Campo ou indício | Geral NMAH | Geral NASM | Total | Potencial e cautela |
| --- | ---: | ---: | ---: | --- |
| `id`, `record_ID`, título e ARK, cada um | 100 | 100 | 369 | Referências, deduplicação por identidade e citação. Título pode ser genérico ou conter HTML. |
| Data em `freetext.date` ou `indexedStructured.date` | 49 | 35 | 166 | Linha do tempo com intervalos, aproximações e papel da data. `nmah_1167177` diz meados do séc. XIX no texto e tem a faceta `1900s`. |
| Pessoa ou instituição em `name` | 54 | 85 | 234 | Comparação por agente, com o papel preservado. |
| Nome com rótulo de fabricação, invenção ou papel afim | 35 | 85 | 209 | Relacionar fabricantes, inventores e oficinas. A heurística inclui papéis próximos e não confere autoridade de nomes. |
| Local textual / coordenadas | 39 / 36 | 99 / 0 | 213 / 76 | Facilita filtro de origem e uso onde o rótulo permite. Coordenadas podem apontar ao centro de um país. |
| Material detectável em `physicalDescription` | 47 | 96 | 237 | Material e ferramental para comparação. Regra usa rótulo ou qualificador reconhecível. NASM frequentemente fornece uma lista textual. |
| Tipo de objeto | 100 | 100 | 369 | Filtro com mapeamento de variantes e distinção entre objeto, componente e acervo documental. |
| Assunto ou palavra-chave em `topic` | 38 | 32 | 160 | Busca facetada e relações iniciais, com vocabulário de unidades diferentes. |
| Indício de disciplina em `topic` | 0 | 12 | 49 | Regra limitada a termos como física, astronomia, engenharia e medicina em inglês. Não existe disciplina normalizada comum na amostra. |
| Coleção, grupo ou localização em `setName` | 99 | 100 | 368 | Descoberta por subcoleção, tema ou exposição. Os rótulos são necessários para distinguir os papéis. |
| Crédito em `creditLine` | 40 | 94 | 242 | Identifica doador, transferência ou crédito quando descritos. Não houve rótulo explícito de proveniência nas notas, nomes ou créditos examinados. A cadeia de custódia pode aparecer na narrativa. |
| `record_link` além do ARK | 0 | 100 | 135 | Atalho quando fornecido. O ARK tem cobertura maior. |

## 4. Imagens, 3D e direitos

| Grupo | Com imagem | Com imagem CC0 | Com ≥2 imagens CC0 | Com 3D CC0 |
| --- | ---: | ---: | ---: | ---: |
| Geral NMAH | 1/100 | 1/100 | 0 | 0 |
| Geral NASM | 98/100 | 98/100 | 97 | 0 |
| Temático NMAH | 2/134 | 2/134 | 1 | 0 |
| Temático NASM | 34/35 | 34/35 | 33 | 1 |
| **Total** | **135/369** | **135/369** | **131/369** | **1/369** |

A contagem de imagem exige item `Images` com URL de conteúdo ou miniatura. São **983 referências de imagem com IDs distintos**, todas explicitamente CC0. Os 135 registros ilustrados também têm recursos de imagem com variantes declaradas, como miniatura, tamanho de tela e JPEG ou TIFF de alta resolução quando disponibilizados. Essa cobertura mede o que o export Open Access entregou. A ausência de mídia pode refletir restrição, ausência de digitalização ou diferença de publicação. O arquivo, o catálogo público e o índice de busca têm superfícies diferentes. [FAQ](https://www.si.edu/openaccess/faq) · [Developer Tools](https://www.si.edu/openaccess/devtools)

| Camada | Campo e decisão prática |
| --- | --- |
| Metadados do registro | `content.descriptiveNonRepeating.metadata_usage.access` foi `CC0` em 369/369. O campo se aplica ao conteúdo textual e aos dados do registro. |
| Fotografia ou outra mídia | Em `descriptiveNonRepeating.online_media.media[]`, conferir `type`, `usage.access` e o identificador da mídia. `content`, `thumbnail`, `idsId`, `guid` e `resources[]` dão acesso ao arquivo e a suas variantes. Para publicação automática, exigir `CC0` na mídia específica. Direitos ausentes ou condições de uso pedem revisão. |
| Modelo digital 3D | Na lista de mídia, o tipo observado foi `3d_voyager`, com `id` de pacote, `usage.access` próprio, visualizador em `content` e arquivos em `resources[]`. Uma foto aberta, um modelo físico ou o rótulo de direitos do objeto não estabelecem o direito sobre a malha digital. |

O Smithsonian permite reutilização CC0 inclusive comercial, no âmbito de direitos autorais. A FAQ recomenda crédito e link, e os termos tratam separadamente direitos de terceiros, marcas, privacidade e ativos com condições de uso. Os links externos da galeria são identificados em texto e as fotos têm crédito institucional pelo registro e pelo museu. [FAQ](https://www.si.edu/openaccess/faq) · [Termos de uso](https://www.si.edu/termsofuse)

### Acesso direto e inspeção visual

As **27 URLs** da galeria responderam com **HTTP 200**, JPEG decodificável e CORS `*` em uma requisição com origem externa. Os derivados IDS usam `deliveryService?id=…&max=640`. O total verificado foi de **1.005.450 bytes** para as fotos escolhidas, com **18.122 a 73.900 bytes** por imagem. Em dois itens, `max=150` e `max=1200` entregaram dimensões diferentes e mantiveram a proporção. Um `info.json` do IIIF respondeu por HTTPS e informou o serviço de imagem, e o IDS devolveu `Cache-Control: max-age=3600` nos exemplos de escala. [IDS do Wright Flyer](https://ids.si.edu/ids/deliveryService?id=NASM-NASM2022-00100A-000001&max=640) · [Exemplo de IIIF](https://ids.si.edu/ids/iiif/NASM-SI-2005-35237/info.json) · [Documentação IIIF](https://iiif.si.edu/)

A inspeção de **36 vistas candidatas** permitiu escolher enquadramentos legíveis e alternar fundos claros, escuros e fotos de exposição. Em uma segunda inspeção de **10 imagens do estrato geral** — a única disponível no NMAH e nove sorteadas no NASM, a 260 px — apareceram boas vistas de aeronaves e instrumentos, fotos de inventário com sobra de fundo e mostradores pequenos, e uma foto de exposição com iluminação irregular. O fundo neutro e a ausência de recorte da galeria preservam o contorno de objetos longos ou verticais.

A incorporação direta de JPEGs CC0 é **tecnicamente viável nos casos conferidos**. As fontes consultadas autorizam reutilização dos ativos CC0 e link por texto, sem compromisso publicado de disponibilidade, desempenho, quota de IDS ou hotlinking em escala. Para uma aplicação pública, vale combinar links de fonte permanentes, imagens redimensionadas e a possibilidade de guardar cópias CC0 selecionadas com os identificadores e a licença, caso a disponibilidade do host se torne um problema. [FAQ](https://www.si.edu/openaccess/faq) · [Termos](https://www.si.edu/termsofuse)

O **Wright Flyer** tem pacote `d8c62e5e-4ebc-11ea-b77f-2e728ce88125` CC0 no registro NASM. A **chave Morse-Vail** tem pacote `ed99f44d-3c60-4111-b666-e2908e1b64ef` CC0 no registro da API e aparece entre os destaques 3D de Open Access. O portal 3D da chave combina um cabeçalho genérico de condições de uso com texto que declara domínio público do arquivo. O campo EDAN do pacote é a evidência específica preservada. Os dois visualizadores responderam 200 e os GLBs leves responderam 206 aos primeiros 12 bytes, com assinatura `glTF` e tamanhos totais declarados de **630.156** e **1.344.184 bytes**, respectivamente. A galeria faz apenas links externos para esses modelos. Os pacotes também podem incluir glTF, OBJ, USDZ, texturas e cenas Voyager, com tamanhos e formatos distintos. [Wright Flyer no NASM](https://airandspace.si.edu/collection-objects/1903-wrightflyer/nasm_A19610048000) · [Morse-Vail no portal 3D](https://3d.si.edu/object/3d/ed99f44d-3c60-4111-b666-e2908e1b64ef) · [Destaques Open Access 3D](https://www.si.edu/spotlight/openaccesshighlights)

## 5. Texto para embeddings e custo inicial

O script concatena título, tipos, datas, pessoas e instituições com papéis, lugares, assuntos, materiais reconhecidos e narrativa original. O texto recebe rótulos curtos, remoção de HTML, normalização de espaços e eliminação de valores repetidos dentro de cada seção. Identificadores, URLs, direitos, dimensões, créditos e dados de exibição ficam fora da contagem. Os números são contagens locais de tokens com `tiktoken 0.14.0` e `cl100k_base`, codificação indicada pela OpenAI para a geração 3 de embeddings. Os registros foram contados uma vez no idioma original, predominantemente inglês. [Guia de embeddings](https://developers.openai.com/api/docs/guides/embeddings)

| Grupo | Média | Mediana | Mín. | P25 | P75 | P90 | Máx. |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Geral NMAH | 63,32 | 38 | 10 | 27 | 60 | 140 | 361 |
| Geral NASM | 278,98 | 71,5 | 36 | 56 | 220 | 943 | 2.427 |
| Temático NMAH | 143,26 | 62,5 | 8 | 33 | 170 | 282 | 1.773 |
| Temático NASM | 600,94 | 88 | 41 | 66 | 930 | 1.285 | 2.552 |
| Temático total | 238,05 | 69 | 8 | 41 | 232 | 623 | 2.552 |
| **Amostra completa** | **201,79** | **62** | **8** | **40** | **160** | **391** | **2.552** |

Os dois modelos permaneciam disponíveis na documentação consultada. Preços padrão de entrada por milhão de tokens: **US$ 0,02** para `text-embedding-3-small` e **US$ 0,13** para `text-embedding-3-large`. O cenário abaixo replica a média temática observada de `40.230 / 169` tokens por objeto. Custos em USD correspondem a uma passagem. [Tabela de preços da API](https://developers.openai.com/api/docs/pricing) · [Modelo small](https://developers.openai.com/api/docs/models/text-embedding-3-small) · [Modelo large](https://developers.openai.com/api/docs/models/text-embedding-3-large)

| Objetos | Tokens estimados | Small | Large |
| ---: | ---: | ---: | ---: |
| 10.000 | 2.380.473 | US$ 0,05 | US$ 0,31 |
| 50.000 | 11.902.367 | US$ 0,24 | US$ 1,55 |
| 100.000 | 23.804.734 | US$ 0,48 | US$ 3,09 |

Como análise de sensibilidade, 100 mil objetos com o perfil textual geral do NMAH dão **6,33 milhões de tokens**, cerca de **US$ 0,13 / US$ 0,82**. Com o perfil geral do NASM, dão **27,90 milhões**, cerca de **US$ 0,56 / US$ 3,63**. Uma seleção que privilegie narrativas longas pode superar esses cenários. Consultas de usuários, textos em vários idiomas, divisões com sobreposição, reprocessamento, armazenamento e geração de respostas são custos à parte. A recuperação multilíngue entre consulta em português ou italiano e ficha em inglês ainda precisa de avaliação. A investigação fez somente tokenização local.

## 6. Oito experiências sustentadas por registros reais

Os exemplos usam as fichas do [sorteio e da amostra temática](sample-records.json) e objetos complementares da [curadoria](curated-objects.json). Busca semântica pode recuperar candidatos em linguagem natural. Filtros e código determinístico podem ordenar cronologias, exibir medidas, agrupar séries e montar listas temáticas quando há metadados consistentes. A síntese de explicações ou de uma exposição com afirmações cruzadas se beneficia de RAG com trechos citáveis e indicação de lacunas.

| Consulta possível | Objetos e informações verificáveis | Relações sustentadas e limites | Capacidade necessária |
| --- | --- | --- | --- |
| **Que instrumentos foram feitos para observar o céu, no solo e a partir do espaço?** | O telescópio de Cutts tem objetiva acromática e uma ocular identificada como astronômica. O espectrógrafo solar foi desenvolvido no pós-guerra para voar em foguete. O modelo do Hubble representa o módulo de suporte, incluindo porta de abertura e painéis solares. [Telescópio `nmah_1167177`](https://n2t.net/ark:/65665/ng49ca746aa-010d-704b-e053-15f76fa0b4fa) · [Espectrógrafo `nmah_1817477`](https://n2t.net/ark:/65665/ng49ca746b2-7604-704b-e053-15f76fa0b4fa) · [Hubble `nasm_A19830233000`](https://n2t.net/ark:/65665/nv934b60e0f-1aa6-4246-96ac-cec566f3a069) | As fichas documentam três abordagens de observação. O Hubble da ficha é modelo e o espectrógrafo foi projetado para voo. Um vínculo de descendência técnica ou o voo deste exemplar exigiria fonte adicional. | Busca para descobrir. RAG para explicar diferenças com evidências. |
| **Como mudaram os microscópios de bolso e de bancada entre os séculos XVIII e XIX?** | O microscópio de bolso de 1730–1760 tem rosca, estojo, lentes e lâminas. O composto monocular de início do séc. XIX tem foco por cremalheira, platina e espelho. O Lerebours de 1829 tem foco deslizante e base de três pés. [Bolso `nmah_994345`](https://n2t.net/ark:/65665/ng49ca746ab-142a-704b-e053-15f76fa0b4fa) · [Monocular `nmah_1350392`](https://n2t.net/ark:/65665/ng49ca746ac-b018-704b-e053-15f76fa0b4fa) · [Lerebours `nmah_728052`](https://n2t.net/ark:/65665/ng49ca746a5-79a7-704b-e053-15f76fa0b4fa) | Forma, portabilidade, foco e suporte são comparáveis. A cronologia dos objetos não estabelece quando cada design se tornou predominante. A ficha traz ressalva sobre atribuir a invenção a Wilson. | Datas e filtros para o percurso. RAG para comparar mecanismos. |
| **O que a eletricidade tornou possível entre o telégrafo e o telefone?** | A Morse-Vail gerava sinais codificados em uma linha. O relé retransmitia pulsos atenuados desde uma fonte local. O telefone experimental de Bell tinha eletroímã e associação com uma patente de telegrafia. [Chave `nmah_1096762`](https://n2t.net/ark:/65665/ng49ca746a9-46b1-704b-e053-15f76fa0b4fa) · [Relé `nmah_890853`](https://n2t.net/ark:/65665/ng49ca746a7-1f4d-704b-e053-15f76fa0b4fa) · [Bell `nmah_689864`](https://n2t.net/ark:/65665/ng49ca746a5-1e5f-704b-e053-15f76fa0b4fa) | O acervo sustenta a comparação entre codificar, repetir e transmitir sinais acústicos via eletricidade. A ligação histórica a descobertas individuais de eletromagnetismo exigiria publicações ou outras fichas. | Busca semântica para candidatos. RAG para uma resposta sobre os papéis de cada objeto. |
| **Como navegadores estimavam posição antes do GPS?** | O cronômetro Bond sustenta a longitude pelo tempo. A bússola solar de Reeder combina referências magnéticas e solares. O B-3 dependia de referências visuais e deriva de medidores Gatty. O Garmin GPS 155 é um protótipo de 1994 com ficha curta. [Bond `nmah_856140`](https://n2t.net/ark:/65665/ng49ca746ab-9498-704b-e053-15f76fa0b4fa) · [Reeder `nmah_1167860`](https://n2t.net/ark:/65665/ng49ca746aa-16ec-704b-e053-15f76fa0b4fa) · [B-3 `nasm_A19500075025`](https://n2t.net/ark:/65665/nv99f4db6f0-3c86-4bde-9642-0d559c7de13d) · [Garmin `nasm_A19950010000`](https://n2t.net/ark:/65665/nv99b5eb5cf-4d5b-4cec-8656-38ac40942b67) | Os objetos exemplificam métodos em ambientes diferentes. O B-3 não tem data catalogada, e uma explicação do funcionamento do GPS exige outra fonte. | Filtros para meio e período. RAG para sintetizar os métodos documentados. |
| **Que objetos contam a história dos primeiros testes da vacina contra a poliomielite?** | A ficha da amostra Mahoney descreve a fase de pesquisa em 1952. A seringa é identificada como a usada por Jonas Salk nos testes. [Amostra `nmah_874829`](https://n2t.net/ark:/65665/ng49ca746ac-02f3-704b-e053-15f76fa0b4fa) · [Seringa `nmah_734498`](https://n2t.net/ark:/65665/ng49ca746a5-866b-704b-e053-15f76fa0b4fa) | As duas fichas identificam o mesmo pesquisador e a mesma etapa da pesquisa. O objeto exato usado em uma ocasião, a avaliação clínica e a história posterior da vacinação pedem fontes adicionais. | Agrupamento por pessoa e tema. RAG para narrativa histórica com fontes. |
| **Monte uma exposição da régua de cálculo à computação eletrônica.** | Fuller tem discos e escalas para calendário e cálculo. O aritmômetro de Thomas usa tambor escalonado. A Monroe LA 200 é elétrica e preserva um mecanismo de cálculo. Os tubos de exibição se encaixam no ENIAC, mas são posteriores a seu funcionamento. [Fuller `nmah_1127592`](https://n2t.net/ark:/65665/ng49ca746aa-a800-704b-e053-15f76fa0b4fa) · [Thomas `nmah_690692`](https://n2t.net/ark:/65665/ng49ca746a5-0dd5-704b-e053-15f76fa0b4fa) · [Monroe `nmah_690576`](https://n2t.net/ark:/65665/ng49ca746a5-0ccb-704b-e053-15f76fa0b4fa) · [Tubos `nmah_1287485`](https://n2t.net/ark:/65665/ng49ca746ab-aaac-704b-e053-15f76fa0b4fa) | É possível comparar cálculo por escala, mecanismos aritméticos e a presença de válvulas em computadores. Para documentar a arquitetura do ENIAC, seria necessário incluir uma ficha da máquina ou fonte técnica. | Ordenação e curadoria para a lista. RAG para textos de sala citados. |
| **Como uma lâmpada demonstrada em laboratório se relaciona com a geração de eletricidade?** | A ficha da lâmpada Edison descreve a demonstração de 1879. O dínamo tipo Z tem capacidade indicada em número de lâmpadas e a ficha o associa ao sistema de iluminação. O dínamo Seeley documenta outra solução de corrente contínua. [Lâmpada `nmah_704361`](https://n2t.net/ark:/65665/ng49ca746a5-3705-704b-e053-15f76fa0b4fa) · [Dínamo Z `nmah_1287625`](https://n2t.net/ark:/65665/ng49ca746ab-ac45-704b-e053-15f76fa0b4fa) · [Seeley `nmah_709444`](https://n2t.net/ark:/65665/ng49ca746ac-138b-704b-e053-15f76fa0b4fa) | A conexão entre demanda de iluminação e geração está no texto. As fichas não documentam o uso do exemplar Z na demonstração de 1879 ou colaboração entre Edison e Seeley. | Pessoa, componentes e busca para relacionar. RAG para explicar o sistema com ressalvas sobre os exemplares. |
| **Que soluções de engenharia aeronáutica foram abandonadas ou substituídas?** | A ficha do Bell Model 30 descreve um arranjo de controles abandonado e a passagem ao Model 47. A ficha do Curtiss Challenger registra substituições por proprietários devido a vibrações. [Bell `nasm_A19650240000`](https://n2t.net/ark:/65665/nv945f0c72c-4599-4edd-9737-deae08e8385b) · [Curtiss `nasm_A19490008000`](https://n2t.net/ark:/65665/nv9a85efef3-ff17-4a45-891e-f3ba420f7893) | São dois casos documentados de substituição, em escalas diferentes. Frequência, adoção no setor e causas gerais dependeriam de série maior e fontes adicionais. | Busca textual e semântica para recuperar casos. RAG para comparar as causas descritas. |

## 7. Viabilidade de escala e decisão recomendada

### Fatos confirmados

- O portal Open Access anuncia **mais de 5,2 milhões de itens digitais 2D e 3D** em toda a instituição. O NMAH informa **mais de 1,7 milhão de objetos físicos** e a página de história do NASM informa **mais de 78 mil**. Esses números medem universos diferentes do índice e da seleção temática. [Open Access](https://www.si.edu/openaccess) · [Acervo NMAH](https://www.americanhistory.si.edu/collections) · [História NASM](https://airandspace.si.edu/about/history)
- As consultas API `q=unit_code:NMAH` e `q=unit_code:NASM` retornaram **1.318.806** e **1.012** registros, respectivamente, com o grupo padrão de objetos. Acrescentar `online_media_type:Images` retornou **707.978** e **996** correspondências. Como há correspondências sem mídia no JSON Open Access, esses valores são contagens de índice e não contagens de imagens reutilizáveis. A busca direcionada NMAH de **22 termos** com `media_usage:CC0` retornou **2.617** registros; entre 160 retornados para observação, foram identificadas **450 referências de imagem CC0 e três referências 3D CC0**. Houve resultados fora de tema e predomínio de modelos de máquinas de costura na primeira parte das respostas. A consulta exata está no [JSON da curadoria](curated-objects.json). [API oficial](https://edan.si.edu/openaccess/apidocs/)
- A amostra temática teve mais registros narrativos em computação e matemática e mais fotografias abertas em transportes e aviação, navegação e espaço, em contagens absolutas. As fotografias de navegação do NASM frequentemente representam painéis e indicadores com pouco contexto. Busca dirigida na API confirmou boas imagens NMAH de óptica, medicina histórica, comunicação, cálculo e eletrificação. [Amostra](sample-records.json) · [Curadoria](curated-objects.json)

### Avaliação preliminar

**Volume bruto:** há margem no NMAH para triagem de uma coleção ampla. O fluxo Open Access observado do NASM é pequeno diante de 100 mil e funciona como núcleo temático ilustrado, especialmente para aviação e espaço. **Volume relevante:** a pesquisa confirma matéria-prima para uma coleção temática diversa, mas não quantifica quantos itens passariam por um filtro mais abrangente. **Volume relevante, bem descrito e com foto CC0:** a meta de 100 mil deve ficar em aberto. Elevar o volume de um único tipo pode preencher a contagem rapidamente, com experiência de exploração repetitiva.

Para selecionar, dar prioridade a objetos e representações materiais bem identificadas, com ARK e uma função, um período, um contexto histórico ou uma relação que se possa demonstrar. Para conjuntos destinados a destaque visual, exigir mídia específica CC0 e legibilidade. Registros com texto curto podem ter valor quando completam uma série, quando a foto revela um aspecto comparável ou quando outra ficha explica o contexto. Agrupar itens muito próximos por série, tipo, fabricante e período. Usar inventário, semelhança textual e ID de imagem para rever duplicações. Diferenciar peça, componente, modelo de patente, protótipo, réplica, reprodução e imagem do acervo. Excluir ruído temático e evitar que variações de um único modelo, selos, provas gráficas ou anexos de patente dominem a coleção.

As categorias ganham precisão com facetas independentes para **função**, **disciplina**, **época**, **fabricante** e **natureza do objeto**. Vale explorar subtemas como observação do céu, missões espaciais, propulsão, instrumentação de voo, cálculo analógico e digital, registro e transmissão de sinais, e geração e uso de energia. A separação evita forçar objetos como um GPS de aviação ou uma régua para telecomunicações a caber em um só tema.

A expansão mais proveitosa seria seletiva. O **National Museum of Natural History** pode ampliar ciências naturais com meteoritos, fósseis e espécimes ligados a descobertas. O **National Postal Museum** tem objetos de operações e infraestrutura postal úteis para a história da comunicação. A **Dibner Library**, do Smithsonian Libraries and Archives, oferece livros e manuscritos históricos como fontes de contexto. Essas sugestões são hipóteses de complementaridade, sem avaliação quantitativa de direitos ou cobertura neste estudo. [Coleções Smithsonian](https://www.si.edu/newsdesk/factsheets/smithsonian-collections) · [National Postal Museum](https://postalmuseum.si.edu/collections/) · [Guia Dibner](https://library.si.edu/research/history-science-technology)

**Recomendação.** Prosseguir com o conceito e tratar a escala como resultado da seleção. Os agrupamentos mais promissores são a aviação e exploração espacial do NASM, acompanhadas por objetos de óptica e medição, cálculo, telecomunicações e eletrificação do NMAH. O principal risco é confundir volume de catálogo com volume de explicações verificáveis e de mídia aberta. Dados mínimos podem sustentar descoberta e comparação, enquanto os textos mais ricos sustentam as histórias. Para validar a escala em uma próxima investigação, contar a interseção de relevância, diversidade, suficiência textual e licenças por tema e unidade, com verificação manual de falsos positivos e séries dominantes.

## 8. Arquivos e reprodução

- [sample-records.json](sample-records.json) — manifesto S3 e 369 registros brutos usados no cálculo.
- [curated-objects.json](curated-objects.json) — 27 objetos, descrição original para conferência, justificativa, fonte, data com contexto e evidência de mídia/licença.
- [gallery.html](gallery.html) — HTML estático com imagens remotas, títulos, data, temas e links. Abre como arquivo local e precisa de rede para carregar imagens e acessar fontes.
- [explore.py](explore.py) — sorteio limitado, procedência, análise textual, contagem de mídias e tokens. Python 3 e `tiktoken==0.14.0` para a análise. A primeira inicialização do tokenizer pode baixar seu vocabulário público.

A coleta e a análise foram executadas separadamente. A conferência final verificou a integridade dos JSONs, a unicidade dos IDs, os totais por estrato e a correspondência das 27 imagens e dos links da galeria com a curadoria. A análise lê o snapshot local. A coleta consulta o snapshot que estiver publicado na AWS e pode retornar objetos diferentes quando os shards forem atualizados.

```bash
python3 research/smithsonian/explore.py --sample-only --out /tmp/smithsonian-sample.json
python3 research/smithsonian/explore.py --analyze-only
```
