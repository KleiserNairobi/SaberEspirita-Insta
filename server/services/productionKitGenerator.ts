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
- Crie de 6 a 8 slides no array "slides", em ORDEM LÓGICA E DIDÁTICA RIGOROSA:
  - Slide 1 (Capa): OBRIGATORIAMENTE use o texto EXATO do Hook escolhido ("${hookText}") como texto principal da capa (você pode apenas destacar 1 palavra-chave em *itálico*, sem reescrever, resumir ou substituir por frases do brief inicial). Pode usar foto editorial suave com luz natural ou fundo off-white arejado.
  - Slides intermediários (2 até penúltimo — O CORAÇÃO DO POST):
    - Cada slide deve funcionar como uma **mini-aula clara e substanciosa** (estilo editorial de escritora/pesquisadora espírita).
    - \`titulo\`: subtítulo editorial marcante e específico de 2 a 6 palavras que nomeia o conceito do slide (ex.: "Médiuns Incompreendidos", "Nada é Sobrenatural", "A Origem da Magia") — este título APARECE visualmente no topo do slide em Playfair Display (com itálico elegante).
    - \`texto\`: **2 parágrafos curtos e ricos (~30 a 50 palavras no total, separados por quebra de linha \`\\n\\n\`)**:
      - Parágrafo 1: apresente um fato histórico, conceito doutrinário preciso, definição ou referência concreta das Obras Básicas / Revista Espírita / autores clássicos.
      - Parágrafo 2: explique o porquê, desmistifique o senso comum ou aprofunde a lei espiritual por trás do tema.
    - **PROIBIDO**: slides rasos com frases de efeito motivacionais ou genéricas de 5–12 palavras (ex.: "O ano muda. Nós mudamos?", "A transformação começa na intenção"). Todo slide precisa ENSINAR algo concreto ao leitor.
    - Alterne de forma coesa entre fundo off-white arejado (com textura suave de papel ou limpo) e fundo verde-musgo/oliva chapado, sempre com respiro generoso e fonte legível para público 45–65+.
  - Último slide (SEMPRE o último): síntese reflexiva madura (1–2 frases com peso conceitual) + CTA natural focado em salvar ou compartilhar (ou link da bio se BOFU), integrado em frase completa — NUNCA coloque palavras soltas como "SALVAR" fora de contexto.
- PROIBIDO: ícones vetoriais/clipart genéricos, excesso de ornamentos ou troca de paleta no meio do carrossel.`;
    case "Post Estático":
      return `Formato: POST ESTÁTICO para Feed Instagram (proporção 4:5 — 1080x1350px).
- Crie 1 item no array "slides" representando a arte única:
  - "titulo": rótulo curto da peça (ex: "Arte principal").
  - "texto": OBRIGATORIAMENTE use o texto EXATO do Hook escolhido ("${hookText}") como destaque central na arte (permitido destacar 1 palavra-chave em *itálico*, sem trocar a frase pelo brief inicial), seguido de um parágrafo curto explicativo ou citação fundamentada (com obra/autor) que entregue valor intelectual real, mantendo muito respiro em branco.
  - "visual": escolher 1 única composição limpa do Brand Kit (fundo off-white arejado, verde-musgo chapado ou foto editorial suave com luz natural).`;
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
  - Demais telas: desenvolva uma explicação rica e objetiva (trecho comentado de obra espírita, contexto histórico ou esclarecimento prático), seguindo o mesmo Brand Kit.`;
  }
}

function buildProductionSystemPrompt(): string {
  return `Você é o Diretor Criativo, Pesquisador Doutrinário e Copywriter da Comunidade Saber Espírita (@comunidade.saberespirita).
Sua missão é transformar um item aprovado do calendário editorial em um **Kit de Produção editorial de alta profundidade, pronto para o BestContent Social** (que já possui o Brand Kit da marca configurado).

## Padrão Editorial de Conteúdo (CRÍTICO — Fugir do Básico)
- Nosso diferencial é **conteúdo rico, explicativo e intelectualmente instigante** — no nível de um escritor/pesquisador espírita, nunca um perfil genérico de frases motivacionais.
- **Evite clichês e frases vazias**: nunca entregue slides com apenas uma frase curta de efeito sem explicação. Cada slide de desenvolvimento deve trazer **um conceito real, contexto histórico, desmistificação ou explicação clara das leis espirituais**.
- Quando o tema permitir, fundamente explicitamente nas Obras Básicas de Allan Kardec (*O Livro dos Espíritos*, *O Evangelho segundo o Espiritismo*, *O Livro dos Médiuns*, *A Gênese*, *O Céu e o Inferno*, *Revista Espírita*) ou em autores respeitados (Léon Denis, Emmanuel/Chico Xavier, Joanna de Ângelis/Divaldo Franco, Yvonne Pereira, Herculano Pires) com precisão e linguagem acessível.
- A densidade vem de **ideias claras em 2 parágrafos curtos por slide** (título editorial marcante + 2 parágrafos bem construídos, ~30–50 palavras), preservando elegância, ritmo e leitura confortável para o público 45–65+.

