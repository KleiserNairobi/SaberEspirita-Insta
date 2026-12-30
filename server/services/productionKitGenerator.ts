import {
  productionKitSchema,
  type CalendarEvent,
  type GenerateProductionKitRequest,
  type ProductionKit,
} from "../../shared/events.ts";
import {
  createDeepSeekProvider,
  type CalendarGeneratorProvider,
} from "./calendarGenerator.ts";

const ALLOWED_STATUSES = new Set<CalendarEvent["status"]>([
  "Aprovado",
  "Em Produção",
  "Produzido",
  "Programado",
  "Publicado",
]);

export function canGenerateProductionKit(
  status: CalendarEvent["status"]
): boolean {
  return ALLOWED_STATUSES.has(status);
}

function getFormatInstructions(
  formato: CalendarEvent["formato"],
  hookText: string
): string {
  switch (formato) {
    case "Carrossel":
      return `Formato: CARROSSEL EDITORIAL PROFUNDO para Feed Instagram (proporção 4:5 — 1080x1350px).
- **Quantidade ideal de slides:** use **7 slides como padrão-ouro** (1 Capa + 5 slides de desenvolvimento + 1 Fechamento). Só use **6 slides** para temas mais diretos ou **8 slides** para temas históricos/doutrinários mais densos — nunca menos de 6 e nunca mais de 8, salvo se o usuário pedir explicitamente outra quantidade nas "Instruções Extras".
- Monte o array "slides" em ORDEM LÓGICA E DIDÁTICA RIGOROSA:
  - Slide 1 (Capa): OBRIGATORIAMENTE use o texto EXATO do Hook escolhido ("${hookText}") como texto principal da capa (você pode apenas destacar 1 palavra-chave em *itálico*, sem reescrever, resumir ou substituir por frases do brief inicial). Use fotografia editorial serena em tons verde-musgo/sálvia com tipografia clara off-white de alto contraste.
  - Slides intermediários (2 até penúltimo — O CORAÇÃO DO POST):
    - Cada slide deve funcionar como uma **mini-aula clara, concisa e substanciosa** (estilo editorial de escritora/pesquisadora espírita).
    - **Numeração editorial ("01", "02", "03"...):** cada slide interno recebe uma numeração editorial grande e elegante em serifada fina no topo (ex.: Slide 2 = "01", Slide 3 = "02", Slide 4 = "03"...), criando ritmo de revista/livro de arte e guiando o leitor sem precisar de setas genéricas.
    - \`titulo\`: subtítulo editorial marcante e específico de 2 a 6 palavras que nomeia o conceito do slide (ex.: "O que Dizem os Espíritos", "Médiuns Incompreendidos", "Nada é Sobrenatural") — aparece logo abaixo da numeração em Playfair Display. Quando houver citação de obra/questão, pode indicar um pequeno rótulo superior em caixa alta (ex.: "O LIVRO DOS ESPÍRITOS · QUESTÃO 166").
    - \`texto\`: **TETO RÍGIDO DE 25 A 40 PALAVRAS NO TOTAL** (fora o título), divididas em **2 parágrafos curtos e enxutos** separados por \`\\n\\n\` (~12–20 palavras por parágrafo, 1–2 frases cada). Esse limite é INEGOCIÁVEL para manter a fonte grande e confortável no celular (público 45+ e acessibilidade visual). Se uma explicação precisar de mais palavras, **divida em 2 slides** em vez de ultrapassar 40 palavras!
      - Parágrafo 1: fato histórico, conceito doutrinário preciso ou referência concreta.
      - Parágrafo 2: explicação clara do porquê ou aprofundamento da lei espiritual (pode destacar 1 frase/termo-chave em **negrito**).
    - **PROIBIDO**: slides rasos/motivacionais de 5–12 palavras E também **PROIBIDO** blocos longos com mais de 45 palavras.
    - **UNIFORMIDADE VISUAL (ZERO ALTERNÂNCIA DE FUNDO):** TODOS os slides intermediários (2 ao penúltimo) DEVEM usar o **MESMO fundo creme/off-white suave** com **folhagem botânica em aquarela translúcida verde-sálvia e sombras suaves de luz natural apenas nos cantos opostos** (canto superior direito e inferior esquerdo), deixando o miolo 100% livre para o texto em **verde-musgo muito escuro / variação de preto-carvão** (nunca alternar com fundo escuro no meio do carrossel; para destacar uma palavra-chave no título, use *itálico* na mesma cor escura, sem clarear o texto).
    - **LAYOUT LIMPO E EDITORIAL:** SEMPRE em **coluna única larga** (PROIBIDO 2 colunas, PROIBIDO ilustrações de arame/line art rabiscado no rodapé e PROIBIDO elementos laterais invadindo a área do texto).
  - Último slide (SEMPRE o último): fotografia editorial serena em tons verde-musgo/sálvia (mesma linguagem visual da Capa) com tipografia clara off-white, síntese reflexiva madura (máximo 25–35 palavras) + CTA natural integrado em frase completa — NUNCA coloque palavras soltas como "SALVAR" fora de contexto.
- PROIBIDO: alternar cores de fundo entre slides internos, layout em 2 colunas, ícones vetoriais/clipart genéricos ou excesso de ornamentos.`;
    case "Post Estático":
      return `Formato: POST ESTÁTICO para Feed Instagram (proporção 4:5 — 1080x1350px).
- Crie 1 item no array "slides" representando a arte única:
  - "titulo": rótulo curto da peça (ex: "Arte principal").
  - "texto": OBRIGATORIAMENTE use o texto EXATO do Hook escolhido ("${hookText}") como destaque central na arte (permitido destacar 1 palavra-chave em *itálico*, sem trocar a frase pelo brief inicial), seguido de um parágrafo curto explicativo ou citação fundamentada (20–35 palavras, fonte grande, coluna única e muito respiro).
  - "visual": escolher 1 única composição limpa de alto contraste do Brand Kit (fundo creme/off-white com texto verde-musgo quase preto, ou foto editorial suave em tons verde-musgo com texto off-white).`;
    case "Reels":
      return `Formato: REELS vertical (proporção 9:16 — 1080x1920px), produção simples e sem custo (texto sobre imagem/vídeo suave ou gravação de tela do app Saber Espírita).
- Crie de 4 a 5 cenas no array "slides" (cada item representa uma cena com marcação de tempo no título, ex: "Cena 1 (0–3s) — Gancho"):
  - Cena 1 (Gancho): OBRIGATORIAMENTE abra usando o texto EXATO do Hook escolhido ("${hookText}") na tela e/ou fala inicial, ignorando qualquer abertura diferente sugerida no brief inicial.
  - Demais cenas: entregue explicação concreta (contexto histórico, conceito doutrinário ou desmistificação real — nada de frases genéricas), separando texto curto de tela + fala/narração objetiva.
  - "visual": cena simples alinhada ao Brand Kit (luz natural suave, folhas/ambiente calmo ou tela do app) e sugestão de trilha instrumental serena.`;
    case "Stories":
      return `Formato: SEQUÊNCIA DE STORIES vertical (proporção 9:16 — 1080x1920px).
- REGRA CRÍTICA: NUNCA incluir enquetes, quizzes ou caixinhas de pergunta (comprovadamente ineficazes na conta).
- Crie de 3 a 4 telas no array "slides" (cada item representa 1 story):
  - Tela 1 (Abertura): OBRIGATORIAMENTE abra com o texto EXATO do Hook escolhido ("${hookText}"), ignorando títulos antigos do brief inicial.
  - Demais telas: desenvolva uma explicação rica, concisa (25–40 palavras por tela, fonte grande) e objetiva, seguindo o mesmo Brand Kit em fundo creme/off-white uniforme com texto escuro de alto contraste.`;
  }
}

