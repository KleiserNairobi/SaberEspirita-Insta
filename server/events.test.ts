import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  brDateToIso,
  calendarEventInputSchema,
  calendarEventSchema,
  classifyDiretriz,
  compareEventDates,
  isoDateToBr,
} from "../shared/events";
import {
  bulkDeleteEventsSchema,
  computeTargetDates,
  generateCalendarRequestSchema,
  suggestNextEmptyMonth,
} from "../shared/calendarGeneration";
import {
  extractRecommendedMovies,
  generateCalendar,
  getLastSaturdayOfMonth,
  partitionHistoryByCooldown,
  readPublishedTopics,
  type CalendarGeneratorProvider,
} from "./services/calendarGenerator";
import {
  canGenerateProductionKit,
  generateProductionKit,
} from "./services/productionKitGenerator";

describe("shared/events e integridade do events.json", () => {
  it("valida todos os registros de server/data/events.json contra o schema Zod", () => {
    const filePath = path.resolve(
      import.meta.dirname,
      "data",
      "events.json"
    );
    const events = JSON.parse(fs.readFileSync(filePath, "utf-8"));
    expect(Array.isArray(events)).toBe(true);
    expect(events.length).toBeGreaterThan(0);

    for (const event of events) {
      const result = calendarEventSchema.safeParse(event);
      expect(
        result.success,
        `Evento id=${event?.id} inválido: ${JSON.stringify(result.success ? null : result.error.flatten())}`
      ).toBe(true);
    }
  });

  it("rejeita payloads inválidos no calendarEventInputSchema", () => {
    const badDate = calendarEventInputSchema.safeParse({
      date: "2026-03-01",
      canal: "Instagram",
      formato: "Carrossel",
      hookA: "Hook A",
      hookB: "Hook B",
      descricao: "Desc",
      cta: "CTA",
      objetivo: "TOFU",
      pilar: "Estudo Doutrinário",
      responsavel: ["E1"],
      brief: [],
      metrica: "Salvamentos",
      status: "Ideia",
    });
    expect(badDate.success).toBe(false);
  });

  it("converte e ordena datas DD/MM/AAAA corretamente", () => {
    expect(brDateToIso("03/03/2026")).toBe("2026-03-03");
    expect(isoDateToBr("2026-03-03")).toBe("03/03/2026");
    expect(compareEventDates("03/03/2026", "10/04/2026")).toBeLessThan(0);
    expect(compareEventDates("31/05/2026", "03/03/2026")).toBeGreaterThan(0);
  });

  it("classifica pilares corretamente na diretriz 70/20/10", () => {
    expect(classifyDiretriz("Estudo Doutrinário")).toBe("valor");
    expect(classifyDiretriz("Prova e Autoridade")).toBe("autoridade");
    expect(classifyDiretriz("Produto/App")).toBe("oferta");
  });
});

