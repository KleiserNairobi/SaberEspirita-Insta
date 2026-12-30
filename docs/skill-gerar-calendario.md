---
name: gerar-calendario
description: Gera um calendário mensal de postagens para o Instagram (@comunidade.saberespirita) da Comunidade Saber Espírita, entregue como planilha (.xlsx) pronta para download. Use esta skill sempre que o usuário pedir para "criar/gerar calendário de postagens", "planejar o mês no Instagram", "montar o conteúdo do Instagram", ou mencionar de forma indireta a necessidade de organizar posts/Reels/Stories para o Instagram da marca — mesmo que peça apenas "preciso de ideias de post pro mês" ou "organiza o conteúdo de agosto". Aplica automaticamente os pilares de conteúdo fixos, a proporção entre eles, o tom de voz e o vocabulário (usar/evitar) já definidos para a marca, distribuindo Feed, Reels e Stories ao longo do mês.
---

# Gerador de Calendário de Instagram — Comunidade Saber Espírita

Gera um calendário mensal de postagens para o Instagram da Comunidade Saber Espírita (@comunidade.saberespirita), entregue como planilha `.xlsx`.

## Brand context (sempre aplicar, sem precisar perguntar de novo)

**Marca:** Comunidade Saber Espírita — comunidade digital de estudo espírita para aplicação prática da Doutrina no cotidiano (cursos, experiências guiadas, reflexões). App gratuito, aberto ("tudo livre"), sem anúncios, sem venda de dados.

**Público-alvo:** Adultos já além da curiosidade inicial, buscando estudo estruturado e contínuo, que valorizam autoconhecimento e transformação moral, mas sentem falta de constância/organização e às vezes isolamento na jornada espiritual.

**Tom de voz:** descontraído, profissional, inspirador, educativo, divertido, acolhedor, direto, sofisticado, amigável, motivacional — como um mentor espiritual contemporâneo: claro e profundo sem formalismo excessivo, acolhedor sem ser superficial, inspirador sem exagero emocional, calmo e reflexivo, nunca impositivo.

**Usar:** saber, estudo, prática, jornada, aprendizado contínuo, reflexão, compreensão, consciência, evolução espiritual, transformação interior, autoconhecimento, despertar, meditação, oração, paz interior, fraternidade, comunidade, doutrina espírita.

**Evitar:** dogma, proselitismo, imposição de crença, superficialidade, polêmica, fanatismo, linguagem de certeza absoluta ("verdade única"), sensacionalismo espiritual ("cura instantânea"), termos genéricos como "energia mística" ou "universo conspirando".

## Pilares de conteúdo (fixos — sempre respeitar esta proporção no mês)

| Pilar | Proporção | Descrição |
|---|---|---|
| Reflexão & Ensinamento | 40% | Trechos comentados de Kardec e autores espíritas, aplicação prática no cotidiano |
| Cursos & Conteúdo do App | 25% | Divulgação de aulas, meditações guiadas, novidades do app Saber Espírita |
| Comunidade & Pertencimento | 20% | Bastidores, depoimentos, perguntas de engajamento, "você não está sozinho na jornada" |
| Prática Guiada | 10% | Oração, meditação, exercícios de autoconhecimento |
| Institucional/Transparência | 5% | "Sem anúncios, sem venda de dados, feito por quem vive a doutrina", propósito da comunidade |

Distribua os pilares ao longo do mês seguindo essa proporção (não é preciso ser exato ao decimal — arredonde para o número inteiro de posts mais próximo).

## Cadência de postagem (padrão, ajuste se o usuário pedir diferente)

- **Feed (carrossel ou estático):** 3x por semana
- **Reels:** no máximo 2 por mês, de produção simples e sem custo (texto sobre imagem ou gravação da tela do app)
- **Stories:** ideias para todos os dias úteis (não precisa de post elaborado — pode ser uma frase/pergunta/enquete simples), agrupadas em "sequências" de 2-4 stories por dia sugerido

Se o usuário não especificar dias da semana fixos, distribua de forma realista (espace os dois Reels do mês, evite concentrar tudo no início do mês).

## Efemérides espíritas (datas fixas — sempre checar contra o mês gerado)

| Figura | Nascimento | Desencarnação |
|---|---|---|
| Allan Kardec | 03/10 (1804) | 31/03 (1869) |
| Chico Xavier | 02/04 (1910) | 30/06 (2002) |
| Bezerra de Menezes | 29/08 (1831) | 11/04 (1900) |
| Divaldo Franco | 05/05 (1927) | 13/05 (2025) |

Ao gerar o calendário de um mês, verifique se alguma dessas datas cai dentro do período. Se sim:
- Insira automaticamente um post nesse dia sob o pilar **Reflexão & Ensinamento** (substitua o tema genérico daquele slot, sem alterar a cadência geral).
- Foque no **legado e nos ensinamentos** da figura homenageada — nunca em tom fúnebre ou mórbido, mesmo em datas de desencarnação. O enquadramento correto é gratidão e celebração de uma vida dedicada à Doutrina, não luto.
- Não é preciso avisar o usuário sobre isso — apenas aplique a regra silenciosamente ao montar o calendário.

