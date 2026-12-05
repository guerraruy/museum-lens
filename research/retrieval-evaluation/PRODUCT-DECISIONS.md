# MuseumLens AI — Decisões aprovadas para recuperação

## Configuração inicial

- Usar `text-embedding-3-large` com 1.536 dimensões, armazenadas em `float32`, e um vetor por ficha completa.
- Usar busca semântica como mecanismo principal. Usar correspondências exatas para identificadores, nomes ou modelos e filtros estruturados para os metadados disponíveis.
- Deixar a fusão RRF, os rerankers e a divisão de fichas em trechos fora da configuração inicial.
- Preservar os documentos originais em inglês e alemão, com identificador, idioma e proveniência vinculados à ficha.

## Visitação e fundamentação

- Distinguir a recuperação de objetos visitáveis da recuperação de evidências, preferencialmente com filtros de metadados sobre uma base vetorial compartilhada.
- Na visitação, limitar os candidatos a objetos visitáveis. Na fundamentação, incluir fichas dos objetos e fontes textuais complementares sem imagens. Vincular cada evidência ao seu registro e exemplar de origem.
- Disponibilizar um painel técnico opcional com dados reais de cada execução, como modelo, dimensão, filtros aplicados, IDs das fichas recuperadas e, quando coletadas, pontuações e latências.

## Limites e avaliação posterior

A avaliação usou 2.000 fichas ilustradas e 700 complementares, com 28 intenções em três idiomas e 69 consultas na comparação inicial de objetos visitáveis. As intenções foram adaptadas ao acervo, a referência é parcial e a auditoria teve um único avaliador. O tamanho da amostra limita conclusões por tema, por par de idiomas e para consultas ambíguas ou fora do escopo.

Avaliar posteriormente consultas independentes de visitantes em inglês, italiano e português brasileiro. Avaliar também as respostas geradas pelo RAG, incluindo correção factual, sustentação das afirmações pelas fontes citadas, atribuição ao exemplar correto e tratamento de evidência insuficiente. Esta etapa mediu recuperação. [Relatório da avaliação](REPORT.md) · [Resultados e rankings](results.json)
