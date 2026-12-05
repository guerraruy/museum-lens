# MuseumLens AI — Dimensionamento e seleção do acervo

Investigação de 5 de dezembro de 2026. Snapshot das duas unidades publicado em 30 de novembro de 2026.

O censo integral encontrou **114.722 fichas potencialmente relevantes** em **1.319.832 registros únicos**. Destas, **2.679** passam pela triagem visual A, **1.892** têm foto CC0 e evidência textual B e **677** são candidatas prioritárias C. Outras **24.040 fichas B** podem servir como fontes complementares sem foto.

O acervo público recomendado começa com **cerca de 1.000 objetos ilustrados**, com expansão seletiva para **1.500 a 1.800**. Os volumes de 5.000, 10.000 e 25.000 são sustentados apenas como acervo misto com fontes sem foto. Nem 5.000 vitrines ilustradas, nem 50.000 ou 100.000 registros que atendam aos critérios desta investigação estão sustentados pelo snapshot. Dos candidatos temáticos, aproximadamente 68% não têm narrativa e só 2,45% têm mídia ilustrativa CC0.

## Fonte e processamento integral

O S3 público do Smithsonian lista 256 arquivos de metadados para cada unidade. O NMAH tinha 2.510.188.041 bytes e o NASM, 11.625.695 bytes. Cinco arquivos do NASM estavam vazios. O total de 2.521.813.736 bytes (2,522 GB decimais) exclui os índices, a listagem e as respostas auxiliares. A listagem apresenta o mesmo tamanho encontrado na investigação inicial. Cada shard foi conferido por tamanho e MD5 contra o ETag do snapshot. O script validou todas as linhas não vazias como JSON e confrontou cada código de unidade. [Registro AWS](https://registry.opendata.aws/smithsonian-open-access/) · [Índice Smithsonian](https://smithsonian-open-access.s3.us-west-2.amazonaws.com/metadata/edan/index.txt)

Antes da coleta, o plano reservou aproximadamente 4 GB de disco para os arquivos, o SQLite e a projeção de candidatos. A previsão de memória foi de até algumas centenas de MB no censo, com quatro trabalhadores, até oito shards por lote, arquivos de no máximo 10.200.027 bytes e cache SQLite de 32 MiB no processo principal. O custo de memória depende dos objetos expandidos e da serialização, e a sumarização armazena em memória a projeção das fichas A/B para ordenar cenários. A máquina apresentava 101 GiB livres na verificação prévia. A coleta anônima usou até dez transferências simultâneas e salvou os arquivos em cache. Cada shard foi processado linha a linha e confirmado em uma transação SQLite. O censo levou cerca de cinco minutos nesta execução. O cache de trabalho ocupou aproximadamente 3,5 GB, incluindo os brutos e os resultados intermediários. O cache permite retomar a transferência e o processamento por shard. Se um arquivo local falhar na validação de tamanho ou MD5, descarte somente a cópia desse shard e execute novamente a coleta antes de retomar a análise. O processamento posterior lê resultados locais e pode ser repetido sem buscar novamente o snapshot.

O identificador de deduplicação é a unidade e o `record_ID` em caixa normalizada, com alternativas para registros sem ID nativo. O lote também confrontou ARKs normalizados entre registros diferentes e manteve o localizador S3 com deslocamento em bytes. A contagem representa fichas de catálogo, que por vezes descrevem um conjunto físico. Os totais temáticos são multilabel. Registros sem tema entram no denominador bruto por museu, por isso uma linha temática só tem denominador de fichas classificadas.

## Classificação e critérios de qualidade

O vocabulário de [selection-rules.json](selection-rules.json) liga expressões a subtemas. Título e tipo podem dar evidência direta, assim como uma subcoleção exata dedicada. Assuntos, palavras-chave, coleções contextuais, fabricantes e inventores podem corroborar, e o início da descrição entra como evidência complementar. Por exemplo, a regra para óptica reconhece instrumentos como microscópio, espectrômetro e interferômetro. Um termo amplo como `optics` depende de outro campo. Os termos encontrados são registrados por subtema e campo. Não foram usados classificadores treinados. O piloto de oito prefixos fixos por unidade detectou retratos, efêmera e subcoleções amplas que podiam gerar relevância incidental. Uma revisão final da projeção retirou atribuições baseadas apenas em rótulos como `Computers & Business Machines` e `Measuring & Mapping`, além de alguns padrões documentais e associações lexicais específicas. Fichas de interesse tecnológico documental ainda podem exigir exceção editorial.

As notas narrativas aproveitam rótulos descritivos, históricos e de exposição, com normalização HTML, remoção de blocos administrativos conhecidos e deduplicação de parágrafos exatos na ficha. O texto preserva os rótulos de origem. Descrição física e campos estruturados ficam separados. As buscas por indícios de história, uso, funcionamento e pessoas são heurísticas. Os campos podem sustentar perguntas pontuais mesmo com poucas palavras e o volume de texto pode crescer com referências bibliográficas, repetições ou catálogos de série. Datas úteis têm ano, intervalo ou século interpretável em um campo que não tem papel explicitamente administrativo. Datas facetadas sem equivalente no campo livre e campos não interpretados têm indicadores próprios. Nenhuma regra converte datas de inscrição, projeto, patente e fabricação em uma única data do objeto. O contador de fabricante/inventor exige nome informativo em papel explícito, incluindo papéis próximos como fabricante, projetista e titular de patente.

A licença dos metadados vem de `metadata_usage.access`. Para a coluna **foto CC0**, foi exigido um item `Images` com `usage.access=CC0` e URL HTTP(S) no conteúdo, recurso ou miniatura. Dentro da ficha, ativos iguais são contados uma vez. Sinais explícitos de renderização, diagrama ou placeholder em título, legenda ou descrição de mídia ficam separados. Esse procedimento mede **candidatos a fotografia**. Algumas digitalizações e vistas de inventário são indistinguíveis de fotos de objeto pelo esquema. Uma variante declarada exige duas URLs de recursos com rótulos ou dimensões distintos no mesmo ativo licenciado. Um pacote digital 3D exige tipo de mídia 3D, URL e licença própria. O tipo de modelo físico é inferido do título e tipo catalogado e pode coexistir com a presença de um pacote 3D. A política do Smithsonian permite reutilizar conteúdo CC0 e recomenda atribuição. Direitos de mídia, privacidade e outros direitos aplicáveis são camadas distintas. [FAQ Open Access](https://www.si.edu/openaccess/faq) · [Esquema EDAN](https://github.com/Smithsonian/edan-schemas) · [Termos de uso](https://www.si.edu/termsofuse)

| Grupo | Regra operacional de triagem | Papel no produto |
| --- | --- | --- |
| A | Identidade verificável, metadados CC0, foto CC0, título informativo e pelo menos um sinal de apresentação. | Galeria, filtros, exploração e relações entre objetos. |
| B | Identidade, metadados CC0 e título informativo. Exige narrativa de ≥40 palavras com indício adicional de evidência, ou 15–39 palavras com uso, técnica ou história e data ou agente identificado. Componentes sem contexto ficam fora. | Evidência para afirmações específicas, com e sem fotografia. |
| C | A e B, ≥120 palavras, indício narrativo e dois entre data útil, fabricante, assunto e descrição física. | Triagem para destaques e exposições, sujeita à revisão de foto, narrativa e pertinência. |

A/B/C são propriedades da mesma ficha. É possível melhorar a apresentação, classificar a evidência e limitar a repetição sem replicar acervos ou decidir agora se haverá representações de busca diferentes. Um item B com imagem ainda pode ficar fora de A se a regra de apresentação falhar. Os limiares permitem comparar cenários e conduzir revisão editorial.

## Contagens e interseções

| Recorte | Registros | Metadados CC0 | Foto CC0 | ≥2 fotos CC0 | 3D CC0 | Narrativa | Data útil | Fabricante / inventor |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| NMAH · bruto | 1.318.820 | 1.318.820 | 12.348 | 4.787 | 32 | 175.434 | 521.677 | 437.745 |
| NMAH · relevante | 114.012 | 114.012 | 2.119 | 971 | 6 | 35.789 | 40.264 | 46.325 |
| NASM · bruto | 1.012 | 1.012 | 996 | 954 | 4 | 476 | 400 | 839 |
| NASM · relevante | 710 | 710 | 694 | 664 | 4 | 425 | 342 | 621 |
| Total único · bruto | 1.319.832 | 1.319.832 | 13.344 | 5.741 | 36 | 175.910 | 522.077 | 438.584 |
| Total único · relevante | 114.722 | 114.722 | 2.813 | 1.635 | 10 | 36.214 | 40.606 | 46.946 |

Todos os candidatos ilustrados têm variantes declaradas e acesso além da miniatura. Em **2.801** a menor dimensão declarada de pelo menos uma foto alcança 640 px. Dois registros brutos falham na identidade verificável. Antes do agrupamento por ficha, foram contadas 30.406 entradas de imagem CC0 e 38 entradas de pacote 3D CC0. Dos **36 registros brutos com 3D**, **10** passam na relevância temática.

| Distribuição da narrativa | Sem | 1–39 | 40–119 | 120–299 | ≥300 |
| --- | ---: | ---: | ---: | ---: | ---: |
| NMAH · bruto | 1.143.386 | 62.214 | 74.312 | 27.259 | 11.649 |
| NMAH · relevante | 78.223 | 10.814 | 15.200 | 7.532 | 2.243 |
| NASM · bruto | 536 | 28 | 65 | 192 | 191 |
| NASM · relevante | 285 | 20 | 48 | 173 | 184 |
| Total único · bruto | 1.143.922 | 62.242 | 74.377 | 27.451 | 11.840 |
| Total único · relevante | 78.508 | 10.834 | 15.248 | 7.705 | 2.427 |

| Candidatos por museu | Foto + narrativa | Foto + ≥40 | Foto + ≥120 | A | B com foto | B sem foto | C |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| NMAH | 1.846 | 1.511 | 509 | 1.985 | 1.501 | 24.024 | 389 |
| NASM | 409 | 389 | 341 | 694 | 391 | 16 | 288 |
| Total único | 2.255 | 1.900 | 850 | 2.679 | 1.892 | 24.040 | 677 |

Todos os registros com foto e narrativa de ≥40 ou ≥120 palavras têm identidade e metadados CC0. São 25.932 fichas B. Os indicadores extraídos de narrativa marcam história em 5.707 candidatos, finalidade em 6.223, técnica ou funcionamento em 6.914 e relações em 5.706. São pistas independentes, que podem se sobrepor. Nas datas, 2.104 candidatas têm campo livre sem data útil pela regra e 126 têm apenas faceta cronológica interpretável. Para descoberta, 787 fichas A ficam fora do grupo B com foto.

| Tema | Relevantes | Foto CC0 | Narrativa | Foto + ≥40 | Foto + ≥120 | A | B sem foto | C |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Astronomia e espaço | 679 | 134 | 401 | 127 | 106 | 134 | 209 | 87 |
| Física e instrumentos | 11.843 | 242 | 5.810 | 132 | 49 | 242 | 3.893 | 36 |
| Medicina e biologia | 59.848 | 1.046 | 14.491 | 690 | 93 | 926 | 8.060 | 49 |
| Comunicação | 12.685 | 298 | 3.023 | 217 | 65 | 298 | 2.373 | 54 |
| Computação e matemática | 12.455 | 353 | 9.400 | 270 | 148 | 353 | 7.452 | 122 |
| Transportes e aviação | 7.319 | 357 | 1.558 | 259 | 223 | 343 | 1.183 | 203 |
| Navegação e tempo | 4.546 | 209 | 624 | 35 | 21 | 209 | 529 | 15 |
| Energia e indústria | 9.981 | 435 | 3.370 | 364 | 244 | 435 | 2.135 | 190 |

São **119.356 atribuições aos oito temas** para **114.722 fichas únicas**. Há 4.438 fichas com dois temas e 98 com três.

| Tema | NMAH relevantes | NMAH foto | NMAH foto + ≥120 | NASM relevantes | NASM foto | NASM foto + ≥120 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Astronomia e espaço | 576 | 36 | 35 | 103 | 98 | 71 |
| Física e instrumentos | 11.763 | 162 | 37 | 80 | 80 | 12 |
| Medicina e biologia | 59.848 | 1.046 | 93 | 0 | 0 | 0 |
| Comunicação | 12.652 | 266 | 50 | 33 | 32 | 15 |
| Computação e matemática | 12.441 | 339 | 142 | 14 | 14 | 6 |
| Transportes e aviação | 7.044 | 93 | 34 | 275 | 264 | 189 |
| Navegação e tempo | 4.371 | 34 | 18 | 175 | 175 | 3 |
| Energia e indústria | 9.881 | 335 | 160 | 100 | 100 | 84 |

O [JSON de estatísticas](statistics.json) contém os demais indicadores para cada museu, tema e subtema. A base favorece **aviação, propulsão e modelos de patente industriais** para evidência e imagem. **Medicina e biologia** lidera a oferta visual bruta, com concentração em farmácia e recipientes. **Cálculo e modelos matemáticos** respondem por quase todos os destaques em Computação e matemática. **Astronomia e espaço** têm oferta menor, com alto aproveitamento textual e modelos 3D. **Navegação e tempo** têm 209 A e 15 C, com peso de instrumentos de voo. **Comunicação** é mais forte em transmissão e registro de sinais do que em fotografia.

| Subtemas e recortes diagnósticos | Relevantes | A | B com foto | B sem foto | C |
| --- | ---: | ---: | ---: | ---: | ---: |
| Observação astronômica | 436 | 42 | 41 | 186 | 38 |
| Exploração espacial | 247 | 96 | 90 | 23 | 52 |
| Óptica e microscopia | 1.198 | 25 | 22 | 413 | 3 |
| Instrumentos de medição | 9.063 | 229 | 122 | 2.921 | 35 |
| Eletricidade e magnetismo | 1.373 | 61 | 3 | 252 | 1 |
| Instrumentação médica | 11.185 | 37 | 24 | 2.103 | 3 |
| Transmissão e registro de sinais | 9.227 | 271 | 200 | 2.139 | 46 |
| Fotografia | 3.513 | 27 | 24 | 243 | 8 |
| História da computação | 6.607 | 16 | 9 | 3.011 | 4 |
| Cálculo e matemática | 6.421 | 339 | 265 | 4.956 | 120 |
| Computação digital | 1.636 | 0 | 0 | 953 | 0 |
| Propulsão e motores | 946 | 192 | 190 | 284 | 137 |
| Relógios e cronômetros civis | 3.737 | 17 | 11 | 210 | 5 |
| Automação industrial | 12 | 1 | 1 | 0 | 1 |

Eletricidade e magnetismo, computação digital, relógios e cronômetros civis e automação industrial foram medidos por uma regra diagnóstica adicional sobre título e tipo. O zero em computação digital significa que nenhum registro passou simultaneamente pela triagem A e por esse recorte lexical.


## Concentração e diversidade

O censo não encontrou IDs de catálogo duplicados nem ARKs compartilhados entre fichas. Entre os candidatos, **54.555** fichas pertencem a grupos de título normalizado repetido. Entre A, são **669** fichas em **158** grupos. Há **2.921 fichas** com título e narrativa normalizados compartilhados. Um exemplo é a série de esquemas Bell Laboratories X‑66744 com **155 fichas** com o mesmo título e texto. **101 identificadores de imagem** aparecem em mais de uma candidata, somando 272 associações ficha–imagem. Isso mede referências repetidas, sem comparar os pixels de mídias com IDs diferentes.

As duas fichas Florentine Bottle da amostra têm IDs e fotos distintos com a mesma descrição de 32 palavras. As fichas do grupo A incluem **573** marcadores da família boticária, **230** modelos matemáticos, **187** modelos de patente da impressão e **75** indicadores aeronáuticos. São exemplos de séries, com cobertura parcial. Também foram marcados em A **508** modelos de patente, **298** modelos físicos, **67** componentes, **5** protótipos, **3** reproduções e **2** réplicas. Marcadores podem se sobrepor. A ausência de marcador não permite afirmar originalidade.

Preserve IDs distintos quando representam exemplares diferentes. Agrupe por série, tipo de objeto e fabricante, e use a mesma imagem compartilhada como um sinal adicional. Em uma galeria geral, comece com um representante por família na primeira tela e permita aprofundar a série numa coleção relacionada. Num resultado de busca, mantenha variantes quando respondem a uma comparação explícita ou quando trazem diferença verificável de mecanismo, período, fabricante ou aplicação. Dois modelos das mesmas máquinas podem mostrar etapas técnicas diferentes. Um lote de frascos com a mesma descrição não deve tomar espaço de técnicas, períodos e instrumentos distintos.

## Validação qualitativa e diferenças entre fontes

Revisei **25 fichas** com exemplos dos oito temas, dos níveis A, B e C, de séries e exclusões. Foram conferidas **13 URLs IDS de 11 fichas**, todas com HTTP 200 e imagem decodificável. Dois ativos foram medidos em derivadas de aproximadamente 150 e 640 px. Também foram testadas **11 URLs de ficha**. O catálogo NASM do Wright Flyer respondeu 200 com o identificador da ficha. Nas tentativas diretas, os endereços NMAH retornaram 403 de forma intermitente. As fichas do aritmômetro e da bússola puderam ser conferidas por meio de páginas oficiais indexadas. [Thomas Arithmometer](https://www.si.edu/object/thomas-arithmometer%3Anmah_690692) · [Geologist’s Compass](https://collections.si.edu/search/detail/edanmdm%3Anmah_762333?print=yes)

| Unidade | S3 registros | API total | S3 foto CC0 | API mídia CC0 | API facetas imagem e CC0 |
| --- | ---: | ---: | ---: | ---: | ---: |
| NMAH | 1.318.820 | 1.318.816 | 12.348 | 12.354 | 12.348 |
| NASM | 1.012 | 1.012 | 996 | 996 | 996 |

A diferença é de quatro fichas no total do NMAH. O recorte direcionado de busca retornou 141 correspondências para telégrafo, microscópio ou calculadora no NMAH e 413 para satélite, aeronave ou telescópio no NASM. As 24 fichas retornadas nesses dois recortes estavam presentes no S3 e continham mídia CC0 pela regra automatizada. As buscas auxiliares não demonstraram uma reserva de fotos inéditas na API. O fichário de revistas técnicas de OCR retornado pela busca geral ilustra uma lacuna editorial: está no S3, mas a regra o deixa de fora da galeria. A ficha descreve tecnologias de reconhecimento e pode ser fonte para uma exposição sobre automação. A igualdade de totais não prova igualdade de conjuntos. Cinco tentativas de confirmação pelo endpoint individual retornaram HTTP 429 com a chave pública de demonstração. As contagens de busca válidas e a leitura por mídia das respostas estão no JSON. [API Smithsonian](https://edan.si.edu/openaccess/apidocs/) · [Developer Tools](https://www.si.edu/openaccess/devtools)

A inspeção combinou referências conhecidas do protótipo, candidatos com texto curto, registros sem mídia e exemplos de exclusão ou repetição. Ela testa comportamentos da heurística e não permite extrapolar a precisão da seleção. Os direitos das mídias vêm dos marcadores do snapshot e, onde houve resposta, da API. O código HTTP e a decodificação confirmam entrega do arquivo. O exame visual confere o que a fotografia mostra e quão bem o objeto pode ser apresentado.

- O Wright Flyer combina narrativa extensa, vistas contextualizadas e pacote digital 3D. O modelo Hubble em escala 1:5 tem boa leitura visual e uma narrativa de 109 palavras que identifica o modelo físico. [Wright Flyer](https://airandspace.si.edu/collection-objects/1903-wrightflyer/nasm_A19610048000) · [Modelo Hubble](https://www.si.edu/object/nasm_A19830233000)
- A primeira vista do indicador de flape enquadra bem o objeto, mas o mostrador ocupa pouca área e a ficha não tem narrativa. A seringa de Salk aparece em uma fotografia de conjunto com frascos. A legenda e o posicionamento precisam deixar claro qual peça é descrita. A miniatura da chave Morse-Vail é nítida e o aumento de resolução ajuda a ver a base e os contatos. [Indicador de flape](https://www.si.edu/object/nasm_A19602834000) · [Seringa](https://www.si.edu/object/nmah_734498) · [Chave Morse-Vail](https://www.si.edu/object/nmah_1096762)
- O quadrante pendular explica em 31 palavras que foi projetado para determinar latitudes no mar. Sua foto mostra a forma, com uma etiqueta de inventário na borda. A ficha entrou em Física e perdeu a atribuição ampla de navegação na regra final, um caso de cobertura temática incompleta. O modelo Wheeler de triângulos esféricos rende uma descrição curta e documenta uma divergência entre a data do campo e a inscrição a lápis. [Quadrante pendular](https://www.si.edu/object/nmah_1167871) · [Modelo Wheeler](https://www.si.edu/object/nmah_1066637)
- O telescópio de leitura ilustra um rótulo temático amplo, pois a ficha descreve seu uso com escalas de instrumentos e espelhos. A bússola de geólogo descreve graduação, escala de variação e aplicação topográfica sem uma imagem CC0 no snapshot. O microfone de carbono explica o propósito da suspensão elástica em 68 palavras e também não tem foto no lote. Ambos mostram como B pode sustentar uma explicação sobre um objeto relacionado exibido na galeria. A afirmação deve citar a fonte da qual foi extraída. [Bússola](https://collections.si.edu/search/detail/edanmdm%3Anmah_762333?print=yes) · [Microfone](https://www.si.edu/object/nmah_713167)
- A ficha `Child walking` foi excluída e o arquivo IDS mostrou tiras de estudo de movimento digitalizadas. A série é um caso limítrofe para uma exposição sobre fotografia científica. O título isolado e a ausência de narrativa tornam a atribuição automática insuficiente. Já o bordado de marinheiro foi um falso positivo no piloto por relações marítimas. A regra final o excluiu. [Estudo de movimento](https://americanhistory.si.edu/collections/object/nmah_1855544) · [Bordado](https://www.si.edu/object/nmah_633610)

## Cenários e preparação textual

A simulação prioriza A, seguida de B sem foto. Em cada grupo, alterna os oito temas primários e prioriza C, evidência, mídia e metadados. O tema primário de uma ficha multilabel é o de menor oferta naquele conjunto, apenas para dimensionamento. A galeria de 1.000 também aplica limites de cinco fichas por título normalizado e 80 por série recorrente identificada. Testados sobre todos os A, esses dois limites deixam **1.809 candidatos**. Os três cenários mistos preservam todos os 2.679 registros A e não assumem revisão editorial integral.

| Cenário | Cobertura visual | B | C | Sem narrativa | 1–39 | 40–119 | 120–299 | ≥300 | Títulos distintos |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1.000 · galeria | 100,0% | 894 | 545 | 92 | 15 | 255 | 389 | 249 | 902 |
| 5.000 · misto | 53,6% | 4.213 | 677 | 470 | 351 | 1.237 | 1.477 | 1.465 | 3.872 |
| 10.000 · misto | 26,8% | 9.213 | 677 | 470 | 368 | 3.151 | 3.946 | 2.065 | 7.762 |
| 25.000 · misto | 10,7% | 24.213 | 677 | 470 | 900 | 13.518 | 7.689 | 2.423 | 18.915 |

| Tema primário | 1.000 · galeria | 5.000 · misto | 10.000 · misto | 25.000 · misto |
| --- | ---: | ---: | ---: | ---: |
| Astronomia e espaço | 112 | 343 | 343 | 343 |
| Física e instrumentos | 127 | 523 | 1.319 | 3.558 |
| Medicina e biologia | 127 | 1.211 | 2.007 | 7.332 |
| Comunicação | 127 | 583 | 1.379 | 2.435 |
| Computação e matemática | 127 | 609 | 1.404 | 6.729 |
| Transportes e aviação | 127 | 618 | 1.413 | 1.492 |
| Navegação e tempo | 126 | 507 | 733 | 733 |
| Energia e indústria | 127 | 606 | 1.402 | 2.378 |

No cenário de 25.000, Medicina e biologia e Computação e matemática somam 14.061 fichas primárias, mais de 56% do cenário. Há 1.337 marcadores de modelos matemáticos nesse volume, comparados com 61 na galeria de 1.000. A perda de cobertura visual e a concentração no corpus misto reduzem o retorno de promover esse volume como acervo de visitação. Com cerca de 26,7 mil fichas na união simulada, faltam **23.281** fichas para **50.000** e **73.281** para **100.000**, mesmo no modo misto.

| Cenário | JSONL normalizado (MB) | Texto de ficha (MB) | Tokens por ficha, mediana | Tokens por ficha, p90 |
| --- | ---: | ---: | ---: | ---: |
| 1.000 · galeria | 4,59 | 2,28 | 345 | 1.324 |
| 5.000 · misto | 16,17 | 9,16 | 359 | 779 |
| 10.000 · misto | 26,25 | 16,36 | 321 | 696 |
| 25.000 · misto | 49,78 | 31,60 | 259 | 545 |

| Cenário | Representação | Vetores | Tokens | US$ small | US$ large |
| --- | --- | ---: | ---: | ---: | ---: |
| 1.000 · galeria | Uma ficha | 1.000 | 545.840 | 0,011 | 0,071 |
| 1.000 · galeria | Divisão seletiva | 1.582 | 562.989 | 0,011 | 0,073 |
| 1.000 · galeria | Descoberta + evidência | 2.476 | 601.633 | 0,012 | 0,078 |
| 5.000 · misto | Uma ficha | 5.000 | 2.221.727 | 0,044 | 0,289 |
| 5.000 · misto | Divisão seletiva | 6.830 | 2.214.242 | 0,044 | 0,288 |
| 5.000 · misto | Descoberta + evidência | 11.043 | 2.397.027 | 0,048 | 0,312 |
| 10.000 · misto | Uma ficha | 10.000 | 4.030.216 | 0,081 | 0,524 |
| 10.000 · misto | Divisão seletiva | 12.459 | 4.010.094 | 0,080 | 0,521 |
| 10.000 · misto | Descoberta + evidência | 21.672 | 4.310.465 | 0,086 | 0,560 |
| 25.000 · misto | Uma ficha | 25.000 | 7.994.846 | 0,160 | 1,039 |
| 25.000 · misto | Divisão seletiva | 27.757 | 7.972.636 | 0,159 | 1,036 |
| 25.000 · misto | Descoberta + evidência | 51.972 | 8.471.002 | 0,169 | 1,101 |

O custo pode cair na divisão seletiva quando a economia com campos estruturados omitidos dos trechos longos compensa a sobreposição. A omissão desses campos muda o contexto disponível e precisa ser avaliada na recuperação.

| Float32 bruto em MB | Representação | 256 | 512 | 768 | 1.024 | 1.536 |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| 1.000 · galeria | Uma ficha | 1,02 | 2,05 | 3,07 | 4,10 | 6,14 |
| 1.000 · galeria | Divisão seletiva | 1,62 | 3,24 | 4,86 | 6,48 | 9,72 |
| 1.000 · galeria | Descoberta + evidência | 2,54 | 5,07 | 7,61 | 10,14 | 15,21 |
| 5.000 · misto | Uma ficha | 5,12 | 10,24 | 15,36 | 20,48 | 30,72 |
| 5.000 · misto | Divisão seletiva | 6,99 | 13,99 | 20,98 | 27,98 | 41,96 |
| 5.000 · misto | Descoberta + evidência | 11,31 | 22,62 | 33,92 | 45,23 | 67,85 |
| 10.000 · misto | Uma ficha | 10,24 | 20,48 | 30,72 | 40,96 | 61,44 |
| 10.000 · misto | Divisão seletiva | 12,76 | 25,52 | 38,27 | 51,03 | 76,55 |
| 10.000 · misto | Descoberta + evidência | 22,19 | 44,38 | 66,58 | 88,77 | 133,15 |
| 25.000 · misto | Uma ficha | 25,60 | 51,20 | 76,80 | 102,40 | 153,60 |
| 25.000 · misto | Divisão seletiva | 28,42 | 56,85 | 85,27 | 113,69 | 170,54 |
| 25.000 · misto | Descoberta + evidência | 53,22 | 106,44 | 159,66 | 212,88 | 319,32 |

Em float16, cada valor bruto é 50% do float32. Em int8, é 25%. Por exemplo, a galeria de 1.000 usa **6,14 / 3,07 / 1,54 MB** a 1.536 dimensões com um vetor por objeto. O cenário misto de 25.000 com descoberta e evidência usa **319,32 / 159,66 / 79,83 MB** na mesma dimensão. O efeito de menor precisão na recuperação está em aberto.

Cada cenário usa medidas locais de texto em inglês tal como publicado, com `cl100k_base`. Um documento reúne título, tipo, datas com papel, pessoas e instituições, locais, assuntos, descrição física e narrativa. O payload normalizado é JSONL UTF‑8 com IDs e URLs de fonte, metadados, licença, grupos, até três fotos e um pacote 3D por item. Os bytes medidos não incluem mídia, conteúdo bruto, armazenamento do motor, versões nem duplicação de payload por trecho. A cobertura de foto é a da heurística de mídia.

- **Um vetor por ficha.** É a referência simples para descoberta. Mistura aspectos do mesmo objeto em fichas longas, com potencial de empobrecer a recuperação de uma frase específica. Uma resposta ainda pode citar o trecho no original se o sistema conservar rótulo, ordem e offsets. A simulação limita cada entrada a 8.191 tokens e registra a distribuição anterior ao corte.
- **Divisão seletiva.** Mantém a ficha em um documento até 512 tokens. Quando há narrativa longa o suficiente para múltiplos trechos, usa janelas de 448 tokens com sobreposição de 64 e título como prefixo. As janelas são uma aproximação de volume. Num protótipo de recuperação, divisões por seção ou parágrafo oferecem citações mais legíveis e devem manter ID, rótulo do campo e offsets. Múltiplos resultados do mesmo objeto precisam ser colapsados na apresentação.
- **Descoberta e evidência em representações distintas.** Um resumo estruturado de até 256 tokens para descoberta e trechos de narrativa em B. Uma ficha curta B tem um único trecho de evidência além da representação de descoberta. Isso pode melhorar a precisão de evidência de uma afirmação e aumenta a contagem de vetores, o volume de tokens e a complexidade de combinar e calibrar resultados. As duas representações podem compartilhar os IDs e dados estruturados. A decisão depende de medir recuperação e citações em consultas reais.

O tamanho vetorial bruto é a quantidade de vetores multiplicada por dimensões e bytes por coordenada. Float32 usa quatro, float16 usa dois e int8 usa um, antes de escalas de quantização e outros dados auxiliares. A ocupação total inclui espaço separado para índice, estruturas do motor, chaves, payloads, logs, réplicas e backups. Sem implementação escolhida, somar os bytes brutos dos vetores e do JSONL dá apenas uma referência de dados, não uma previsão de armazenamento total. Os valores por precisão e dimensão estão no [JSON de estatísticas](statistics.json).

Os preços regulares conferidos em 5 de dezembro de 2026 são **US$ 0,02 por milhão de tokens de entrada** para `text-embedding-3-small` e **US$ 0,13** para `text-embedding-3-large`. Ambos seguem listados. Os preços são multiplicados pelos totais medidos para a carga inicial e não incluem geração de respostas, embeddings de consultas, novas versões, armazenamento, indexação, tráfego, hospedagem ou impostos. Nenhuma chamada de embeddings foi feita. Dimensão, precisão e eventual desconto Batch permanecem decisões posteriores. [Modelo small](https://developers.openai.com/api/docs/models/text-embedding-3-small) · [Modelo large](https://developers.openai.com/api/docs/models/text-embedding-3-large) · [Guia de embeddings](https://developers.openai.com/api/docs/guides/embeddings)

## Lacunas e expansão seletiva

Priorize preencher lacunas onde há poucas opções de qualidade, sem transformar a expansão numa busca de volume.

- **National Postal Museum.** A consulta retornou 129 correspondências e trouxe uma placa da máquina de triagem Transorma, duas fotografias de trabalhadores e um broche sem relação com automação. O museu documenta separação mecânica de correspondências e reconhecimento óptico de caracteres. É o primeiro candidato a um complemento pontual de automação industrial. [Mail Processing Machines](https://postalmuseum.si.edu/research-article/machines-or-bust/mail-processing-machines)
- **Smithsonian Libraries and Archives.** A consulta retornou 114 correspondências e as quatro fichas conferidas não expunham imagem CC0 pela regra de mídia. A Dibner Library documenta astronomia, matemática, física e instrumentos. Priorize obras ou páginas identificáveis como evidência histórica, verificando a licença do ativo individual. [Dibner Library](https://library.si.edu/libraries/dibner) · [Política de reutilização](https://library.si.edu/copyright)
- **National Museum of Natural History.** A consulta de meteoritos retornou 7.570 correspondências. Os quatro retornos amostrados eram fichas de espécime com imagem CC0, incluindo variantes de numeração próxima. Só vale incorporar uma seleção pequena se houver uma exposição sobre descoberta, coleta ou análise científica de meteoritos. [Coleções de mineralogia](https://naturalhistory.si.edu/research/mineral-sciences/collections-overview)

O primeiro lançamento cabe nas duas unidades principais. Uma expansão restrita ao Smithsonian faz sentido para automação industrial e para fontes históricas especializadas quando houver exposições que precisem delas. As três buscas foram sondagens da API. Seus totais não entram no censo de elegibilidade.

## Recomendação

1. **Lançar com cerca de 1.000 objetos visuais.** A simulação produz 545 candidatos C, 894 fichas A com evidência B e representação primária dos oito temas. Escolha primeiro os C mais distintos e complemente a galeria com fichas A de subtemas e funções que os destaques já selecionados não cobrem.
2. **Ampliar para 1.500 a 1.800 conforme a revisão editorial.** Entre fichas curtas, aceite as que identificam bem o objeto e sua finalidade, material ou contexto. Um objeto com pouco texto pode ser explorado visualmente e entrar em exposições quando uma afirmação a seu respeito estiver apoiada por fonte identificada. Apresente explicitamente a natureza do objeto quando for original confirmado, protótipo, modelo físico, modelo de patente, réplica, reprodução ou componente.
3. **Usar B sem foto como fonte complementar.** Incorpore um recorte direcionado por cobertura e conexão com a galeria. A coleção pública pode exigir foto CC0 enquanto a camada de evidência cita uma ficha sem foto pelo seu ID, fonte e trecho. A exibição não deve atribuir à peça ilustrada as propriedades de outro exemplar.
4. **Controlar séries nos resultados e exposições.** Diversifique por tipo, fabricante, época, mecanismo e imagem compartilhada. Mantenha variantes úteis acessíveis por busca explícita ou página de série.
5. **Reservar as decisões de recuperação para o experimento multilíngue.** Compare busca por ficha e por trecho, modelo pequeno e grande, dimensões, precisão numérica e necessidade de representações distintas em inglês, italiano e português brasileiro. Meça cobertura dos temas raros, precisão das citações, variedade nos primeiros resultados e efeito de fichas B sem foto. Escolha banco, índice, armazenamento total e infraestrutura depois dessa avaliação.

## Reprodução

Na raiz do repositório, com Python 3.13 disponível, use os comandos abaixo. `orjson` acelera a leitura e o script tem fallback para a biblioteca padrão. `tiktoken` baixa, na primeira execução, apenas o vocabulário público necessário para a contagem local. Pillow é usado na verificação de fotos. O mesmo ETag por shard recria a mesma leitura enquanto os arquivos estiverem disponíveis no S3 ou guardados localmente. Para pesquisar uma publicação posterior, use um cache novo. O manifesto da execução fica replicado nas estatísticas com chaves, bytes, linhas e ETags.

```bash
cd research/collection-sizing
export UV_CACHE_DIR="$PWD/.cache/uv"
uv pip install --target .cache/deps --python 3.13 \
  'orjson==3.11.5' 'tiktoken==0.12.0' 'pillow==12.0.0'
export PYTHONPATH="$PWD/.cache/deps"
uv run --no-project --python 3.13 python snapshot.py
uv run --no-project --python 3.13 python analyze.py
uv run --no-project --python 3.13 python verify.py --api --extra
uv run --no-project --python 3.13 python summarize.py
```

O cache ignorado pelo Git contém `snapshot.json`, arquivos `raw/<unidade>/<prefixo>-<etag>.txt`, o checkpoint `analysis.sqlite`, os JSONs auxiliares da API e `candidates.jsonl`. Este último tem uma ficha candidata por linha, com ID, museu, fonte e deslocamento S3, evidências por campo, mídia e licença, narrativa original, datas, marcadores de natureza e grupos de qualidade. O SQLite também guarda uma pequena seleção determinística de fichas excluídas para comparação. `analyze.py --pilot` cria um banco separado com oito prefixos fixos por unidade. `summarize.py --counts-only` regenera os agregados locais sem recalcular os cenários. Para reproduzir as verificações de URL, passe os trios `[id, finalidade, URL]` de `direct_urls` em [statistics.json](statistics.json) como lista JSON no argumento `verify.py --checks`. A seleção e as observações da leitura humana estão em [representative-records.json](representative-records.json).

As verificações de integridade reconciliaram tamanho, MD5, IDs, total de linhas, ausência de falhas de parsing, cinco faixas textuais, as interseções A/B/C e a soma de categorias multilabel. A conclusão é condicionada ao snapshot aberto dessas unidades e às regras exploratórias. Ausência no lote pode refletir publicação, digitalização ou direitos. A inspeção direta teve cobertura deliberadamente limitada, especialmente para qualidade de vista, condições do catálogo e falsos negativos.

