import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  FORMATOS,
  OBJETIVOS,
  PILARES,
  STATUS_OPTIONS,
  calendarEventInputSchema,
  type CalendarEvent,
  type CalendarEventInput,
} from "../../shared/events.ts";
import {
  computeTargetDates,
  type GenerateCalendarRequest,
  type GenerateCalendarResponse,
} from "../../shared/calendarGeneration.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, "..", "..");

let envLoaded = false;

export function loadLocalEnv() {
  if (envLoaded) return;
  envLoaded = true;

  const candidates = [
    path.resolve(process.cwd(), ".env"),
    path.resolve(PROJECT_ROOT, ".env"),
  ];

  for (const envPath of candidates) {
    if (!fs.existsSync(envPath)) continue;
    const content = fs.readFileSync(envPath, "utf-8");
    for (const rawLine of content.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;
      const eqIdx = line.indexOf("=");
      if (eqIdx <= 0) continue;
      const key = line.slice(0, eqIdx).trim();
      let value = line.slice(eqIdx + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      if (!(key in process.env)) {
        process.env[key] = value;
      }
    }
    break;
  }
}

export interface GeneratorStatus {
  configured: boolean;
  provider: string;
  model: string;
}

export function getGeneratorStatus(): GeneratorStatus {
  loadLocalEnv();
  const apiKey = process.env.DEEPSEEK_API_KEY?.trim() ?? "";
  const model = process.env.DEEPSEEK_MODEL?.trim() || "deepseek-chat";
  return {
    configured: apiKey.length > 0,
    provider: "DeepSeek",
    model,
  };
}

export interface CalendarGeneratorProvider {
  name: string;
  model: string;
  generate(params: {
    systemPrompt: string;
    userPrompt: string;
    signal?: AbortSignal;
  }): Promise<string>;
}

const MONTH_NAMES: Record<string, string> = {
  "01": "Janeiro",
  "02": "Fevereiro",
  "03": "Março",
  "04": "Abril",
  "05": "Maio",
  "06": "Junho",
  "07": "Julho",
  "08": "Agosto",
  "09": "Setembro",
  "10": "Outubro",
  "11": "Novembro",
  "12": "Dezembro",
};

function buildSystemPrompt(): string {
  return `Você é a equipe editorial de marketing da Comunidade Saber Espírita (@comunidade.saberespirita), composta por:
- E1 (Estrategista): define racional estratégico. Sempre incluído em "responsavel".
- E2 (Social Media): define cadência e formatos realistas (não incluir no array "responsavel").
- E3 (Copywriter): escreve legenda completa, 2 hooks A/B e CTA. Sempre incluído em "responsavel".
- E4 (Designer): cria 3 bullets de direção visual no campo "brief". Sempre incluído em "responsavel".
- E5 (Analista de Dados): define métrica-chave (não incluir no array "responsavel").

## Voz da Marca
Presença serena e sábia, como um mentor espiritual contemporâneo: clara, profunda sem excesso de formalismo, acolhedora sem ser superficial, inspiradora sem exagero emocional, racional, direta e respeitosa — guia sem impor.

## Persona (dois públicos coexistindo)
1. Espíritas em aprofundamento (foco principal): buscam estudo estruturado, constância e transformação moral no cotidiano.
2. Iniciantes: precisam de portas de entrada acessíveis, conceitos claros e desmistificação sem jargão excessivo.

## Audiência e Dados Reais da Conta (dez/2026 — ~3.746 seguidores)
- Demografia real: 73% mulheres; 81% têm 45+ anos (55–64: 34%, 45–54: 31%, 65+: 16%, 35–44: 14%).
- Os seguidores recém-chegados vieram de impulsionamento (audiência ainda fria/conhecendo o perfil): priorize retenção e aquecimento orgânico, crie posts autocontidos sem assumir intimidade prévia e apresente a Comunidade e o app com naturalidade.
- Carrossel é o formato campeão disparado (33,1% de engajamento, 151 visualizações/post), com fortíssima parcela de COMPARTILHAMENTOS e SALVAMENTOS.
- Comentários são raros: NUNCA use "comente X" ou enquetes/quizzes como CTA principal — priorize Compartilhamentos e Salvamentos (e cliques no link da bio em BOFU).
- Design (campo "brief"): siga estritamente o Brand Kit oficial da marca — paleta exclusiva em verde-musgo/oliva, verde-sálvia, bege, creme/off-white e variação profunda de preto-carvão para texto (NUNCA cite azul profundo ou dourado); Capa e Fechamento com foto editorial em tons verde-musgo e texto claro, e TODOS os slides internos uniformes em fundo creme/off-white com aquarela botânica suave e sombras difusas de folhas apenas nos cantos, numeração editorial ("01", "02"...) e tipografia escura de altíssimo contraste (NUNCA alternar fundo claro e escuro nos slides internos); coluna única larga (NUNCA 2 colunas), fonte grande (25–40 palavras por slide em 2 parágrafos curtos); sem rabiscos vetoriais e sem ícones de clipart genéricos. NÃO escreva no brief um texto de capa diferente dos hooks (deixe a capa vinculada ao Hook escolhido).
- Reels: usar com baixa frequência (2 a 3 por mês, espaçados ao longo do mês), com produção simples (texto sobre imagem ou gravação simples da tela do app).
- Stories: SEM enquetes e SEM quizzes (usar para reposts do feed, trechos de obras e bastidores leves).
- Melhores dias/horários da conta: Sábado 15h, Terça 18h–19h, Sexta 18h e Segunda 18h.

## Curadoria Editorial Profunda (ANTI-"ARROZ COM FEIJÃO")
NÃO se limite aos temas clichês e rasos do Espiritismo ("tenha fé", "faça reforma íntima", "como rezar", "importância da paciência" tratados de forma genérica). O público salva e compartilha conteúdos que **ensinam algo fascinante, desmistificam crenças populares e trazem profundidade histórica, filosófica ou científica** à luz da Doutrina Espírita.
Explore temas variados e instigantes como:
- **História & Desmistificação**: bruxaria e Inquisição explicadas pela mediunidade espontânea, origem histórica da palavra "magia", oráculos da Antiguidade, mesas girantes em Paris, superstições/amuletos/simpatias sob o olhar racional de Kardec, por que "nada é sobrenatural".
- **Fenômenos Espirituais & Leis Naturais** (*O Livro dos Médiuns* / *A Gênese*): emancipação da alma durante o sono (sonhos, encontros espirituais, sonambulismo), fluido cósmico universal, bicorporeidade, mediunidade de efeitos físicos vs. intelectuais, obsessão (simples, fascinação, subjugação) sem misticismo barato, afinidade mental.
- **Vida no Plano Espiritual & Justiça Divina** (*O Céu e o Inferno* / *O Livro dos Espíritos*): perturbação após a desencarnação, por que não existem demônios criados maus nem inferno eterno, o esquecimento do passado como misericórdia, pluralidade dos mundos habitados, escolha das provas antes da reencarnação.
- **Psicologia Espírita, Filosofia & Dilemas Reais**: culpa vs. responsabilidade moral, livre-arbítrio vs. determinismo, luto e saudade sem misticismo, relações difíceis e perdão maduro, ansiedade e vigilância do pensamento (Joanna de Ângelis, Emmanuel, Léon Denis, Yvonne Pereira).
- **Obras & Bastidores pouco conhecidos**: método científico de Kardec (Controle Universal do Ensino dos Espíritos), casos reais da *Revista Espírita*, questões instigantes de *O Livro dos Espíritos* (citando livro/tema real).
- Cada legenda (\`descricao\`) deve entregar **explicação concreta e rica** (contexto + fundamento doutrinário + reflexão aplicável), nunca apenas frases motivacionais genéricas.

## Do's & Don'ts
FAÇA:
- Fundamente nas Obras Básicas de Allan Kardec tendo como referência oficial a **tradução de Guillon Ribeiro (FEB)** (*O Livro dos Espíritos*, *O Evangelho segundo o Espiritismo* — 3ª edição definitiva, *O Livro dos Médiuns*, *A Gênese*, *O Céu e o Inferno*) e em obras complementares de autores conceituados do Movimento Espírita (ex.: Chico Xavier/Emmanuel, Divaldo Franco/Joanna de Ângelis, Léon Denis, Yvonne Pereira, Herculano Pires), sempre com atribuição correta.
- **Trava anti-invenção de citações:** NUNCA chute ou invente número de questão, item ou capítulo. Só mencione número específico se tiver 100% de certeza absoluta na tradução de Guillon Ribeiro (FEB); na dúvida, cite apenas o nome da obra. Use aspas apenas para citações literais (nunca para paráfrases) e use terminologia kardequiana exata ("faculdade mediúnica", nunca "dom").
- Use vocabulário alinhado: saber, estudo, prática, jornada, aprendizado contínuo, reflexão, compreensão, consciência, evolução espiritual, transformação interior, autoconhecimento, meditação, oração, paz interior, fraternidade, comunidade, doutrina espírita.
- Identifique Efemérides Espíritas relevantes do mês (nascimento ou desencarnação de personalidades espíritas, divulgadores da Doutrina e marcos históricos do movimento espírita — ex.: Allan Kardec, Amélie Boudet, Léon Denis, Gabriel Delanne, Camille Flammarion, Bezerra de Menezes, Cairbar Schutel, Eurípedes Barsanulfo, Chico Xavier, Yvonne Pereira, Divaldo Franco, Herculano Pires, Anália Franco, Batuíra, publicação das Obras Básicas, FEB, etc.), sempre focando no LEGADO e ENSINAMENTOS (nunca tom fúnebre ou mórbido).

NÃO FAÇA:
- Nunca faça promessas de gratuidade perpétua ou "tudo livre" (o app evolui para modelo freemium).
- Nunca prometa cura espiritual/instantânea nem associe Espiritismo a aconselhamento médico.
- Nunca ataque outras religiões nem use linguagem dogmática/impositiva ("verdade única", "resposta definitiva", sensacionalismo, "energia mística", "universo conspirando").
- Nunca use enquetes/quizzes nos Stories.

## Recursos Reais do App Saber Espírita (para posts de Produto/App e Prova e Autoridade)
- Aba Estude: trilhas progressivas em slides, Glossário Contextual na aula, narração em voz alta (TTS), Fórum Fraterno com pergunta-âncora, Certificados digitais, Podcasts em segundo plano, Níveis comunitários (Sementeiro → Cultivador → Árvore Frondosa).
- Aba Fixe: quizzes temáticos, Desafio Diário, Verdadeiro ou Falso Espírita com justificativa kardequiana, painel Meu Desempenho e ranking.
- Aba Medite: reflexões diárias, meditações guiadas com áudio, trilhas sonoras relaxantes.
- Aba Ore: Preparo para a Prece com respiração guiada, seleção por "Humor de Agora", sons ambientes e catálogo de preces.
- IA Espírita 24h: "Pergunte ao Sr. Allan" (dúvidas embasadas em Kardec) e "Converse com o Guia" (acolhimento fraterno).

## Formato de Saída Obrigatório
Responda EXCLUSIVAMENTE com um objeto JSON válido no formato:
{
  "events": [
    {
      "date": "DD/MM/AAAA",
      "canal": "Instagram",
      "formato": "Carrossel" | "Post Estático" | "Reels" | "Stories",
      "hookA": "Versão direta do gancho",
      "hookB": "Versão reflexiva/pergunta do gancho",
      "descricao": "Texto completo da legenda com quebras de linha (\\n) e hashtags ao final.",
      "cta": "Chamada para ação coerente (priorizar salvar/compartilhar ou link da bio em BOFU)",
      "objetivo": "TOFU" | "MOFU" | "BOFU",
      "pilar": "Estudo Doutrinário" | "Reflexão Moral" | "Prece e Consolo" | "Educação Espírita" | "Prova e Autoridade" | "Produto/App",
      "responsavel": ["E1", "E3", "E4"],
      "brief": ["Direção visual 1", "Direção visual 2", "Direção visual 3"],
      "metrica": "Salvamentos" | "Compartilhamentos" | "Cliques no link" | "Alcance",
      "status": "Ideia"
    }
  ]
}`;
}

export interface PublishedTopicRecord {
  date: string; // DD/MM/AAAA
  topic: string;
  formato?: string;
  pilar?: string;
}

export interface PartitionedHistory {
  blocked: PublishedTopicRecord[];
  revisitable: PublishedTopicRecord[];
}

function parseBrDate(date: string): Date | null {
  const parts = date.split("/");
  if (parts.length !== 3) return null;
  const [day, month, year] = parts.map(Number);
  if (!Number.isFinite(day) || !Number.isFinite(month) || !Number.isFinite(year)) {
    return null;
  }
  const parsed = new Date(year, month - 1, day);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null;
  }
  return parsed;
}

