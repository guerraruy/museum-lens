# MuseumLens AI — Avaliação da recuperação semântica multilíngue

A melhor configuração observada foi **`text-embedding-3-large` com 1.536 dimensões e um vetor por ficha**. Recuperou um objeto ilustrado esperado nas cinco primeiras posições em 67 de 69 consultas e ficou com MRR@10 de **0,885**. A fusão com BM25 reduziu a qualidade global. Dividir as fichas longas também reduziu a recuperação de evidência na passagem mostrada. As fichas complementares aumentaram a cobertura de evidência e prejudicaram a posição dos objetos ilustrados quando concorreram com eles. O custo calculado ficou em **US$ 0,285943**, dentro do teto de US$ 1,00.

## Corpus e protocolo

O experimento usa **2.000 fichas ilustradas** e **700 fichas complementares sem fotografia aberta**, extraídas dos caches normalizados das investigações anteriores. A investigação do Smithsonian forneceu exemplos de evidências e tipos de consulta. O protótipo aprovado forneceu as três línguas e o contexto de uso. [Dimensionamento](../collection-sizing/REPORT.md) · [Ampliação do acervo](../collection-expansion/REPORT.md) · [Investigação Smithsonian](../smithsonian/REPORT.md) · [Protótipo aprovado](../../prototype/README.md)

Das fichas ilustradas, 1.000 são do Smithsonian (NMAH e NASM), em inglês, e 1.000 do Deutsches Museum, em alemão. As complementares são 620 do Smithsonian e 80 do Deutsches Museum. A seleção parte dos grupos A para visitação e B sem foto aberta para evidência, segundo as regras das etapas precedentes. As fotografias têm direitos abertos registrados no catálogo. A seleção reaproveita o resultado das verificações de imagem disponíveis, inclusive a exclusão de um termômetro Réaumur cujo serviço falhou. A entrega e a qualidade visual das 2.000 fotos ainda exigem verificação editorial.

A amostra inclui as oito áreas, com 191 a 314 fichas visuais por tema. A seleção alterna temas e faixas de extensão da narrativa. Entre as fichas visuais, 499 não têm narrativa, 341 têm de 1 a 39 palavras, 418 têm de 40 a 119, 486 têm de 120 a 299 e 256 têm 300 ou mais. O desempate usa o hash determinístico do ID, com limites de cinco fichas por título normalizado e 75 por série durante a amostragem. A inclusão inicial dos alvos da referência e uma reserva de 170 fichas NASM antecederam o preenchimento. Objetos com título e metadados breves, variantes de uma mesma série, peças auxiliares, modelos, protótipos, réplicas e originais participam das mesmas buscas. O manifesto mantém a identificação de origem, a instituição, o idioma, a natureza catalogada, a licença de metadados e, quando aplicável, os direitos e o crédito do recurso visual. Uma única foto por registro serve como referência no manifesto. [Manifesto do corpus](corpus-manifest.jsonl)

