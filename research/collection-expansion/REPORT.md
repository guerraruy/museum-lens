# MuseumLens AI — Ampliação do acervo visual

Investigação concluída em 5 de dezembro de 2026.

**Incorpore o Deutsches Museum como segunda fonte principal e avance primeiro para 2.000 objetos ilustrados.** A base sustenta uma meta editorial de **5.000**, com expansão posterior para **10.000** se a entrega das imagens e a cobertura temática se mantiverem. **25.000** cabem na triagem quantitativa, mas seriam dominados pelas fichas alemãs e teriam cerca de 60% de objetos sem narrativa. **50.000 e 100.000** excedem o acervo visual identificado.

O censo alemão encontrou **56.373 fichas únicas**, **36.544 potencialmente relevantes**, **35.620 relevantes com imagem declarada CC BY-SA 4.0** e **32.225 candidatas à exploração visual**. São **6.458** fichas relevantes com imagem aberta e evidência textual e **1.326** prioritárias. O ganho central está no material visual de computação, eletrônica, microscopia, instrumentação médica, relógios e automação. A [galeria](gallery.html) reúne **30 objetos revisados**, 26 alemães e quatro de unidades adicionais do Smithsonian.

## Deutsches Museum

O Zenodo apontava o registro **23390321**, versão **2026Q2**, como o mais recente da série na data da consulta. A publicação está datada de 1º de julho de 2026. A ficha técnica anuncia periodicidade trimestral. Cada publicação é uma cópia estática citável. O pacote compactado tem **23.242.850 bytes** e a ficha técnica, **235.040 bytes**. O conteúdo XML soma **584.708.326 bytes** descompactados. O cálculo leu um membro por vez diretamente do TAR e examinou todos os **56.373 XMLs UTF‑8** em LIDO 1.1. O MD5 do arquivo coincide com o publicado. O censo encontrou IDs, inventários e URLs publicados distintos, sem falhas de parsing. O arquivo não inclui fotografias nem modelos, somente referências. [Zenodo](https://zenodo.org/records/23390321) · [Endpoint da versão mais recente](https://zenodo.org/api/records/23390321/versions/latest) · [Datasheet oficial](https://zenodo.org/records/23390321/files/Datasheet%20for%20Deutsches%20Museum%20Object%20Collection%20Metadata.pdf)

A regra combina a árvore de classificação institucional `dm:fasy` com títulos, assuntos e, nos ramos amplos, indícios de relação técnica. Os temas se sobrepõem. Fotografia, impressão e manufatura exigem confirmação lexical adicional nos ramos mais amplos. Séries explicitamente generalistas, como carros de brinquedo e efêmera, ficam fora. O mecanismo mantém vínculos entre navegação e aviação, eletrônica e medição, robótica e computação. A regra ainda aceita itens de inventário associados a instrumentos e dispositivos, como materiais de exposição ou acessórios classificados na mesma família. Ao mesmo tempo, pode perder objetos técnicos em ramos excluídos. As contagens de relevância são o resultado dessa heurística sobre todo o lote.

### Imagens, textos e interseções

| Indicador | Lote bruto | Relevantes |
| --- | ---: | ---: |
| Fichas | 56.373 | 36.544 |
| Identidade, título e fonte | 56.373 | 36.544 |
| Metadados licenciados | 56.373 | 36.544 |
| Imagem referenciada com licença aberta | 55.375 | 35.620 |
| Múltiplas imagens abertas | 44.009 | 28.642 |
| Com modelo 3D aberto | 187 | 169 |
| Narrativa substantiva | 9.836 | 9.155 |
| Especificação ou indício técnico | 6.363 | 5.556 |
| Com data útil em evento | 31.308 | 23.542 |
| Com agente de produção, invenção ou projeto | 10.190 | 9.162 |
| Imagem e narrativa ≥40 palavras | 6.214 | 5.752 |
| Imagem e narrativa ≥120 palavras | 1.856 | 1.713 |
| A · exploração visual | 32.225 | 32.225 |
| B · tolerância a ficha sem foto | 6.557 | 6.557 |
| B · com imagem aberta | 6.458 | 6.458 |
| B · sem imagem aberta | 99 | 99 |
| C · prioridade editorial | 1.326 | 1.326 |

| Narrativa substantiva | Lote bruto | Relevantes |
| --- | ---: | ---: |
| Sem narrativa | 46.537 | 27.389 |
| 1–39 palavras | 3.535 | 3.323 |
| 40–119 | 4.420 | 4.096 |
| 120–299 | 1.682 | 1.542 |
| ≥300 | 199 | 194 |

Todos os **172.871 recursos de imagem** e os **190 recursos 3D** trazem **CC BY-SA 4.0** no crédito do recurso. Os 3D referenciam 143 recursos GLB e 47 SOG, que podem representar formatos diferentes do mesmo objeto. Não foram observados ativos CC0, PDM, CC BY sem ShareAlike, restritos ou com marcador ausente nesse export. São contagens das declarações do arquivo. O lote publicado pode omitir mídias restritas, e o tipo LIDO `image` abrange vistas de inventário e digitalizações além de fotografias. A licença está no `rightsResource/creditLine`. O detentor e, quando informado, o fotógrafo ou produtor ficam no crédito. O campo de texto do registro declara CC BY-SA 4.0 em todas as fichas. Não observei licença autônoma por nota descritiva. O licenciamento do pacote publicado cobre os metadados fornecidos e não transfere direitos de publicações, textos externos ou outros recursos vinculados. [Zenodo e ficha técnica](https://zenodo.org/records/23390321) · [Política do portal anunciada pelo museu](https://blog.deutsches-museum.de/2022/03/11/relaunch-deutsches-museum-digital)

**36.905 fichas** tinham um aviso editorial padronizado, com cerca de 112 palavras. A contagem narrativa exclui esse aviso e notas administrativas identificáveis. Usa `context` e contabiliza `techdata` separadamente. Há **9.836 narrativas substantivas** no lote bruto e **9.155** entre as fichas relevantes. Datas e fabricantes são contados a partir de eventos e papéis explícitos, com valor literal, intervalo e aproximação preservados. Os indícios de história, finalidade e técnica são lexicais. As fichas técnicas curtas podem servir para perguntas sobre especificações mesmo sem narrativa suficiente para B.

A classificação usa A para ficha identificável, metadados licenciados, imagem aberta declarada e descrição mínima de apresentação. O grupo B exige indício adicional de evidência e pelo menos 40 palavras de narrativa, ou 15–39 com finalidade, técnica ou história e data ou agente identificado. C é a interseção de A e B com pelo menos 120 palavras, indício narrativo e dois sinais estruturados. A regra é comparável à do EDAN, mas aqui usa eventos e classificação FASY, além de uma exclusão mais conservadora de componentes sem contexto visual. A presença de derivada utilizável ainda precisa de conferência.

**Idioma.** Os **56.373 blocos descritivos** declaram alemão. Os títulos e as narrativas disponíveis nesse lote herdam alemão ou usam a mesma marcação, sem pares oficiais alemão–inglês observados. Inglês aparece nos nomes do esquema, termos de ontologia, marcas e nomes próprios. O ramo de interface em inglês do portal não demonstra a existência de traduções de ficha. Não houve detecção automática do idioma de cada texto nem tradução do acervo.

### Lacunas e diversidade

| Tema | Relevantes | Imagem aberta | A | B com imagem | C |
| --- | ---: | ---: | ---: | ---: | ---: |
| Astronomia e exploração espacial | 1.053 | 1.049 | 1.016 | 569 | 116 |
| Física e instrumentos científicos | 6.619 | 6.587 | 5.453 | 714 | 416 |
| Medicina e biologia | 4.664 | 4.654 | 4.610 | 781 | 53 |
| Comunicação | 4.821 | 4.808 | 4.170 | 545 | 87 |
| Computação e matemática | 4.621 | 4.590 | 4.436 | 717 | 154 |
| Transportes e aviação | 7.885 | 7.827 | 7.760 | 2.568 | 387 |
| Navegação e medição do tempo | 1.433 | 1.424 | 1.285 | 534 | 105 |
| Energia e indústria | 7.401 | 6.610 | 5.410 | 812 | 175 |

Há **38.497 atribuições temáticas** para 36.544 fichas únicas. Os recortes lexicais abaixo se sobrepõem, inclusive dentro do mesmo tema. Algumas categorias, como navegação, também cobrem sistemas e acessórios.

| Recorte de lacuna | Relevantes | A | B com imagem | C |
| --- | ---: | ---: | ---: | ---: |
| Computadores digitais e históricos | 684 | 676 | 52 | 8 |
| Instrumentos de cálculo | 2.563 | 2.437 | 605 | 147 |
| Microprocessadores | 119 | 119 | 2 | 0 |
| Eletrônica | 1.215 | 1.180 | 27 | 3 |
| Automação | 408 | 345 | 32 | 1 |
| Robótica | 186 | 167 | 32 | 2 |
| Óptica e microscopia | 1.935 | 1.875 | 191 | 43 |
| Microscopia | 673 | 663 | 77 | 28 |
| Instrumentação médica | 1.929 | 1.879 | 118 | 14 |
| Eletricidade e magnetismo | 447 | 398 | 29 | 9 |
| Relógios e cronômetros civis | 712 | 608 | 307 | 83 |
| Instrumentos e itens de navegação | 2.817 | 2.678 | 786 | 201 |
| Fotografia | 2.177 | 2.098 | 289 | 33 |
| Propulsão e motores | 2.257 | 2.068 | 671 | 148 |

A diferença entre oferta de imagens e oferta de explicações é especialmente importante em **microprocessadores** e **robótica**. O Intel 4004, o sistema de desenvolvimento do chip, o Zuse Z 22 e o robô KUKA são visualmente úteis. As fichas desses exemplos têm pouca ou nenhuma narrativa substantiva. O IBM 650, a Leica I, o sistema de endoscopia e a réplica do primeiro microscópio de tunelamento oferecem mais contexto. Na ficha do Macintosh 512K, o ano de produção é 1983, enquanto a Apple informa lançamento do modelo em setembro de 1984. A galeria distingue os dois eventos. [Apple, Macintosh 512K](https://support.apple.com/en-us/112187) · [Galeria e fichas selecionadas](gallery.html)

Entre os candidatos A, **6.137** pertencem a grupos com títulos normalizados repetidos. A classe de réguas e discos de cálculo tem **1.505** candidatas e a de sistemas e equipamentos de bordo, **1.071**. Há **689 URLs de imagem compartilhadas entre fichas A**, em **2.335 associações**. Uma delas retrata um grupo de 19 exemplares. Igualdade de título ou de foto é um sinal de série ou de imagem de conjunto. A deduplicação de registros usa identidade, e a apresentação pode limitar séries por FASY, tipo, fabricante e período. Dentro da série, separe diferenças úteis de mecanismo, escala, material e uso. A expressão **Original** no LIDO mede a natureza catalogada. No caso de um modelo histórico, ela pode identificar o modelo original, sem afirmar que seja a máquina representada.

### Verificação da entrega visual

Verifiquei **32 primeiras imagens** de fichas A, quatro por tema primário, selecionadas por hash fixo dos IDs. **31** retornaram `info.json` com dimensões e uma retornou HTTP 501. Nas 31, a menor dimensão original de cada foto passou de 1.000 px. Nenhuma apresentou campo de direitos preenchido no `info.json` verificado. O IIIF mede a capacidade técnica, enquanto o LIDO fornece a licença. A existência de um manifesto Presentation com crédito pode ser conferida onde estiver disponível. O XML não traz resolução para estimar a cobertura integral com precisão. Identificadores legados com caracteres escapados podem funcionar ou falhar. [IIIF Image API](https://iiif.io/api/image/3.0/) · [IIIF Presentation API](https://iiif.io/api/presentation/3.0/)

Na seleção editorial, **26 de 27 fichas alemãs** serviram uma foto decodificável. As duas referências do termômetro Réaumur falharam com HTTP 404. Os quatro exemplos Smithsonian responderam com imagem. A inspeção mostrou fundos e escalas de inventário, fósseis de leitura difícil, uma vista compartilhada pelos dois robôs P&P e uma micrografia do circuito do Intel 4004. Para exposição, escolha a vista que corresponda ao objeto. Por exemplo, a foto da placa Transorma mostra a placa, enquanto o texto explica a máquina. As fotos selecionadas usam derivadas reduzidas sem recorte e créditos individuais. Os quatro links alemães de ficha testados não carregaram dentro do tempo da consulta, embora o identificador e a URL estejam no LIDO. Dois links curtos do Smithsonian retornaram 403 localmente. A ficha da Transorma tem uma página oficial verificada por consulta separada. Essas observações não estimam disponibilidade integral. [Ficha oficial da Transorma](https://postalmuseum.si.edu/collections/object-spotlight/transorma-mail-sorting-machine-sign)

## Outras unidades do Smithsonian

Os resultados anteriores do NMAH e NASM foram reaproveitados integralmente. As outras unidades foram examinadas em **20 shards oficiais**, cinco por unidade ou divisão, somando **92.362.539 bytes** e **42.022 registros** lidos. As amostras usam os mesmos prefixos fixos em cada divisão. As contagens de termos indicam ocorrências dentro desses shards, e não estimativas populacionais. A API respondeu 429 na sondagem nova. O relatório preserva as consultas válidas da etapa anterior onde disponíveis, com seus próprios denominadores.

| Divisão | Volume total do prefixo (MB) | Fichas da amostra | Foto CC0 na amostra | Sinal temático | Sinal + foto | Sinal + foto + ≥40 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| NMNH · mineralogia | 951,64 | 8.993 | 230 | 77 | 3 | 0 |
| NMNH · paleontologia | 1.828,70 | 14.591 | 1.894 | 2.095 | 250 | 0 |
| National Postal Museum | 46,19 | 243 | 172 | 27 | 5 | 4 |
| Smithsonian Libraries and Archives | 1.934,57 | 18.195 | 4 | 525 | 0 | 0 |

- **National Museum of Natural History.** Mineralogia ajuda em meteoritos, formação planetária e estudos de materiais. Exemplos de Orgueil e Allende trazem fotos abertas, mas quase sempre exigem outra fonte para a narrativa. Em paleontologia, “holotype” produz muitas fichas especializadas sem contexto. Selecione espécimes que documentem descoberta, método ou história de pesquisa, como exemplares do Burgess Shale, tipos históricos ou objetos usados em comparação taxonômica. As contagens oficiais da unidade não são contagens de acervo visual. [Mineralogia](https://naturalhistory.si.edu/research/mineral-sciences/collections-overview) · [Paleobiologia](https://naturalhistory.si.edu/research/paleobiology/collections-overview) · [Meteoritos e suas histórias](https://naturalhistory.si.edu/education/teaching-resources/earth-science/meteorites-messengers-outer-space)
- **National Postal Museum.** Cinco fichas amostradas combinam termo e foto CC0. Quatro têm pelo menos 40 palavras. A máquina Touchamatic e a placa Transorma ampliam comunicação e automação. A busca anterior retornou 129 correspondências, entre as quais uma placa e fotos documentais. O recorte rende conjuntos editoriais específicos sobre OCR, franquia, triagem e logística. [Máquinas de processamento postal](https://postalmuseum.si.edu/research-article/machines-or-bust/mail-processing-machines) · [Imagem e direitos](https://postalmuseum.si.edu/rights-and-reproductions)
- **Smithsonian Libraries and Archives.** O recorte encontrou obras, textos técnicos e catálogos, com baixa cobertura de mídia EDAN no subconjunto técnico. O melhor primeiro uso é como fonte complementar para exposições, para as quais cada livro, folha ou ilustração deve ter direitos verificados no repositório específico. A política da biblioteca distingue livros inteiros de ativos individuais. A busca anterior retornou 114 correspondências e as quatro fichas examinadas não expunham imagem CC0 pela regra aplicada. [Dibner Library](https://library.si.edu/libraries/dibner) · [Heralds of Science](https://library.si.edu/digital-library/collection/heralds-of-science/about-heralds) · [Política de reutilização](https://library.si.edu/copyright)

## Europeana

A oferta alemã já sustenta a expansão principal. A Europeana foi examinada documentalmente como reserva. A API exige chave pessoal ou de projeto e permite filtros de provedor e reutilização. Um próximo recorte útil seria **Rijksmuseum Boerhaave**, para instrumentos históricos, óptica e medicina, se uma lacuna persistir após a curadoria alemã. A seleção deverá conferir o fornecedor, ID original, `edm:rights`, variantes e links do objeto no repositório responsável. Páginas e metadados agregados podem apontar para URLs de qualidade e estabilidade diferentes e duplicar fichas de uma instituição já incorporada. Em uma sondagem futura, compare o ID da origem e os ativos antes de contar registros. A investigação documental não atribui volume nem confirmou ativos da Europeana para o acervo. [APIs](https://pro.europeana.eu/page/apis) · [Filtros de provedor e reutilização](https://pro.europeana.eu/index.php/post/bulk-downloading-media-and-metadata-using-the-europeana-api) · [Termos Europeana](https://www.europeana.eu/en/rights/terms-of-use) · [Coleção Boerhaave](https://www.rijksmuseumboerhaave.nl/en/collection)

## Comparação das fontes

| Fonte e método | Relevantes | Imagem aberta relevante | Imagem + evidência | Idiomas | Licenças observadas | Integração |
| --- | --- | --- | --- | ---: | ---: | ---: |
| Deutsches Museum · censo | 36.544 | 35.620 | 6.458 | Alemão | CC BY-SA 4.0 | Média |
| Smithsonian NMAH/NASM · censo anterior | 114.722 | 2.813 | 1.892 | Inglês predominante | CC0 1.0 | Já conhecida |
| NMNH mineralogia · amostra S3 | 77 | 3 | 0 com ≥40 palavras | Inglês e nomes científicos | CC0 nos ativos contados | Baixa no formato, média na contextualização |
| NMNH paleontologia · amostra S3 | 2.095 | 250 | 0 com ≥40 palavras | Inglês e nomes científicos | CC0 nos ativos contados | Baixa no formato, alta na seleção |
| National Postal Museum · amostra S3 | 27 | 5 | 4 com ≥40 palavras | Inglês | CC0 nos ativos contados | Baixa |
| Smithsonian Libraries and Archives · amostra S3 | 525 | 0 | 0 com ≥40 palavras | Metadados mistos e materiais em vários idiomas | CC0 nos ativos contados | Média, com direitos por edição ou folha |
| Europeana · avaliação documental | — | — | — | Multilíngue | Variável por provedor e ativo | Média a alta sem recorte institucional |

Nas duas primeiras linhas, a interseção usa o grupo B. Nas amostras, a coluna usa o corte de 40 palavras e o sinal temático. Assim, os denominadores e os métodos ficam distintos.

## Licenças e operação entre instituições

Para **CC BY e CC BY-SA**, preserve o autor ou crédito fornecido, o título ou ID, o link da fonte, a licença exata e avisos aplicáveis. Sinalize alterações. O ShareAlike incide na publicação de material adaptado, quando a adaptação depende dos direitos licenciados. A agregação de fotografias independentes preserva a licença de cada fotografia e não estende o ShareAlike ao código da aplicação. Mudanças puramente técnicas de formato ou escala são tratadas separadamente pela licença 4.0. Recortes, retoques, traduções publicadas e uma base publicada com parte substancial de uma base protegida podem exigir avaliação conforme o tipo de adaptação e os direitos sui generis. Há licença específica para metadados alemães selecionados e normalizados nos arquivos de exemplo. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/legalcode.en) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/legalcode.en) · [FAQ Creative Commons](https://creativecommons.org/faq/)

**CC0** permite uso sem atribuição obrigatória sob o instrumento, mantendo a recomendação institucional de crédito. **Public Domain Mark** comunica um status declarado. Sua procedência, a identidade da obra e o território relevante devem ser conferidos. Para um portfólio profissional, a gratuidade não autoriza material NC. A política exclui também ND, uso com autorização individual, direitos indefinidos ou requisitos incompatíveis. A permissão sobre uma foto não resolve por si só direitos de terceiros, privacidade ou marcas. Os termos genéricos do site principal alemão são mais restritivos em relação ao conteúdo do site. A evidência para este acervo é a licença explícita do dump e de cada ativo. Para distribuição e armazenamento em escala, confirme o escopo do uso licenciado, a relação com os termos do serviço de mídia e a possibilidade de manter cópias atribuídas. Uma resposta HTTP bem-sucedida não é garantia de tráfego ou de disponibilidade continuada. [CC0](https://creativecommons.org/publicdomain/zero/1.0/) · [Public Domain Mark](https://creativecommons.org/publicdomain/mark/1.0/) · [Termos gerais do Deutsches Museum](https://www.deutsches-museum.de/museum/impressum) · [Smithsonian Open Access](https://www.si.edu/openaccess/faq)

### Normalização preliminar

| Informação | Smithsonian EDAN | Deutsches Museum LIDO | Proposta |
| --- | --- | --- | --- |
| Identidade e fonte | Unidade, ID de catálogo, ID EDAN, ARK | `lidoRecID`, inventário, `objectPublishedID`, DOI do lote | Chave com namespace, IDs originais, URL de ficha resolvível e versão da fonte. |
| Título, idioma e texto | Título e notas de rótulos variados | Título preferido e variantes, idioma herdado, notas `context` e `techdata` | Campos distintos por idioma e finalidade, sem colapsar textos e valores ausentes. |
| Natureza e temas | Tipo de objeto, assuntos, séries e marcadores no título | Tipo de obra, FASY, assuntos e caminhos hierárquicos | Tipo original e temas multilabel, mapeados com sua evidência de origem. |
| Datas, pessoas e materiais | Datas e nomes com rótulos, descrição física | Eventos com papel, datas em intervalo, IDs GND, materiais e medidas | Conservar vínculos de evento, unidade e literal, além das formas normalizadas. |
| Mídia e licenças | IDs, URL IDS, variantes, CC0 em cada item | URL do serviço IIIF, ordem, detentor, crédito e direitos por recurso | Lista de ativos, identificador e URL de serviço, licença, derivadas, alterações e evidência original. |
| Relações e citações | IDs, referências e notas | `relatedWorks` com papel, ligações e referências | Preservar tipo e qualificador originais, além do ID ou link da fonte da afirmação. |

A integração alemã tem complexidade **média**. O volume de transferência e a licença predominante ajudam. A carga adicional concentra-se em eventos e datas não equivalentes, atribuição por ativo, taxonomia alemã, séries, estabilidade dos serviços e revisão de versões. Mapear tipo de obra para tipo funcional ou achatar datas em um único ano perderia informação. Os [exemplos normalizados](normalized-examples.json) ilustram as duas estruturas com registros reais e preservam textos originais e ausências.

## Cenários de expansão

A base tem **34.904 candidatos A** nos dois acervos principais antes dos limites de diversidade. O modelo usa até oito ocorrências de um título, até 350 de uma classificação FASY exata e até 80 de uma família Smithsonian sinalizada. Depois desses limites exploratórios, restam **29.327** candidatas alemãs e **2.513** do Smithsonian. A simulação alterna os oito temas de cada instituição e prioriza C, B, datas úteis e contexto. Ela não usa os registros sem foto nem soma as amostras complementares.

| Público ilustrado | NMAH | NASM | Deutsches Museum | B com imagem | C | Sem narrativa | Títulos distintos |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 2.000 | 658 | 342 | 1.000 | 1.895 | 1.291 | 92 | 1.867 |
| 5.000 | 957 | 543 | 3.500 | 4.481 | 1.991 | 373 | 4.683 |
| 10.000 | 1.149 | 601 | 8.250 | 6.379 | 1.991 | 2.507 | 9.316 |
| 25.000 | 1.188 | 612 | 23.200 | 7.794 | 1.991 | 15.072 | 22.806 |

| Tema primário | 2.000 | 5.000 | 10.000 | 25.000 |
| --- | ---: | ---: | ---: | ---: |
| Astronomia e exploração espacial | 239 | 560 | 1.137 | 1.137 |
| Física e instrumentos científicos | 252 | 626 | 1.274 | 3.959 |
| Medicina e biologia | 251 | 638 | 1.324 | 3.931 |
| Comunicação | 252 | 634 | 1.315 | 3.974 |
| Computação e matemática | 252 | 629 | 1.184 | 3.099 |
| Transportes e aviação | 251 | 637 | 1.323 | 3.755 |
| Navegação e medição do tempo | 251 | 637 | 1.119 | 1.119 |
| Energia e indústria | 252 | 639 | 1.324 | 4.026 |

| Objetos | JSONL (MB) | Texto (MB) | Tokens · uma ficha | Tokens · trechos | Vetores · uma ficha | Vetores · trechos | Float32 a 1.536 dim. (MB) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 2.000 | 5,92 | 4,14 | 1.082.748 | 1.101.827 | 2.000 | 3.126 | 12,29–19,21 |
| 5.000 | 11,53 | 7,49 | 2.057.342 | 2.073.307 | 5.000 | 6.412 | 30,72–39,40 |
| 10.000 | 17,83 | 10,31 | 2.930.598 | 2.946.399 | 10.000 | 11.427 | 61,44–70,21 |
| 25.000 | 31,91 | 14,48 | 4.304.744 | 4.320.545 | 25.000 | 26.427 | 153,60–162,37 |

Os bytes medem JSONL normalizado com uma referência de imagem e texto original por ficha. Os tokens foram medidos localmente com cl100k_base. A divisão seletiva mantém as fichas curtas inteiras e, quando há narrativa longa, simula janelas de 448 tokens com sobreposição de 64 e título como prefixo. O armazenamento bruto é vetores × dimensões × quatro bytes em float32. Float16 reduz pela metade e int8 a um quarto, antes de escalas, índices, metadados e outras estruturas. O [JSON de estatísticas](statistics.json) inclui 256, 512, 768, 1.024 e 1.536 dimensões.

**2.000** oferece os oito temas com aproximadamente 94,8% de fichas B e esforço inicial controlável de atribuição e revisão. **5.000** amplia a oferta com 89,6% de B na simulação e demanda revisão editorial por lote. **10.000** é plausível, com 63,8% B e 25,1% sem narrativa. A preparação passa a depender mais da relação entre a ficha visual e fontes complementares. **25.000** tem volume candidato, com cobertura visual declarada em todas as fichas, 92,8% de registros alemães e 15.072 sem narrativa. Exige mais revisão de séries, URL, foto e direitos por ativo. **50.000 e 100.000** excedem o total disponível até antes dos limites de diversidade.

O indicador de cobertura visual de 100% significa um marcador aberto por ficha selecionada. Ele depende de validação de entrega e vista. As fichas do grupo B sem foto têm seu próprio papel na recuperação. A base anterior oferece 24.040 fichas B desse tipo no Smithsonian, e o censo alemão soma 99. Ambos os grupos podem adicionar contexto a exposições sem entrar no número de objetos ilustrados.

## Recuperação multilíngue

Mantenha a descrição original, o idioma, o campo e o ID de fonte. A busca lexical perde equivalências como `microscope` e `Mikroskop`, ou `relógio de pêndulo` e `Pendeluhr`, e ainda é útil para famílias de IDs, fabricantes e modelos. Um vocabulário de termos de navegação, filtros e nomes técnicos pode ligar consultas entre idiomas sem traduzir o acervo. A recuperação semântica multilíngue é tecnicamente plausível. Ela deverá ser testada com consultas em inglês, italiano e português brasileiro sobre documentos em inglês e alemão, separando o desempenho por par linguístico, tema e granularidade.

O experimento posterior deve medir registros esperados no topo, qualidade da evidência de cada afirmação e variedade por instituição. Um caso importante é recuperar o Zuse por uma consulta em português e encontrar contexto técnico independente sem atribuir ao Zuse uma característica documentada apenas no IBM. Para exposições, compare seleção por ficha e por trecho, com datas, nomes de origem e papéis preservados. A resposta futura pode ser no idioma do visitante e citar a fonte original. A divulgação de traduções ou de texto adaptado do acervo BY-SA precisa manter sua proveniência e passar pela avaliação de licença correspondente. Modelo, dimensão e arquitetura ficam em aberto.

## Decisão

1. **Adotar Deutsches Museum e Smithsonian como os dois pilares.** Começar com 2.000 objetos ilustrados permite avaliar crédito por ativo, links, seleção de vistas e datas divergentes. Planejar 5.000 como primeira ampliação pública, com prioridade para computação, automação, microscopia, instrumentação médica e relógios.
2. **Avançar para 10.000 quando houver cobertura editorial.** Preservar uma política de variedade dentro das séries e reservar as fichas A com pouco texto para descoberta. Para explicações, usar fichas B bem documentadas e fontes complementares identificadas.
3. **Tratar 25.000 como limite de escala exploratório.** Os candidatos existem, e a composição requer grande revisão de imagens, concentração e contexto. O número não é recomendado como meta inicial.
4. **Incluir outras unidades por exposição.** National Postal Museum para automação postal, NMNH para histórias científicas de espécimes e Smithsonian Libraries and Archives sobretudo para evidências históricas. A Europeana pode suprir lacunas específicas depois da avaliação do acervo principal.

## Reprodução e integridade

A pasta ignorada `.cache/` guarda o TAR e o PDF do Zenodo, a projeção LIDO em JSONL, as listagens e amostras do S3, o resultado da sondagem API, as medições, os `info.json` reduzidos a indicadores e as pequenas prévias. O arquivo `dm-records.jsonl` tem uma ficha por linha, com ID, membro XML de origem, classificação, mídias e evidências. Os resultados da etapa anterior permanecem no diretório original. A modelagem das duas instituições reaproveita o manifesto local anterior. Sem ele, o script identifica e executa apenas a estimativa alemã, ou o leitor pode reconstruir o cache seguindo a [etapa 3](../collection-sizing/REPORT.md).

```bash
cd research/collection-expansion
export UV_CACHE_DIR="$PWD/.cache/uv"
uv pip install --target .cache/deps --python 3.13 'tiktoken==0.12.0' 'pillow==12.0.0'
export PYTHONPATH="$PWD/.cache/deps"
uv run --no-project --python 3.13 python collect.py all
uv run --no-project --python 3.13 python analyze.py all
uv run --no-project --python 3.13 python curate.py --check
uv run --no-project --python 3.13 python scenarios.py
```

As observações da API anterior são reaproveitadas do cache da etapa 3 quando disponível. Se o limite público for atingido, a coleta para de consultar a API. Rode `curate.py` sem `--check` para regenerar a galeria a partir da auditoria local sem repetir a rede. O tokenizer usa um vocabulário público e conta tokens localmente. Os [dados estruturados](statistics.json), o [registro de fontes e licenças](sources-and-licenses.json), os [objetos selecionados](curated-objects.json), os [exemplos normalizados](normalized-examples.json) e a [galeria](gallery.html) estão vinculados à versão examinada e à amostra verificada.