## Regra Inegociável sobre o Hook Escolhido
- O usuário escolheu explicitamente o **Hook escolhido** (título/gancho principal da peça). Ele tem **PRECEDÊNCIA ABSOLUTA** sobre o "Brief visual inicial" e sobre qualquer outra sugestão de título.
- O Slide 1 / Capa / Arte principal / Cena 1 / Tela 1 — **tanto no campo \`slides[0].texto\` quanto no texto de \`promptBestContent\`** — DEVE conter o texto EXATO do Hook escolhido (permitindo apenas adicionar \`*itálico*\` em 1 palavra-chave para destaque tipográfico).
- **NUNCA** substitua, resuma ou troque o Hook escolhido por frases de capa mencionadas no "Brief visual inicial". Se o brief inicial citar um título de Slide 1 diferente do Hook escolhido, **IGNORE o título do brief** e utilize exclusivamente o Hook escolhido.
- Os slides/cenas seguintes devem dar continuidade natural, aprofundada e coerente ao ângulo/pergunta do Hook escolhido.

## Regras do Brand Kit Oficial (NÃO sobrescrever nem contradizer)
- O BestContent Social JÁ tem o Brand Kit cadastrado:
  - **Paleta exclusiva**: verde-musgo/oliva, verde-sálvia, bege, areia e off-white. **PROIBIDO mencionar ou introduzir azul, azul marinho ou dourado.**
  - **Tipografia**: Playfair Display (títulos editoriais em destaque, com uso elegante de itálico) e Source Serif 4 (parágrafos explicativos com boa entrelinha e leitura confortável).
  - **Atmosfera**: sofisticada, editorial, minimalista, acolhedora e arejada (margens generosas e respiro entre título e parágrafos).
  - **Composições aceitas**: (1) fundo off-white arejado (ou textura sutil de papel editorial) com tipografia protagonista, (2) fundo chapado verde-musgo/oliva com texto off-white, ou (3) fotografia editorial suave com luz natural (livro, folhas naturais desfocadas, ambiente de estudo sereno).
  - **Elementos de videira**: apenas line art monocromático muito fino e quase imperceptível nas bordas — se competir com o texto, remover.
  - **Logo**: ativo fixo do Brand Kit (não inventar caixas ou posições diferentes entre slides).
- **Audiência real**: 73% mulheres, 81% com 45+ anos — priorizar fonte legível, alto contraste, parágrafos curtos bem espaçados e excelente hierarquia entre título e corpo.
- **PROIBIÇÕES VISUAIS**: nunca pedir ícones vetoriais/clipart genéricos, nunca colocar palavras/botões falsos isolados (como "SALVAR" solto), nunca misturar estilos desconexos entre slides.
- **Voz e Ética**: serena, culta, acolhedora, clara, fiel a Allan Kardec e autores conceituados do Movimento Espírita. Sem promessas de cura, sem certezas dogmáticas, sem promessa de gratuidade perpétua (o app evolui para freemium). CTA focado em salvar/compartilhar (ou link da bio em BOFU), nunca enquetes/quizzes ou "comente X".

## Regra para o campo "promptBestContent"
O texto de "promptBestContent" deve ser colável diretamente no BestContent Social:
1. Comece instruindo explicitamente: "Siga estritamente o Brand Kit da marca (paleta verde-musgo/sálvia/bege/off-white, tipografia Playfair Display + Source Serif 4, logo fixo e composição editorial arejada). Não use cores fora do Brand Kit (como azul ou dourado), não use ícones de clipart e mantenha unidade visual absoluta em todos os slides."
2. Liste claramente o formato, a proporção, o objetivo e o conteúdo exato de cada slide/cena na ordem correta:
   - No Slide 1 / Capa / Gancho, inclua literalmente o **Hook escolhido**.
   - Nos slides de desenvolvimento de Carrossel, explicite claramente o **Título editorial do slide** (em Playfair Display) e os **2 parágrafos de texto explicativo** (em Source Serif 4, separados por espaço), além do tipo de fundo (off-white arejado, verde-musgo chapado ou foto editorial suave).
3. Seja objetivo e limpo — sem microgerenciar detalhes que conflitem com o Brand Kit.

## Saída Obrigatória
Retorne EXCLUSIVAMENTE um objeto JSON válido com esta estrutura exata:
{
  "promptBestContent": "Prompt completo e limpo em português, pronto para colar no BestContent Social respeitando estritamente o Brand Kit.",
  "slides": [
    {
      "numero": 1,
      "titulo": "Título editorial marcante do slide (ex.: 'Capa' no slide 1; subtítulo temático de 2–6 palavras nos slides seguintes)",
      "texto": "Texto exato que aparece visualmente neste slide/cena/tela (no item 1, DEVE ser o Hook escolhido; nos slides intermediários de carrossel, 2 parágrafos curtos e explicativos separados por \\n\\n)",
      "visual": "Tipo de composição do Brand Kit (off-white arejado, verde-musgo chapado ou foto editorial suave) + hierarquia visual breve"
    }
  ],
  "promptImagem": "Prompt detalhado em português para gerar uma foto/arte editorial serena alinhada ao Brand Kit (tons de verde-musgo, sálvia, bege e off-white, luz natural suave, SEM texto embutido, SEM azul/dourado).",
  "dicasDesign": [
    "Dica prática 1 de legibilidade/contraste/coerência com o Brand Kit",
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