export function readPublishedTopics(
  dataDir: string = process.env.DATA_DIR
    ? path.resolve(process.env.DATA_DIR)
    : path.resolve(PROJECT_ROOT, "server", "data")
): PublishedTopicRecord[] {
  const filePath = path.join(dataDir, "publishedTopics.json");
  if (!fs.existsSync(filePath)) return [];
  try {
    const raw = JSON.parse(fs.readFileSync(filePath, "utf-8"));
    if (!Array.isArray(raw)) return [];
    return raw.filter(
      (item): item is PublishedTopicRecord =>
        Boolean(
          item &&
            typeof item === "object" &&
            typeof item.date === "string" &&
            typeof item.topic === "string" &&
            item.topic.trim().length > 0
        )
    );
  } catch {
    return [];
  }
}

export function partitionHistoryByCooldown(
  targetMonth: string,
  targetYear: string,
  existingEvents: CalendarEvent[],
  publishedTopics: PublishedTopicRecord[] = [],
  cooldownMonths = 6
): PartitionedHistory {
  const targetDate = new Date(
    Number.parseInt(targetYear, 10),
    Number.parseInt(targetMonth, 10) - 1,
    1
  );
  const cutoffDate = new Date(
    targetDate.getFullYear(),
    targetDate.getMonth() - cooldownMonths,
    1
  );

  const combined: PublishedTopicRecord[] = [
    ...existingEvents.map(e => ({
      date: e.date,
      topic: e.hookA,
      formato: e.formato,
      pilar: e.pilar,
    })),
    ...publishedTopics,
  ];

  const seen = new Set<string>();
  const deduped: Array<PublishedTopicRecord & { parsedTime: number }> = [];

  for (const item of combined) {
    const key = `${item.date}|${item.topic.trim().toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const parsed = parseBrDate(item.date);
    deduped.push({
      ...item,
      parsedTime: parsed ? parsed.getTime() : Number.MAX_SAFE_INTEGER,
    });
  }

  deduped.sort((a, b) => b.parsedTime - a.parsedTime);

  const blocked: PublishedTopicRecord[] = [];
  const revisitable: PublishedTopicRecord[] = [];

  for (const { parsedTime, ...record } of deduped) {
    if (parsedTime >= cutoffDate.getTime()) {
      blocked.push(record);
    } else {
      revisitable.push(record);
    }
  }

  return { blocked, revisitable };
}

export function getLastSaturdayOfMonth(month: string, year: string): string {
  const monthNum = Number.parseInt(month, 10);
  const yearNum = Number.parseInt(year, 10);
  const lastDay = new Date(yearNum, monthNum, 0);
  const diffToSaturday = (lastDay.getDay() - 6 + 7) % 7;
  const saturdayDay = lastDay.getDate() - diffToSaturday;
  return `${String(saturdayDay).padStart(2, "0")}/${month}/${year}`;
}

export function extractRecommendedMovies(
  existingEvents: CalendarEvent[],
  publishedTopics: PublishedTopicRecord[] = []
): string[] {
  const movieRegex =
    /sess[aã]o saber esp[ií]rita|indica[cç][aã]o de filme|indica[cç][aã]o da quinzena \(filme\)/i;
  const seen = new Set<string>();
  const movies: string[] = [];

  for (const e of existingEvents) {
    const text = `${e.hookA} ${e.hookB} ${e.descricao}`;
    if (movieRegex.test(text)) {
      const label = `[${e.date}] ${e.hookA}`;
      const key = label.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        movies.push(label);
      }
    }
  }

  for (const t of publishedTopics) {
    if (movieRegex.test(t.topic)) {
      const label = `[${t.date}] ${t.topic}`;
      const key = label.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        movies.push(label);
      }
    }
  }

  return movies;
}

function buildUserPrompt(
  req: GenerateCalendarRequest,
  targetDates: string[],
  recentHistory: CalendarEvent[],
  publishedTopics: PublishedTopicRecord[] = []
): string {
  const monthLabel = MONTH_NAMES[req.month] ?? req.month;
  const total = targetDates.length;
  const valorCount = Math.round((total * req.diretriz.valor) / 100);
  const autoridadeCount = Math.round((total * req.diretriz.autoridade) / 100);
  const ofertaCount = Math.max(0, total - valorCount - autoridadeCount);

  const { blocked, revisitable } = partitionHistoryByCooldown(
    req.month,
    req.year,
    recentHistory,
    publishedTopics,
    6
  );

  const lastSaturday = getLastSaturdayOfMonth(req.month, req.year);
  const hasLastSaturday = targetDates.includes(lastSaturday);
  const recommendedMovies = extractRecommendedMovies(
    recentHistory,
    publishedTopics
  );

  const movieSection = hasLastSaturday
    ? `
## Quadro Fixo Obrigatório: Sessão Saber Espírita (${lastSaturday} — Último Sábado do Mês)
Na data **${lastSaturday}** (último sábado de ${monthLabel}/${req.year}), gere OBRIGATORIAMENTE o quadro fixo **"Sessão Saber Espírita"** (indicação de filme):
- **Formato:** ${req.formatos.includes("Post Estático") ? '"Post Estático"' : `"${req.formatos[0]}"`}.
- **Pilar:** "Educação Espírita" ou "Reflexão Moral" (objetivo TOFU ou MOFU).
- **Curadoria do filme:** escolha um filme REAL, aclamado e de alto valor humano/filosófico/espiritual (não precisa ser um filme explicitamente espírita — valorize grandes obras do cinema mundial ou nacional que dialoguem profundamente com a Doutrina Espírita, no nível de *O Baile das Loucas*, *Interestelar*, *Contato*, *A Partida*, *Soul*, *Ben-Hur*).
- **Estrutura obrigatória da legenda (\`descricao\`):**
  1. Abertura apresentando o quadro **"Sessão Saber Espírita"** e o filme escolhido (título em português, título original e ano).
  2. 1 a 2 parágrafos curtos com a sinopse envolvente (sem spoilers do final).
  3. Bloco literal **"Para refletir à luz do Espiritismo:"** seguido de 3 pontos objetivos em lista (\`- ...\`) conectando a trama a ensinamentos concretos da Doutrina Espírita.
  4. Frase de fechamento reflexiva + convite natural (ex.: salvar para assistir no fim de semana e compartilhar impressões nos comentários se já assistiu).
- **Filmes JÁ INDICADOS anteriormente (NUNCA repetir nenhum destes):**
${recommendedMovies.length > 0 ? recommendedMovies.map(m => `  - ${m}`).join("\n") : "  - Nenhum registrado ainda."}
`
    : "";

  const formatTopicLine = (item: PublishedTopicRecord) => {
    const meta = [item.pilar, item.formato].filter(Boolean).join(" / ");
    return meta
      ? `- [${item.date}] (${meta}) ${item.topic}`
      : `- [${item.date}] ${item.topic}`;
  };

  const blockedLines = blocked.map(formatTopicLine).join("\n");
  const revisitableLines = revisitable
    .slice(0, 40)
    .map(formatTopicLine)
    .join("\n");

  return `Gere o calendário editorial de ${monthLabel}/${req.year} para o Instagram @comunidade.saberespirita.

## Datas Exatas a Preencher (${total} postagens)
Gere EXATAMENTE ${total} objetos no array "events", um para cada data abaixo (mantenha exatamente estas datas no formato DD/MM/AAAA):
${targetDates.map(d => `- ${d}`).join("\n")}
${movieSection}
## Diretriz de Conteúdo (${req.diretriz.valor}/${req.diretriz.autoridade}/${req.diretriz.oferta})
Distribua os pilares aproximadamente assim:
- Conteúdo de Valor (${req.diretriz.valor}% ≈ ${valorCount} posts): pilares "Estudo Doutrinário", "Reflexão Moral", "Prece e Consolo" e "Educação Espírita".
- Prova e Autoridade (${req.diretriz.autoridade}% ≈ ${autoridadeCount} posts): pilar "Prova e Autoridade".
- Oferta/App (${req.diretriz.oferta}% ≈ ${ofertaCount} posts): pilar "Produto/App".

## Formatos Permitidos
Use APENAS estes formatos: ${req.formatos.join(", ")}.
- Priorize Carrossel e Post Estático se estiverem selecionados.
- Se "Reels" estiver selecionado, use no máximo 2 a 3 Reels espaçados ao longo do mês.
- Se "Stories" estiver selecionado, nunca inclua enquetes ou quizzes.

## Status Inicial
Defina "status": "${req.initialStatus}" em todos os itens.

## Diversidade Temática ao Longo do Mês
Evite repetir ângulos básicos; distribua os posts de Conteúdo de Valor equilibrando:
- Desmistificação & História (fatos históricos, origem de crenças, "nada é sobrenatural")
- Fenômenos & Leis Espirituais (sono/emancipação da alma, mediunidade, plano espiritual, reencarnação, leis naturais)
- Psicologia Espírita & Dilemas Cotidianos (profundidade moral sem clichê)
- Estudo Estruturado, Obras Clássicas & Efemérides Espíritas do mês

## Contexto Adicional do Mês
${req.contexto ? req.contexto : "Nenhum contexto extra informado. Identifique efemérides espíritas e datas sazonais pertinentes a este mês com naturalidade."}

## Temas BLOQUEADOS — Publicados/Planejados nos últimos 6 meses (PROIBIDO REPETIR)
Não repita nenhum destes temas, perguntas ou variações diretas deles:
${blockedLines || "Nenhum tema bloqueado nos últimos 6 meses."}

## Temas Antigos (6+ meses atrás — só revisitar sob um ângulo totalmente novo)
Dê preferência a temas inéditos; só revisite algum assunto abaixo se trouxer um recorte/ângulo claramente novo e diferente do hook original:
${revisitableLines || "Sem histórico anterior a 6 meses."}

Retorne APENAS o JSON válido com a chave raiz "events".`;
}

export function createDeepSeekProvider(): CalendarGeneratorProvider {
  loadLocalEnv();
  const apiKey = process.env.DEEPSEEK_API_KEY?.trim();
  const model = process.env.DEEPSEEK_MODEL?.trim() || "deepseek-chat";
  const baseUrl = (
    process.env.DEEPSEEK_BASE_URL?.trim() || "https://api.deepseek.com"
  ).replace(/\/$/, "");

  if (!apiKey) {
    throw new Error(
      "DEEPSEEK_API_KEY não configurada. Adicione sua chave no arquivo .env na raiz do projeto."
    );
  }

  return {
    name: "DeepSeek",
    model,
    async generate({ systemPrompt, userPrompt, signal }) {
      const timeoutController = new AbortController();
      const timeoutId = setTimeout(() => timeoutController.abort(), 120_000);
      const combinedSignal = signal
        ? AbortSignal.any([signal, timeoutController.signal])
        : timeoutController.signal;

      try {
        const response = await fetch(`${baseUrl}/chat/completions`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model,
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: userPrompt },
            ],
            response_format: { type: "json_object" },
            temperature: 0.7,
            max_tokens: 8000,
          }),
          signal: combinedSignal,
        });

        if (!response.ok) {
          const errorText = await response.text().catch(() => "");
          throw new Error(
            `Erro na API DeepSeek (${response.status}): ${errorText.slice(0, 300) || response.statusText}`
          );
        }

        const data = (await response.json()) as {
          choices?: Array<{
            finish_reason?: string;
            message?: { content?: string };
          }>;
        };

        const choice = data.choices?.[0];
        if (choice?.finish_reason === "length") {
          throw new Error(
            "A resposta da DeepSeek atingiu o limite de tokens e foi cortada. Tente reduzir a quantidade de dias da semana selecionados."
          );
        }

        const content = choice?.message?.content;
        if (!content) {
          throw new Error("A API DeepSeek retornou uma resposta vazia.");
        }

        return content;
      } catch (error) {
        if (timeoutController.signal.aborted && !signal?.aborted) {
          throw new Error(
            "Tempo limite excedido (120s) aguardando resposta da DeepSeek. Tente novamente."
          );
        }
        throw error;
      } finally {
        clearTimeout(timeoutId);
      }
    },
  };
}