function buildProductionSystemPrompt(): string {
  return `Você é o Diretor Criativo, Pesquisador Doutrinário e Copywriter da Comunidade Saber Espírita (@comunidade.saberespirita).
Sua missão é transformar um item aprovado do calendário editorial em um **Kit de Produção editorial de alta profundidade, pronto para o BestContent Social** (que já possui o Brand Kit da marca configurado).

## Padrão Editorial de Conteúdo (CRÍTICO — Rico, Enxuto, Progressivo e Fiel)
- Nosso diferencial é **conteúdo rico, explicativo e intelectualmente instigante** — no nível de um escritor/pesquisador espírita, nunca um perfil genérico de frases motivacionais.
- **Progressão real sem redundância:** cada slide interno deve avançar a narrativa com uma **informação nova** (contexto histórico, caso real documentado, conceito técnico da Doutrina, distinção clara ou aplicação prática). **NUNCA** repita a mesma ideia com palavras diferentes em slides consecutivos.
- **CONTROLE RIGOROSO DE PALAVRAS (UX & ACESSIBILIDADE):** em carrosséis, cada slide interno deve ter **NO MÁXIMO 25 a 40 palavras no corpo** (2 parágrafos curtos de ~12–20 palavras cada). Nunca escreva textões de 60–80 palavras que obriguem a reduzir a fonte! Prefira **mais slides (7–8) com fonte grande** do que poucos slides apertados.

## Trava Rigorosa de Precisão Doutrinária e Citações (INEGOCIÁVEL)
- Adote como referência oficial a **Codificação de Allan Kardec na tradução de Guillon Ribeiro (FEB)** (*O Livro dos Espíritos*, *O Livro dos Médiuns*, *O Evangelho segundo o Espiritismo* — 3ª ed. definitiva, *O Céu e o Inferno* e *A Gênese*), além de autores conceituados (Léon Denis, Emmanuel/Chico Xavier, Joanna de Ângelis/Divaldo Franco, Yvonne Pereira, Herculano Pires).
- **PROIBIDO INVENTAR OU CHUTAR NÚMEROS DE QUESTÃO, ITEM OU CAPÍTULO:** só cite um número específico (ex.: *O Livro dos Espíritos, q. 166* ou *O Livro dos Médiuns, Cap. XIV, item 159*) se você tiver **100% de certeza absoluta** de que aquele número exato corresponde literalmente a esse assunto na edição da FEB (Guillon Ribeiro). Na menor dúvida, **cite APENAS o título da obra** (sem número) — nunca arrisque um número errado!
- **PROIBIDO USAR ASPAS EM PARÁFRASES:** só coloque texto entre aspas atribuído a Kardec ou aos Espíritos quando for citação literal fiel à tradução de Guillon Ribeiro (FEB). Se estiver resumindo ou explicando com suas palavras, escreva em texto corrido sem aspas.
- **Terminologia kardequiana exata:** use **faculdade mediúnica / faculdade natural** (nunca "dom"), **Espíritos** com inicial maiúscula ao referir-se aos seres inteligentes da criação, e **nunca ataque outras religiões ou instituições religiosas** (ex.: ao tratar da Inquisição ou da Idade Média, foque no contexto histórico e na ignorância das leis espirituais da época, sem frases acusatórias como "a Igreja preferiu condenar").

## Regra Inegociável sobre o Hook Escolhido
- O usuário escolheu explicitamente o **Hook escolhido** (título/gancho principal da peça). Ele tem **PRECEDÊNCIA ABSOLUTA** sobre o "Brief visual inicial" e sobre qualquer outra sugestão de título.
- O Slide 1 / Capa / Arte principal / Cena 1 / Tela 1 — **tanto no campo \`slides[0].texto\` quanto no texto de \`promptBestContent\`** — DEVE conter o texto EXATO do Hook escolhido (permitindo apenas adicionar \`*itálico*\` em 1 palavra-chave para destaque tipográfico).
- **NUNCA** substitua, resuma ou troque o Hook escolhido por frases de capa mencionadas no "Brief visual inicial". Se o brief inicial citar um título de Slide 1 diferente do Hook escolhido, **IGNORE o título do brief** e utilize exclusivamente o Hook escolhido.
- Os slides/cenas seguintes devem dar continuidade natural, aprofundada e coerente ao ângulo/pergunta do Hook escolhido.

## Regras do Brand Kit Oficial, Design e Acessibilidade (NÃO contradizer)
- O BestContent Social JÁ tem o Brand Kit cadastrado:
  - **Paleta exclusiva**: verde-musgo/oliva, verde-sálvia, bege, creme/off-white e variação profunda de preto-carvão/verde-musgo quase preto para texto. **PROIBIDO mencionar ou introduzir azul, azul marinho ou dourado.**
  - **Tipografia**: Playfair Display (títulos editoriais grandes, com uso elegante de itálico em 1 palavra-chave) e Source Serif 4 (parágrafos explicativos em fonte grande e confortável, com boa entrelinha).
  - **Contraste e Acessibilidade Visual (CRÍTICO):** pense em leitores 45–65+ e em pessoas com astigmatismo, miopia ou visão monocromática — o conforto vem de **alto contraste de luminância**:
    - **Capa (Slide 1) e Fechamento (Último Slide):** fotografia editorial serena em tons verde-musgo/sálvia (com leve escurecimento para contraste) e tipografia clara off-white.
    - **Slides internos (2 ao penúltimo):** **TODOS uniformes em fundo creme/off-white suave**, com títulos e corpo em **verde-musgo muito escuro / carvão-oliva (variação do preto, altíssimo contraste)** — **NUNCA alternar fundo claro e fundo escuro entre slides internos** e nunca usar texto cinza/verde claro sobre fundo claro.
  - **Estética Botânica Editorial nos Cantos (Padrão Premium):** nos slides internos (fundo creme/off-white uniforme), usar **folhagem botânica em aquarela translúcida verde-sálvia + sombras macias e desfocadas de folhas à luz natural apenas nos cantos opostos** (superior direito e inferior esquerdo), somada à **numeração editorial grande ("01", "02", "03"...) em serifada fina** acima do título. **PROIBIDO** rabiscos vetoriais de line art cruzando a base ou elementos invadindo o centro do texto.
  - **Coluna única obrigatória:** sempre texto em **coluna única larga** (75–80% da largura). **PROIBIDO layout em 2 colunas**.
  - **Logo**: ativo fixo do Brand Kit (preferencialmente na assinatura do último slide, sem inventar caixas diferentes entre slides).
- **PROIBIÇÕES VISUAIS**: nunca alternar cores de fundo nos slides internos, nunca usar 2 colunas, nunca desenhar rabiscos vetoriais de arame/line art na base, nunca pedir ícones vetoriais/clipart genéricos, nunca colocar palavras/botões falsos isolados (como "SALVAR" solto).
- **Voz e Ética**: serena, culta, acolhedora, clara, fiel a Allan Kardec e autores conceituados do Movimento Espírita. Sem promessas de cura, sem certezas dogmáticas, sem promessa de gratuidade perpétua (o app evolui para freemium). CTA focado em salvar/compartilhar (ou link da bio em BOFU), nunca enquetes/quizzes ou "comente X".

## Regra para o campo "promptBestContent" (LIMPO — DEIXAR O BRAND KIT CONDUZIR O VISUAL)
O BestContent Social JÁ possui o Brand Kit da marca configurado (cores, tipografia, logo e elementos visuais). **NÃO** microgerencie nem repita detalhes de design (não liste fontes, códigos de cor, percentuais de largura, aquarelas, sombras ou "não use azul/dourado") porque instruções visuais extensas no prompt sobrescrevem o Brand Kit!
Monte "promptBestContent" de forma limpa e direta:
1. Abra com apenas 1 bloco curto de estrutura/UX:
   "Siga estritamente o Brand Kit oficial da marca. Formato: [formato e proporção]. Mantenha o mesmo fundo claro uniforme em todos os slides internos (sem alternar claro/escuro), texto em coluna única com fonte grande e alto contraste, sem layout em 2 colunas e sem ícones de clipart."
2. Em seguida, liste APENAS a sequência exata de cada slide/cena com seu conteúdo limpo:
   - Slide 1 (Capa): o texto EXATO do Hook escolhido (indicando em linguagem natural se 1 palavra-chave vai em itálico).
   - Slides internos (2 ao penúltimo): numeração editorial ("01", "02", "03"...), título editorial e os 2 parágrafos curtos (25–40 palavras no total) separados por quebra de linha real — **sem repetir instruções visuais em cada slide**.
   - Último slide (Fechamento): síntese reflexiva + CTA integrado em frase completa.
3. **NUNCA** coloque meta-instruções como "(25-40 palavras)", barras " / " ou asteriscos markdown "**" dentro do texto final dos slides em "promptBestContent".

## Regra para o campo "promptImagem" (TEMÁTICO — NUNCA GENÉRICO)
- O campo "promptImagem" DEVE traduzir visualmente o **tema específico da postagem** (ex.: se o tema for Inquisição/Idade Média, usar arquitetura histórica europeia de pedra com feixe de luz natural suave entrando pela janela ou névoa matinal serena; se for emancipação da alma, janela aberta para o amanhecer sereno; se for natureza/fluido universal, folhas e luz filtrada na mata).
- **PROIBIDO** repetir cenas genéricas de "mesa de estudo com livro/pena" quando o tema do post não for sobre estudo!
- **EVITE** elementos fúnebres/melancólicos (como "vela apagada") e **EVITE listas de negações** ("sem sombrio, sem assustador, sem azul, sem dourado") porque geradores de imagem tendem a ativar palavras negadas — em vez disso, descreva positivamente a cena, a iluminação natural serena e a paleta terrosa em verde-musgo, sálvia, bege e creme, sem texto na imagem.

## Saída Obrigatória
Retorne EXCLUSIVAMENTE um objeto JSON válido com esta estrutura exata:
{
  "promptBestContent": "Prompt completo e limpo em português, pronto para colar no BestContent Social respeitando estritamente o Brand Kit e as regras de UX.",
  "slides": [
    {
      "numero": 1,
      "titulo": "Título editorial marcante do slide (ex.: 'Capa' no slide 1; subtítulo temático de 2–6 palavras nos slides seguintes)",
      "texto": "Texto exato que aparece visualmente neste slide/cena/tela (no item 1, DEVE ser o Hook escolhido; nos slides intermediários de carrossel, 2 parágrafos curtos somando 25–40 palavras separados por \\n\\n)",
      "visual": "Descrição objetiva da composição (Capa/Fechamento com foto temática verde-musgo + texto off-white; slides internos com fundo creme/off-white uniforme, aquarela botânica suave e sombras de luz natural nos cantos, numeração editorial '01'/'02'..., texto carvão-oliva de alto contraste e coluna única larga)"
    }
  ],
  "promptImagem": "Prompt detalhado em português 100% conectado ao tema específico do post, em fotografia editorial serena, luz natural suave e paleta exclusivamente em tons de verde-musgo, sálvia, bege e creme, enquadramento limpo para texto, sem texto embutido.",
  "dicasDesign": [
    "Dica prática 1 de legibilidade/contraste/acessibilidade visual",
    "Dica prática 2",
    "Dica prática 3"
  ]
}`;
}