O texto de entrada concatena título e ID catalográfico, tipo ou classificação, assuntos, coleção, pessoas e organizações com seus papéis, datas qualificadas, lugares ou materiais quando presentes, e notas narrativas e técnicas. Os rótulos são próprios de cada fonte. O script reutiliza as projeções EDAN e LIDO que já removiam avisos, notas administrativas e repetições, limpa HTML residual e deduplica valores dentro das fichas. Textos idênticos compartilhados por registros distintos preservam seu vínculo com cada ficha. As datas, relações e atores estruturados continuam acessíveis no documento local de pesquisa. O Deutsches Museum é atribuído pela [edição LIDO 2026Q2](https://doi.org/10.5281/zenodo.23390321), sob [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), com seleção, normalização e agrupamento de campos como alterações. Os metadados Smithsonian são [CC0](https://creativecommons.org/publicdomain/zero/1.0/).

As 28 intenções têm versões naturais em inglês, italiano e português brasileiro, totalizando **84 consultas**. A referência parcial foi fixada antes da inspeção dos rankings, com registros, trechos literais e critérios específicos por intenção. Há 25 intenções positivas, das quais 23 têm alvo visual conhecido e duas têm alvo exclusivamente complementar. Os três controles tratam de ambiguidade, assunto fora do escopo e insuficiência com contraprova explícita. A comparação inicial usa as 69 consultas com alvos visuais conhecidos. A análise de evidência usa 75 consultas com alvos em qualquer papel, aplicando os mesmos denominadores ao corpus visual e ao ampliado. A auditoria posterior é registrada à parte e reaplicada igualmente às configurações. [Consultas e referências](queries.json)

A busca calcula cosseno exato com matrizes NumPy `float32`, com desempate por ID. Hit@5, Hit@10, MRR@10 e alvo conhecido na primeira posição usam a referência parcial. A cobertura de evidência mede a fração das facetas **esperadas** presentes entre os dez objetos recuperados, primeiro considerando a ficha de origem e depois a passagem efetivamente inspecionada. Para uma ficha inteira, a passagem corresponde aos primeiros 450 tokens, uma regra deliberadamente fixa que torna comparável a localização da evidência. Os trechos seletivos preservam localização com campo, índice da nota e do parágrafo e deslocamento em caracteres no texto normalizado. As métricas direcionais separam o corpus misto, onde ambos os idiomas disputam posição, de uma visão diagnóstica filtrada por idioma do documento. Os intervalos exploratórios de diferença de MRR são obtidos por 4.000 reamostragens pareadas por intenção, mantendo as três traduções juntas.

## Custo e equivalência dimensional

Na consulta de 5 de dezembro de 2026, a tarifa padrão por milhão de tokens de entrada era de US$ 0,02 no `text-embedding-3-small` e US$ 0,13 no `text-embedding-3-large`. A API aceita `dimensions` para a geração 3. As dimensões padrão são 1.536 e 3.072, respectivamente. Ambos os modelos responderam nas dimensões 512 e 1.536 usadas aqui. [Modelo small](https://developers.openai.com/api/docs/models/text-embedding-3-small) · [Modelo large](https://developers.openai.com/api/docs/models/text-embedding-3-large) · [Guia de embeddings](https://developers.openai.com/api/docs/guides/embeddings)

O plano contou `cl100k_base` localmente. O corpus visual soma 716.830 tokens e as consultas somam 2.005. O plano reservou 256.461 tokens para novos trechos e 284.251 para complementos. Antes da primeira chamada foram apresentados dois cenários, US$ 0,179 com truncamento validado e até US$ 0,286 com quatro passagens diretas mais as fases posteriores. O teto autorizado foi de US$ 1,00. A maior ficha ilustrada tinha 7.391 tokens e a maior complementar tinha 1.988.

O guia oficial descreve truncamento de prefixo com renormalização. Para cada modelo, conferimos 13 entradas que abrangiam fichas em inglês e alemão de vários tamanhos e três idiomas de consulta. O prefixo de 512, renormalizado a partir do vetor de 1.536, teve cosseno mínimo de 0,9999982 no small e 0,9999998 no large com os vetores diretos. O erro máximo por componente foi, respectivamente, 0,000266 e 0,000218 na comparação com a saída direta em `float32`, acima da tolerância de 0,00001. O experimento executou as quatro configurações diretamente. Os lotes da calibração foram reaproveitados.

Os 165 lotes concluídos processaram **3.416.052 tokens** segundo o campo de uso da API, em concordância com a contagem local. A comparação inicial custou **US$ 0,215651**, já incluída a calibração. Os novos trechos custaram **US$ 0,033340** e os complementos **US$ 0,036953**. BM25, RRF e auditoria foram locais. O total corresponde a tokens reportados multiplicados pelas tarifas publicadas. A cobrança efetiva do provedor não foi verificada. [Plano de custo](cost-plan.json) · [Registro agregado das chamadas](results.json)

## Modelos e dimensões

Resultados no corpus visual, com 69 consultas da referência fixa. “Topo” indica um alvo conhecido na primeira posição. A latência p50/p95 inclui cosseno, ordenação e coleta local das visões, com matriz residente e sem rede.

| Config. | Modelo | Dimensões | Topo | Hit@5 | Hit@10 | MRR@10 | MB de vetores | p50/p95 local |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| A | `text-embedding-3-small` | 512 | 73,9% | 85,5% | 94,2% | 0,796 | 4,10 | 0,88 / 1,33 ms |
| B | `text-embedding-3-small` | 1.536 | 71,0% | 88,4% | 92,8% | 0,790 | 12,29 | 1,41 / 2,04 ms |
| C | `text-embedding-3-large` | 512 | 78,3% | 97,1% | 97,1% | 0,856 | 4,10 | 0,92 / 1,45 ms |
| D | `text-embedding-3-large` | 1.536 | 82,6% | 97,1% | 97,1% | **0,885** | 12,29 | 1,34 / 1,92 ms |

O large com 512 dimensões encontrou alvos no top 5 igualmente bem, com um terço do espaço. Em 1.536 dimensões, o large levou um alvo conhecido ao topo em 57 consultas, contra 54 em 512 dimensões. O ganho de 0,029 em MRR sobre C é pequeno perante a incerteza da amostra. O intervalo pareado de D menos C vai de −0,021 a +0,086. Ainda assim, a diferença excedeu a perda tolerada de 0,025 pela regra de seleção usada antes dos rankings. A regra também exigiu perdas de no máximo cinco pontos percentuais no Hit@5 e de 0,085 no MRR por idioma ou par linguístico com ao menos cinco consultas. As duas dimensões têm o mesmo custo de API para o mesmo texto. O aumento incide no espaço e no cálculo local.

A auditoria posterior revisou 72 candidatos adicionais, reunindo o primeiro resultado das oito variantes nos três idiomas em 13 intenções predefinidas. Os candidatos foram apresentados sem identificação de sistema, posição ou pontuação, para leitura das fichas. Doze foram julgados claramente relevantes, 16 parciais e 44 irrelevantes. Os novos alvos ilustrados de relés levam a referência ampliada a 72 consultas visuais. Os MRRs de A, B, C e D passam a 0,840, 0,838, 0,911 e 0,934, respectivamente. D permanece na frente. Na consulta sobre observação celeste em inglês, o telescópio ultravioleta Hopkins chegou ao primeiro lugar de D e foi validado pela descrição de seu uso em voo. Sua ausência na referência inicial deixava CRISTA na quarta posição como primeiro alvo conhecido. [Auditoria de relevância](relevance-audit.json) · [Telescópio Hopkins](https://n2t.net/ark:/65665/nv90f5230d4-4c99-44da-8729-03fd13062406)

## Desempenho entre idiomas

| Config. | MRR@10 consulta em inglês | Em italiano | Em português brasileiro |
| --- | ---: | ---: | ---: |
| A | 0,813 | 0,775 | 0,800 |
| B | 0,854 | 0,740 | 0,775 |
| C | **0,913** | 0,812 | 0,844 |
| D | 0,906 | **0,859** | **0,891** |

O large em 1.536 dimensões se saiu melhor em italiano e português brasileiro, com ganhos sobre 512 de aproximadamente 0,047 de MRR em cada idioma. Para D, o Hit@10 por idioma foi 100% em inglês e 95,7% em italiano e português. Os dois casos sem alvo visual esperado no top 10 foram versões da mesma consulta sobre substituições em aeronaves e motores.

| Consulta → ficha | Intenções com alvo nesse idioma | MRR D no corpus misto | Hit@10 D no corpus misto | MRR D filtrado por idioma da ficha |
| --- | ---: | ---: | ---: | ---: |
| Inglês → inglês | 9 | 0,731 | 88,9% | 0,731 |
| Inglês → alemão | 18 | 0,829 | 94,4% | 0,944 |
| Italiano → inglês | 9 | 0,611 | 77,8% | 0,722 |
| Italiano → alemão | 18 | 0,838 | 100,0% | 0,917 |
| Português brasileiro → inglês | 9 | 0,667 | 77,8% | 0,741 |
| Português brasileiro → alemão | 18 | 0,833 | 94,4% | 0,898 |

O resultado alemão reflete também a composição das intenções e das fichas. Inglês e alemão correspondem a instituições diferentes, e 18 intenções têm alvo visual alemão, ante nove com alvo inglês, com sobreposição entre conjuntos. O corpus misto responde à pergunta operacional sobre competição por posições. A visão filtrada ajuda a localizar perdas sem recomendar que as fichas sejam filtradas pela língua do visitante. Para D, 57,6% dos resultados top 10 nas intenções positivas vieram do acervo alemão, 77,3% das listas incluíram as duas instituições e a média foi de 9,81 títulos distintos. A média da maior concentração em uma série por lista foi de 3,55 itens, usando a classificação ou coleção disponível como aproximação de série.

## BM25 e busca híbrida

A referência lexical usa BM25 com `k1=1,2` e `b=0,75`, segmentação Unicode, caixa baixa, remoção de diacríticos e uma lista fixa de palavras funcionais da consulta em três idiomas. A fusão RRF soma as contribuições dos 50 primeiros de cada lista com constante 60 e pesos iguais. Os scripts registram a lista de palavras e todos os parâmetros. O teste usa a mesma entrada textual, sem aliases, stemming, expansão ou tradução.

| Estratégia, corpus visual | Hit@5 | Hit@10 | MRR@10 | Facetas na passagem recuperada |
| --- | ---: | ---: | ---: | ---: |
| BM25 | 59,4% | 63,8% | 0,487 | 59,9% |
| Semântica D | **97,1%** | **97,1%** | **0,885** | **90,6%** |
| RRF | 84,1% | 91,3% | 0,728 | 84,1% |

RRF perdeu 0,157 de MRR ante D, com intervalo pareado de −0,270 a −0,045. Nomes de pessoas, fabricantes e modelos mantêm utilidade lexical. Em inglês, o RRF elevou o motor Curtiss do quarto para o primeiro lugar na pergunta sobre substituições por problemas de engenharia, e melhorou o par inglês → inglês de 0,731 para 0,889. No mesmo corpus, baixou inglês → alemão de 0,829 para 0,431. Em italiano, a sigla IBM elevou um computador IBM/360 ao topo da pergunta sobre microscopia de tunelamento e empurrou a réplica do microscópio para terceiro lugar. A configuração híbrida testada acrescentou complexidade e reduziu a qualidade global. [Motor Curtiss Challenger](https://n2t.net/ark:/65665/nv9a85efef3-ff17-4a45-891e-f3ba420f7893) · [Microscópio de tunelamento](https://digital.deutsches-museum.de/item/1993-432)

## Divisão seletiva de fichas longas

As 257 fichas visualmente elegíveis com mais de 650 tokens e ao menos dois trechos possíveis foram divididas. O algoritmo agrupa parágrafos e, quando necessário, subdivide em limites de frase ou palavra, com até 410 tokens de corpo e título repetido no trecho. As demais fichas usam o vetor original. Cada trecho aponta para seu ID e para os campos e posições da ficha. A pontuação máxima dos trechos determina a posição do objeto, e só o trecho vencedor entra na avaliação de evidência.

| Estratégia D | Vetores | MRR@10 visual | Hit@10 visual | Facetas na ficha | Facetas na passagem |
| --- | ---: | ---: | ---: | ---: | ---: |
| Ficha inteira | 2.000 | **0,885** | 97,1% | 92,8% | **90,6%** |
| Divisão seletiva | 2.573 | 0,873 | 97,1% | 92,8% | 84,8% |

A divisão acrescentou 573 vetores ao índice de comparação (+28,7%), chegando a 15,81 MB. Foi necessário gerar 830 vetores de trecho, pois 257 substituíram vetores inteiros. Entre os dez primeiros vetores brutos, houve em média 1,24 repetições da mesma ficha além da primeira ocorrência. Agrupar por ID resolveu a repetição na lista final. O MRR geral caiu 0,012, com intervalo pareado de −0,039 a +0,014. Entre as quatro intenções com alvo fixo sujeito à divisão, o MRR subiu 0,042, um sinal exploratório com poucos casos.

Na consulta em português e italiano sobre o primeiro microscópio de tunelamento da IBM, a ficha e o trecho ficaram em primeiro lugar. O início da ficha localizou o limite da óptica e o trecho vencedor localizou o princípio do tunelamento. O trecho perdeu o primeiro dado. Esse caso mostra por que a posição do objeto e a evidência mostrada precisam ser avaliadas separadamente. A divisão seletiva testada não se justifica como padrão nesta coleção. [Ficha da réplica do microscópio](https://digital.deutsches-museum.de/item/1993-432)

## Fontes complementares

| Estratégia D | MRR@10 objetos ilustrados | Hit@10 objetos ilustrados | Hit@10 qualquer referência | MRR@10 qualquer referência | Facetas mostradas, todos os papéis | Resultados ilustrados no top 10 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Só fichas ilustradas | **0,885** | 97,1% | 89,3% | 0,814 | 74,0% | 100,0% |
| Fichas ilustradas e complementares | 0,781 | 97,1% | **97,3%** | 0,835 | **90,0%** | 64,4% |

As 700 complementares acrescentaram 4,30 MB de vetores brutos e melhoraram a cobertura de facetas na passagem em **16 pontos percentuais**. Em dez intenções que tinham uma fonte complementar na referência fixa, pelo menos um complemento esperado entrou no top 10 em 27 de 30 consultas. O ganho de MRR incluindo os dois papéis foi de 0,021, com intervalo de −0,076 a +0,136. A queda de MRR dos alvos visuais foi de 0,104, com intervalo de −0,194 a −0,030. O resultado sustenta a utilidade das fontes para fundamentação e mostra o custo para a visitação quando os dois papéis competem na mesma lista.

- **Evidência nova.** O relé do Zuse Z3 apareceu em primeiro lugar nos três idiomas após a inclusão da ficha complementar. Em português, sem complementos, o Zuse Z4 ocupou o primeiro lugar. A ficha do Z3 documenta que aquele tipo de relé foi desenvolvido para comutação telefônica e usado no computador. Essa associação fica vinculada ao Z3. [Relé do Z3](https://digital.deutsches-museum.de/item/77863T1)
- **Comparação que exige duas fontes.** Em italiano, o endoscópio industrial alemão permaneceu em primeiro lugar e duas cápsulas endoscópicas médicas distintas do Smithsonian passaram ao segundo e terceiro. No Intel 4004 em português, a ficha técnica Smithsonian ficou em primeiro e deslocou as fichas ilustradas alemãs para segundo e terceiro. As evidências técnicas pertencem ao exemplar da respectiva ficha. [Endoscópio industrial](https://digital.deutsches-museum.de/item/1984-586) · [Cápsula M2A](https://n2t.net/ark:/65665/ng49ca746aa-a89d-704b-e053-15f76fa0b4fa) · [Intel 4004 Smithsonian](https://n2t.net/ark:/65665/ng49ca746a5-4c34-704b-e053-15f76fa0b4fa)
- **Concorrência indevida.** As válvulas de exibição do ENIAC ficaram acima do IBM 650 ao perguntar em português por computadores antigos a válvulas. A ficha é útil para verificar a premissa de outra pergunta, mas identifica válvulas posteriores ao uso do ENIAC. Na consulta sobre relés, a auditoria também encontrou modelos ilustrados que já sustentavam a explicação, como o relé de Gray. A vantagem dos complementos é mais clara nas lacunas de evidência que permanecem após olhar as fichas ilustradas. [Válvulas de exibição ENIAC](https://n2t.net/ark:/65665/ng49ca746ab-aaac-704b-e053-15f76fa0b4fa) · [Relé de Gray](https://n2t.net/ark:/65665/ng49ca746ab-8a01-704b-e053-15f76fa0b4fa)

## Casos de sucesso, falhas e limites

- **Sucesso entre idiomas.** O CRISTA ficou em primeiro lugar em inglês, italiano e português, com similaridades de 0,712, 0,662 e 0,647 no modelo D e as duas facetas recuperadas, medição de gases e resfriamento com hélio. Na busca em italiano por computadores a válvulas, D colocou o IBM 650 alemão em primeiro. Os modelos A e C colocaram o IBM/360 primeiro. A ficha do Zuse Z22 preserva a identificação do computador e da memória, mas carece de descrição das válvulas. [CRISTA](https://digital.deutsches-museum.de/item/2004-718) · [IBM 650](https://digital.deutsches-museum.de/item/1987-84)
- **Falha de evidência.** Na busca por componentes substituídos, D encontrou o motor Curtiss na quarta posição em inglês. Em italiano e português brasileiro, nenhum dos dois alvos de substituição documentada entrou no top 10. A versão em português trouxe em primeiro um componente que a ficha discute por danos de colisão com pássaros, fora da condição pedida. [Motor Curtiss](https://n2t.net/ark:/65665/nv9a85efef3-ff17-4a45-891e-f3ba420f7893) · [Segmento do Alpha Jet](https://digital.deutsches-museum.de/item/1997-179T2)
- **Ambiguidade.** Para “primeiras máquinas de Bell”, D priorizou o telefone de Alexander Graham Bell nos três idiomas e deixou o helicóptero Model 30 fora dos dez primeiros. BM25 encontrou as duas leituras nas três versões. A mistura com complementos pôs uma ficha de Bell Laboratories em primeiro na versão em português. Uma classificação única do nome perderia sentidos documentados no acervo. [Telefone experimental](https://n2t.net/ark:/65665/ng49ca746a5-1e5f-704b-e053-15f76fa0b4fa) · [Bell Model 30](https://n2t.net/ark:/65665/nv945f0c72c-4599-4edd-9737-deae08e8385b)
- **Fora de escopo e insuficiência.** A consulta por pinturas de Leonardo trouxe um painel de carro de bombeiros com topo entre 0,270 e 0,362 em D. Esse único controle de pinturas ficou abaixo dos topos positivos observados em D. Já a pergunta sobre uso das válvulas de exibição no ENIAC original trouxe componentes irrelevantes no corpus visual com topos entre 0,407 e 0,448, sobrepostos aos das buscas válidas. A ampliação retornou a contraprova no topo nos três idiomas, com cosseno entre 0,513 e 0,732. Uma pontuação alta pode identificar uma ficha que refuta a premissa. Este controle mede insuficiência na lista visual e recuperação de contraprova com os complementos. [Painel de carro de bombeiros](https://n2t.net/ark:/65665/ng49ca746ac-5ed0-704b-e053-15f76fa0b4fa) · [Válvulas de exibição ENIAC](https://n2t.net/ark:/65665/ng49ca746ab-aaac-704b-e053-15f76fa0b4fa)

A referência parcial e a auditoria de um único avaliador não permitem calcular precisão ou recall absolutos. As intenções foram adaptadas aos materiais existentes, com inclusão explícita de 52 IDs de referência no corpus, o que favorece a cobertura e torna os valores inadequados como estimativa de desempenho em tráfego real. A amostra tem poucas intenções por tema e apenas um controle de cada tipo. Os intervalos representam a variabilidade entre intenções desta amostra. A inspeção de 450 tokens pode subestimar o uso de contexto em fichas longas por sistemas que recuperam outra passagem da ficha inteira. A latência mede somente o lado local e varia com hardware, BLAS e carga. [Resultados e rankings completos](results.json)

## Configuração aprovada e avaliação posterior

Usar **`text-embedding-3-large` com 1.536 dimensões, `float32` e um vetor por ficha completa** como referência para a próxima etapa. Manter a busca semântica pura como ordenação principal de descoberta e distinguir fichas ilustradas e complementares pelo papel e pelo ID de origem. Nos resultados de visitação, limitar candidatos a objetos ilustrados. Ao procurar fundamentação, incluir as duas fontes e preservar a associação da afirmação ao exemplar. O conjunto visual exige apenas 12,29 MB brutos de vetores nesta escala e aproximadamente 30,72 MB para 5.000 fichas. Large com 512 dimensões é a alternativa se o espaço virar restrição, com Hit@5 igual e perda de posição principalmente em italiano e português neste conjunto.

As decisões aprovadas adotam essa configuração inicial e distinguem visitação de fundamentação, preferencialmente por filtros sobre a mesma base vetorial. [Decisões de produto](PRODUCT-DECISIONS.md)

A comparação inicial se baseou em 69 consultas, derivadas de 23 intenções com alvo ilustrado. A próxima avaliação precisa incluir consultas independentes de visitantes e medir a qualidade das respostas geradas pelo RAG, incluindo correção factual, fidelidade às fontes, atribuição ao exemplar e tratamento de evidência insuficiente. Continuam em aberto a curadoria e validação das imagens até 5.000 objetos e o formato editorial de apresentação e citação das fontes complementares.

## Reprodução

Na raiz do repositório, com Python 3.11 e os caches locais das etapas anteriores disponíveis:

```sh
cd research/retrieval-evaluation
python3.11 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python prepare.py --replay
.venv/bin/python embeddings.py plan
```

O modo `--replay` reconstrói `.cache/documents.jsonl` a partir do manifesto fixo e confere a identidade, o hash do texto e os literais da referência. São necessários `../collection-sizing/.cache/candidates.jsonl` e `../collection-expansion/.cache/dm-records.jsonl`. A tokenização reaproveita `../collection-sizing/.cache/tokenizer` quando disponível. As rotinas acima são locais. A reconstrução das fontes, se necessária em outra máquina, está documentada nos relatórios anteriores.

Para retomar uma execução autorizada, rode os comandos abaixo na mesma pasta e com a mesma `.cache/`. A chave é lida diretamente de `.env.local` na raiz do repositório. O estágio inicial consulta apenas os vetores ausentes. O estágio suplementar usa a configuração impressa por `--select`, D nesta execução.

```sh
.venv/bin/python embeddings.py initial
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1 .venv/bin/python evaluate.py --select
.venv/bin/python embeddings.py supplemental --config D
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1 .venv/bin/python evaluate.py
.venv/bin/python embeddings.py ledger
```

Com o cache completo, basta `prepare.py --replay` se a projeção local estiver ausente e depois `evaluate.py` para recalcular os rankings sem rede. A tabela SQLite em `.cache/embeddings.sqlite` guarda vetores por modelo, dimensão e SHA-256 do texto, e contabiliza lotes e tokens reportados pela API. A resposta e o estado de sucesso são gravados juntos. Uma interrupção antes de confirmar a resposta deixa a reserva do lote no teto e permite retomar os demais. Os tempos locais variam entre execuções. Embeddings, projeções, dependências e o ambiente virtual ficam ignorados pelo Git.