describe("shared/calendarGeneration e serviço generateCalendar", () => {
  it("calcula datas corretamente respeitando conflitos", () => {
    // Junho/2026: terças (2, 9, 16, 23, 30)
    const skipped = computeTargetDates(
      "06",
      "2026",
      [2],
      ["02/06/2026"],
      "skip_occupied"
    );
    expect(skipped.dates).toEqual([
      "09/06/2026",
      "16/06/2026",
      "23/06/2026",
      "30/06/2026",
    ]);
    expect(skipped.skippedDates).toEqual(["02/06/2026"]);

    const allowed = computeTargetDates(
      "06",
      "2026",
      [2],
      ["02/06/2026"],
      "allow_multiple"
    );
    expect(allowed.dates).toHaveLength(5);
    expect(allowed.conflictingDates).toEqual(["02/06/2026"]);
  });

  it("sugere próximo mês vazio corretamente", () => {
    const suggested = suggestNextEmptyMonth(
      [{ date: "05/03/2026" }, { date: "10/04/2026" }],
      new Date(2026, 2, 15) // Março/2026
    );
    expect(suggested).toEqual({ month: "05", year: "2026" });
  });

  it("valida payload de exclusão em lote", () => {
    expect(bulkDeleteEventsSchema.safeParse({ ids: [] }).success).toBe(false);
    expect(bulkDeleteEventsSchema.safeParse({ ids: ["38", "39"] }).success).toBe(
      true
    );
  });

  it("calcula último sábado do mês e extrai filmes já indicados na Sessão Saber Espírita", () => {
    expect(getLastSaturdayOfMonth("01", "2027")).toBe("30/01/2027");
    expect(getLastSaturdayOfMonth("02", "2027")).toBe("27/02/2027");

    const topics = readPublishedTopics();
    const movies = extractRecommendedMovies([], topics);
    expect(movies.length).toBeGreaterThanOrEqual(10);
    expect(movies.some(m => m.includes("O Baile das Loucas"))).toBe(true);
    expect(movies.some(m => m.includes("Interestelar"))).toBe(true);
  });

  it("carrega publishedTopics.json do Instagram e aplica corte de 6 meses para Jan/2027", () => {
    const topics = readPublishedTopics();
    expect(topics.length).toBeGreaterThanOrEqual(190);
    const { blocked, revisitable } = partitionHistoryByCooldown(
      "01",
      "2027",
      [],
      topics,
      6
    );
    expect(blocked.length).toBeGreaterThan(70);
    expect(revisitable.length).toBeGreaterThan(90);
  });

  it("separa histórico em bloqueados (< 6 meses) e revisitáveis (>= 6 meses)", () => {
    const result = partitionHistoryByCooldown(
      "01",
      "2027",
      [],
      [
        { date: "15/11/2026", topic: "Tema recente (2 meses atrás)" },
        { date: "05/07/2026", topic: "Tema no limite (< 6 meses)" },
        { date: "20/06/2026", topic: "Tema antigo (> 6 meses)" },
        { date: "10/03/2026", topic: "Tema bem antigo (10 meses atrás)" },
      ],
      6
    );

    expect(result.blocked.map(t => t.topic)).toEqual([
      "Tema recente (2 meses atrás)",
      "Tema no limite (< 6 meses)",
    ]);
    expect(result.revisitable.map(t => t.topic)).toEqual([
      "Tema antigo (> 6 meses)",
      "Tema bem antigo (10 meses atrás)",
    ]);
  });

  it("rejeita diretriz cuja soma não é 100%", () => {
    const res = generateCalendarRequestSchema.safeParse({
      month: "06",
      year: "2026",
      weekdays: [2, 4, 6],
      diretriz: { valor: 60, autoridade: 20, oferta: 10 },
      formatos: ["Carrossel"],
      conflictStrategy: "skip_occupied",
      initialStatus: "Ideia",
    });
    expect(res.success).toBe(false);
  });

  it("gera e valida postagens usando provedor mockado", async () => {
    const mockProvider: CalendarGeneratorProvider = {
      name: "Mock",
      model: "mock-v1",
      async generate() {
        return JSON.stringify({
          events: [
            {
              date: "02/06/2026",
              canal: "Instagram",
              formato: "Carrossel",
              hookA: "O que Kardec ensinou sobre constância no estudo",
              hookB: "Como manter constância no estudo espírita?",
              descricao:
                "Estudar a Doutrina Espírita com método traz clareza.\n\n#espiritismo #saberespirita",
              cta: "Salve este carrossel para consultar na sua semana de estudos.",
              objetivo: "TOFU",
              pilar: "Estudo Doutrinário",
              responsavel: ["E1", "E3", "E4"],
              brief: [
                "Capa minimalista em verde sálvia",
                "Slides com tópicos claros",
                "Fechamento com convite à leitura",
              ],
              metrica: "Salvamentos",
              status: "Ideia",
            },
          ],
        });
      },
    };

    const result = await generateCalendar(
      {
        month: "06",
        year: "2026",
        weekdays: [2],
        diretriz: { valor: 70, autoridade: 20, oferta: 10 },
        formatos: ["Carrossel", "Post Estático"],
        contexto: "",
        conflictStrategy: "skip_occupied",
        initialStatus: "Ideia",
      },
      [],
      mockProvider
    );

    expect(result.events).toHaveLength(1);
    expect(result.events[0].date).toBe("02/06/2026");
    expect(result.provider).toBe("Mock");
  });

  it("bloqueia geração do Kit de Produção para Ideia/Em aprovação e gera para Aprovado", async () => {
    expect(canGenerateProductionKit("Ideia")).toBe(false);
    expect(canGenerateProductionKit("Em aprovação")).toBe(false);
    expect(canGenerateProductionKit("Aprovado")).toBe(true);
    expect(canGenerateProductionKit("Em Produção")).toBe(true);

    let capturedUserPrompt = "";
    const mockProvider: CalendarGeneratorProvider = {
      name: "Mock",
      model: "mock-v1",
      async generate({ userPrompt }) {
        capturedUserPrompt = userPrompt;
        return JSON.stringify({
          promptBestContent:
            "Crie um carrossel 4:5 de 5 slides começando com 'A sua fé tem lógica?'...",
          slides: [
            {
              numero: 1,
              titulo: "Capa",
              texto: "A sua fé tem lógica?",
              visual: "Fundo claro off-white com tipografia serifada grande",
            },
          ],
          promptImagem:
            "Ilustração editorial minimalista em verde sálvia e bege suave",
          dicasDesign: ["Usar fonte grande e alto contraste para público 45+"],
        });
      },
    };

    const kit = await generateProductionKit(
      {
        id: "99",
        date: "10/01/2027",
        canal: "Instagram",
        formato: "Carrossel",
        hookA: "O que é fé raciocinada?",
        hookB: "A sua fé tem lógica?",
        descricao: "Legenda completa...",
        cta: "Salve e compartilhe!",
        objetivo: "TOFU",
        pilar: "Estudo Doutrinário",
        responsavel: ["E1", "E3", "E4"],
        brief: ["Slide 1: O que é fé raciocinada?"],
        metrica: "Salvamentos",
        status: "Aprovado",
      },
      { selectedHook: "B", extraInstructions: "5 slides" },
      mockProvider
    );

    expect(kit.selectedHook).toBe("B");
    expect(kit.hookText).toBe("A sua fé tem lógica?");
    expect(kit.tool).toBe("BestContent Social");
    expect(kit.slides).toHaveLength(1);
    expect(capturedUserPrompt).toContain("A sua fé tem lógica?");
    expect(capturedUserPrompt).not.toContain("Hook alternativo");
    expect(capturedUserPrompt).toContain(
      "IGNORE qualquer título de capa aqui que seja diferente do HOOK ESCOLHIDO"
    );
  });
});