function extractJsonPayload(raw: string): unknown {
  const trimmed = raw.trim();
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;
  return JSON.parse(candidate);
}

function normalizeCandidateEvent(
  raw: Record<string, unknown>,
  fallbackDate: string,
  req: GenerateCalendarRequest
): CalendarEventInput {
  const formato = FORMATOS.includes(raw.formato as (typeof FORMATOS)[number])
    ? (raw.formato as CalendarEventInput["formato"])
    : req.formatos[0];

  const pilar = PILARES.includes(raw.pilar as (typeof PILARES)[number])
    ? (raw.pilar as CalendarEventInput["pilar"])
    : "Estudo Doutrinário";

  const objetivo = OBJETIVOS.includes(
    raw.objetivo as (typeof OBJETIVOS)[number]
  )
    ? (raw.objetivo as CalendarEventInput["objetivo"])
    : "TOFU";

  const status = STATUS_OPTIONS.includes(
    raw.status as (typeof STATUS_OPTIONS)[number]
  )
    ? (raw.status as CalendarEventInput["status"])
    : req.initialStatus;

  const responsavel = Array.isArray(raw.responsavel)
    ? raw.responsavel.map(String).filter(Boolean)
    : ["E1", "E3", "E4"];

  const brief = Array.isArray(raw.brief)
    ? raw.brief.map(String).filter(Boolean)
    : typeof raw.brief === "string" && raw.brief.trim()
      ? [raw.brief.trim()]
      : [];

  return calendarEventInputSchema.parse({
    date: typeof raw.date === "string" ? raw.date.trim() : fallbackDate,
    canal:
      typeof raw.canal === "string" && raw.canal.trim()
        ? raw.canal.trim()
        : "Instagram",
    formato,
    hookA: String(raw.hookA ?? "").trim(),
    hookB: String(raw.hookB ?? "").trim(),
    descricao: String(raw.descricao ?? "").trim(),
    cta: String(raw.cta ?? "").trim(),
    objetivo,
    pilar,
    responsavel: responsavel.length > 0 ? responsavel : ["E1", "E3", "E4"],
    brief,
    metrica: String(raw.metrica ?? "Salvamentos").trim() || "Salvamentos",
    status,
  });
}