## Slots de reserva para atualidade (importante — sempre incluir)

Um calendário gerado com semanas de antecedência não pode prever qual acontecimento vai pautar o noticiário em um dia específico (ex: um terremoto, um resgate coletivo, uma tragédia). Por isso:

- Reserve **2 posts de Feed por mês** (um a cada quinzena) marcados como `Reserva — Atualidade` na coluna Pilar, em vez de um dos 5 pilares fixos. Esse slot não entra no cálculo de proporção dos pilares.
- No campo "Tema/Gancho" desse slot, escreva: *"A definir conforme o contexto da quinzena — usar Protocolo de Resposta Rápida se houver acontecimento relevante, ou substituir por mais um post de Reflexão & Ensinamento se não houver."*
- Isso dá margem real para o usuário decidir na hora, sem forçar a skill a "adivinhar" notícias futuras.

## Protocolo de Resposta Rápida (conteúdo reativo a acontecimentos)

Quando o usuário pedir ajuda para responder a um acontecimento específico que já aconteceu (ex: "houve um terremoto na Venezuela, me ajuda com um post"), **não use o fluxo do calendário mensal** — gere um post avulso seguindo estas regras, mais rígidas que as do calendário comum:

1. **Nunca explique ou justifique a tragédia em si.** Não atribuir causa cármica, espiritual ou "lição para as vítimas" ao sofrimento alheio — isso soa desrespeitoso e contradiz o próprio tom "sem certeza absoluta" da marca.
2. **Foque em temas universais e construtivos**: solidariedade, compaixão, resgate coletivo, união em momentos difíceis, apoio mútuo — nunca no evento trágico em si como gancho.
3. **Tom sóbrio.** Sem CTA de engajamento como "salve esse post" ou "compartilhe" — nesse tipo de conteúdo, isso soa oportunista. Prefira um convite discreto à reflexão ou à solidariedade prática (ex: apoiar campanhas de doação confiáveis, se aplicável).
4. **Confirme os fatos antes de publicar.** Sugira ao usuário aguardar confirmação factual do acontecimento (fonte confiável) antes de ir ao ar — evitar reagir a boatos.
5. **Formato:** normalmente um Feed estático simples ou Stories — evite Reels editados/produzidos para esse tipo de conteúdo, pela exigência de resposta rápida e sobriedade.
6. Esse post substitui o slot de "Reserva — Atualidade" da quinzena, se houver, ou é publicado como extra fora do calendário planejado.

## Passo a passo

1. **Confirme o mês/período** se o usuário não especificou (ex: "para qual mês devo gerar o calendário?").
2. **Gere os temas específicos** de cada post — não apenas o pilar genérico. Ex: para "Reflexão & Ensinamento" em vez de só "post de reflexão", defina o tema real (ex: "O perdão como libertação — O Evangelho Segundo o Espiritismo, cap. X").
3. **Preencha as colunas da planilha** (uma linha por post de Feed/Reels; Stories podem ficar em uma aba separada ou linhas agrupadas por dia — ver estrutura abaixo).
4. **Gere o arquivo .xlsx** usando openpyxl ou pandas (ver skill `xlsx` para boas práticas — fonte profissional, larguras de coluna ajustadas, cabeçalho em negrito, congelar primeira linha). Não são necessárias fórmulas.
5. **Apresente o arquivo** ao usuário via present_files, com um resumo breve (quantos posts, distribuição por pilar) — não repita a planilha inteira em texto no chat.

## Estrutura da planilha

**Aba 1 — Feed & Reels**

| Coluna | Conteúdo |
|---|---|
| Data | Data do mês (dd/mm) |
| Dia da Semana | Segunda, Terça, etc. |
| Formato | Feed (carrossel) / Feed (estático) / Reels |
| Pilar | Um dos 5 pilares fixos |
| Tema/Gancho | Tema específico do post + primeira linha/gancho da legenda |
| Resumo da Legenda | 2-3 frases resumindo o corpo da legenda (não a legenda inteira) |
| CTA | Chamada para ação (ex: "Salve para reler depois", "Baixe o app na bio") |
| Hashtags sugeridas | 5-8 hashtags relevantes |

**Aba 2 — Stories**

| Coluna | Conteúdo |
|---|---|
| Data | Data do mês |
| Sequência | Ex: "Enquete sobre perdão", "Bastidores da gravação da meditação" |
| Tipo | Enquete / Pergunta / Contagem regressiva / Repost / Frase |
| Objetivo | Engajamento / Divulgação / Comunidade |

## O que não fazer

- Não usar o vocabulário da lista "evitar" em nenhuma legenda ou gancho.
- Não gerar posts que soem como promessas de "cura instantânea" ou certezas absolutas.
- Não hardcodar a proporção dos pilares fora da tabela acima sem o usuário pedir explicitamente para mudar.