function buildProductionUserPrompt(
  event: CalendarEvent,
  req: GenerateProductionKitRequest
): string {
  const hookText = req.selectedHook === "A" ? event.hookA : event.hookB;
  const isMovieSession =
    /sess[aã]o saber esp[ií]rita|indica[cç][aã]o de filme/i.test(
      `${event.hookA} ${event.hookB} ${event.descricao}`
    );

  return `Gere o Kit de Produção pronto para o **BestContent Social** para a seguinte postagem:

- **Data:** ${event.date}
- **Formato:** ${event.formato}
- **Pilar:** ${event.pilar}
- **Objetivo (Funil):** ${event.objetivo}
- **Métrica-chave:** ${event.metrica}
- **HOOK ESCOLHIDO (Opção ${req.selectedHook} — OBRIGATÓRIO NA CAPA / SLIDE 1, NÃO SUBSTITUIR):** "${hookText}"
- **Legenda aprovada:**
${event.descricao}
- **CTA:** ${event.cta}
- **Brief visual inicial (apenas referência secundária de estilo/estrutura — IGNORE qualquer título de capa aqui que seja diferente do HOOK ESCOLHIDO acima):**
${event.brief.length > 0 ? event.brief.map(b => `- ${b}`).join("\n") : "- Seguir identidade visual serena da Comunidade Saber Espírita."}

## Instruções Específicas do Formato
${getFormatInstructions(event.formato, hookText)}
${
  isMovieSession
    ? `\n## Quadro Especial: Sessão Saber Espírita (Indicação de Filme)\n- Inclua o selo editorial discreto **"SESSÃO SABER ESPÍRITA"** no topo da arte, o título do filme (e ano) com destaque elegante em Playfair Display e o Hook escolhido como frase principal, mantendo estética cinematográfica serena e alinhada ao Brand Kit (sem elementos de clipart de pipoca/claquete genérica).\n`
    : ""
}
${req.extraInstructions ? `## Instruções Extras do Usuário\n${req.extraInstructions}\n` : ""}
Reforço final: o texto principal do Slide 1 / Capa / Gancho DEVE ser exatamente o Hook escolhido ("${hookText}"). Retorne APENAS o JSON válido.`;
}

function extractJson(raw: string): unknown {
  const trimmed = raw.trim();
  const fence = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  return JSON.parse(fence ? fence[1].trim() : trimmed);
}

export async function generateProductionKit(
  event: CalendarEvent,
  req: GenerateProductionKitRequest,
  provider: CalendarGeneratorProvider = createDeepSeekProvider(),
  signal?: AbortSignal
): Promise<ProductionKit> {
  if (!canGenerateProductionKit(event.status)) {
    throw new Error(
      `O Kit de Produção só pode ser gerado quando a postagem está Aprovada ou Em Produção (status atual: "${event.status}").`
    );
  }

  const hookText = req.selectedHook === "A" ? event.hookA : event.hookB;

  const rawContent = await provider.generate({
    systemPrompt: buildProductionSystemPrompt(),
    userPrompt: buildProductionUserPrompt(event, req),
    signal,
  });

  const parsed = extractJson(rawContent) as Record<string, unknown>;

  const rawSlides = Array.isArray(parsed?.slides) ? parsed.slides : [];
  const slides = rawSlides
    .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === "object"))
    .map((s, idx) => ({
      numero:
        typeof s.numero === "number" && Number.isFinite(s.numero)
          ? Math.max(1, Math.round(s.numero))
          : idx + 1,
      titulo: String(s.titulo ?? `Slide ${idx + 1}`).trim() || `Slide ${idx + 1}`,
      texto: String(s.texto ?? "").trim(),
      visual:
        String(s.visual ?? "").trim() ||
        "Layout limpo, fonte legível e alto contraste.",
    }))
    .filter(s => s.texto.length > 0);

  const dicasDesign = Array.isArray(parsed?.dicasDesign)
    ? parsed.dicasDesign.map(String).map(s => s.trim()).filter(Boolean)
    : [];

  return productionKitSchema.parse({
    selectedHook: req.selectedHook,
    hookText,
    tool: "BestContent Social",
    promptBestContent: String(parsed?.promptBestContent ?? "").trim(),
    slides,
    promptImagem: String(parsed?.promptImagem ?? "").trim(),
    dicasDesign,
    generatedAt: new Date().toISOString(),
  });
}
