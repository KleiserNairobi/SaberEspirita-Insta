import { z } from "zod";

export const PILARES = [
  "Estudo Doutrinário",
  "Reflexão Moral",
  "Prece e Consolo",
  "Educação Espírita",
  "Prova e Autoridade",
  "Produto/App",
] as const;

export const FORMATOS = [
  "Carrossel",
  "Reels",
  "Stories",
  "Post Estático",
] as const;

export const OBJETIVOS = ["TOFU", "MOFU", "BOFU"] as const;

export const STATUS_OPTIONS = [
  "Ideia",
  "Em aprovação",
  "Aprovado",
  "Em Produção",
  "Produzido",
  "Programado",
  "Publicado",
] as const;

export const RESPONSAVEIS = [
  { code: "E1", label: "Estrategista" },
  { code: "E2", label: "Social Media" },
  { code: "E3", label: "Copywriter" },
  { code: "E4", label: "Designer" },
  { code: "E5", label: "Analista de Dados" },
] as const;

export type Pilar = (typeof PILARES)[number];
export type Formato = (typeof FORMATOS)[number];
export type Objetivo = (typeof OBJETIVOS)[number];
export type EventStatus = (typeof STATUS_OPTIONS)[number];

const brDateRegex = /^(0[1-9]|[12]\d|3[01])\/(0[1-9]|1[0-2])\/\d{4}$/;

export const productionSlideSchema = z.object({
  numero: z.number().int().min(1),
  titulo: z.string().trim().min(1),
  texto: z.string().trim().min(1),
  visual: z.string().trim().min(1),
});

export const productionKitSchema = z.object({
  selectedHook: z.enum(["A", "B"]),
  hookText: z.string().trim().min(1),
  tool: z.string().trim().default("BestContent Social"),
  promptBestContent: z.string().trim().min(1),
  slides: z.array(productionSlideSchema).min(1),
  promptImagem: z.string().trim().min(1),
  dicasDesign: z.array(z.string().trim().min(1)).default([]),
  generatedAt: z.string().trim().min(1),
});

export const generateProductionKitRequestSchema = z.object({
  selectedHook: z.enum(["A", "B"]).default("A"),
  extraInstructions: z.string().trim().max(1000).optional().default(""),
});

export type ProductionSlide = z.infer<typeof productionSlideSchema>;
export type ProductionKit = z.infer<typeof productionKitSchema>;
export type GenerateProductionKitRequest = z.infer<
  typeof generateProductionKitRequestSchema
>;

export const calendarEventInputSchema = z.object({
  date: z
    .string()
    .regex(brDateRegex, "Data deve estar no formato DD/MM/AAAA"),
  canal: z.string().trim().min(1, "Canal é obrigatório").default("Instagram"),
  formato: z.enum(FORMATOS),
  hookA: z.string().trim().min(1, "Hook A é obrigatório"),
  hookB: z.string().trim().min(1, "Hook B é obrigatório"),
  descricao: z.string().trim().min(1, "Descrição é obrigatória"),
  cta: z.string().trim().min(1, "CTA é obrigatório"),
  objetivo: z.enum(OBJETIVOS),
  pilar: z.enum(PILARES),
  responsavel: z.array(z.string().trim().min(1)).default([]),
  brief: z.array(z.string().trim().min(1)).default([]),
  metrica: z.string().trim().min(1, "Métrica é obrigatória"),
  status: z.enum(STATUS_OPTIONS),
  productionKit: productionKitSchema.optional(),
});

export const calendarEventSchema = calendarEventInputSchema.extend({
  id: z.string().trim().min(1),
});

export type CalendarEventInput = z.infer<typeof calendarEventInputSchema>;
export type CalendarEvent = z.infer<typeof calendarEventSchema>;

export function parseEventDate(date: string): Date | null {
  const match = brDateRegex.exec(date);
  if (!match) return null;
  const [day, month, year] = date.split("/").map(Number);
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

export function compareEventDates(a: string, b: string): number {
  const da = parseEventDate(a);
  const db = parseEventDate(b);
  if (!da && !db) return 0;
  if (!da) return 1;
  if (!db) return -1;
  return da.getTime() - db.getTime();
}

export function brDateToIso(date: string): string {
  const parts = date.split("/");
  if (parts.length !== 3) return "";
  const [day, month, year] = parts;
  return `${year}-${month}-${day}`;
}

export function isoDateToBr(iso: string): string {
  const parts = iso.split("-");
  if (parts.length !== 3) return "";
  const [year, month, day] = parts;
  return `${day}/${month}/${year}`;
}

export type DiretrizCategoria = "valor" | "autoridade" | "oferta";

export function classifyDiretriz(pilar: string): DiretrizCategoria {
  if (pilar === "Prova e Autoridade") return "autoridade";
  if (pilar === "Produto/App") return "oferta";
  return "valor";
}