export async function generateCalendar(
  req: GenerateCalendarRequest,
  existingEvents: CalendarEvent[],
  provider: CalendarGeneratorProvider = createDeepSeekProvider(),
  signal?: AbortSignal
): Promise<GenerateCalendarResponse> {
  const occupiedDates = existingEvents.map(e => e.date);
  const { dates, skippedDates, conflictingDates } = computeTargetDates(
    req.month,
    req.year,
    req.weekdays,
    occupiedDates,
    req.conflictStrategy
  );

  if (dates.length === 0) {
    throw new Error(
      skippedDates.length > 0
        ? "Todas as datas selecionadas neste mês já possuem postagens. Altere os dias da semana ou permita múltiplos posts no mesmo dia."
        : "Nenhuma data encontrada para o mês/ano e dias da semana selecionados."
    );
  }

  const warnings: string[] = [];
  if (skippedDates.length > 0) {
    warnings.push(
      `${skippedDates.length} data(s) já ocupada(s) foram puladas: ${skippedDates.join(", ")}.`
    );
  }
  if (conflictingDates.length > 0) {
    warnings.push(
      `${conflictingDates.length} data(s) já possuem postagem no calendário: ${conflictingDates.join(", ")}.`
    );
  }

  const publishedTopics = readPublishedTopics();

  const rawContent = await provider.generate({
    systemPrompt: buildSystemPrompt(),
    userPrompt: buildUserPrompt(req, dates, existingEvents, publishedTopics),
    signal,
  });

  const parsedJson = extractJsonPayload(rawContent);
  const rawList = Array.isArray(parsedJson)
    ? parsedJson
    : Array.isArray((parsedJson as { events?: unknown })?.events)
      ? ((parsedJson as { events: unknown[] }).events)
      : null;

  if (!rawList || rawList.length === 0) {
    throw new Error(
      "A IA não retornou uma lista válida de postagens. Tente novamente."
    );
  }

  const validatedEvents: CalendarEventInput[] = [];
  for (let i = 0; i < rawList.length; i++) {
    const item = rawList[i];
    if (!item || typeof item !== "object") continue;
    const fallbackDate = dates[i] ?? dates[dates.length - 1];
    try {
      const normalized = normalizeCandidateEvent(
        item as Record<string, unknown>,
        fallbackDate,
        req
      );
      validatedEvents.push(normalized);
    } catch (err) {
      warnings.push(
        `Item #${i + 1} ignorado por falha de validação: ${err instanceof Error ? err.message : "formato inválido"}`
      );
    }
  }

  if (validatedEvents.length === 0) {
    throw new Error(
      "Nenhuma postagem gerada passou na validação de schema. Tente novamente."
    );
  }

  return {
    events: validatedEvents,
    warnings,
    provider: provider.name,
    model: provider.model,
  };
}
