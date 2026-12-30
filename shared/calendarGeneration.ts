import { z } from "zod";
import {
  FORMATOS,
  STATUS_OPTIONS,
  calendarEventInputSchema,
  type CalendarEventInput,
} from "./events";

export const CONFLICT_STRATEGIES = [
  "skip_occupied",
  "allow_multiple",
] as const;

export type ConflictStrategy = (typeof CONFLICT_STRATEGIES)[number];

export const WEEKDAY_OPTIONS = [
  { value: 0, short: "Dom", label: "Domingo" },
  { value: 1, short: "Seg", label: "Segunda" },
  { value: 2, short: "Ter", label: "Terça" },
  { value: 3, short: "Qua", label: "Quarta" },
  { value: 4, short: "Qui", label: "Quinta" },
  { value: 5, short: "Sex", label: "Sexta" },
  { value: 6, short: "Sáb", label: "Sábado" },
] as const;

export const generateCalendarRequestSchema = z.object({
  month: z.string().regex(/^(0[1-9]|1[0-2])$/, "Mês inválido (01 a 12)"),
  year: z.string().regex(/^\d{4}$/, "Ano inválido (AAAA)"),
  weekdays: z
    .array(z.number().int().min(0).max(6))
    .min(1, "Selecione pelo menos um dia da semana"),
  diretriz: z
    .object({
      valor: z.number().int().min(0).max(100),
      autoridade: z.number().int().min(0).max(100),
      oferta: z.number().int().min(0).max(100),
    })
    .refine(d => d.valor + d.autoridade + d.oferta === 100, {
      message: "A soma da diretriz (Valor + Autoridade + Oferta) deve ser 100%",
    }),
  formatos: z
    .array(z.enum(FORMATOS))
    .min(1, "Selecione pelo menos um formato"),
  contexto: z.string().trim().max(2000).optional().default(""),
  conflictStrategy: z.enum(CONFLICT_STRATEGIES).default("skip_occupied"),
  initialStatus: z.enum(STATUS_OPTIONS).default("Ideia"),
});

export type GenerateCalendarRequest = z.infer<
  typeof generateCalendarRequestSchema
>;

export const generateCalendarResponseSchema = z.object({
  events: z.array(calendarEventInputSchema),
  warnings: z.array(z.string()).default([]),
  provider: z.string().optional(),
  model: z.string().optional(),
});

export type GenerateCalendarResponse = z.infer<
  typeof generateCalendarResponseSchema
>;

export const bulkCreateEventsSchema = z.object({
  events: z
    .array(calendarEventInputSchema)
    .min(1, "Envie pelo menos uma postagem para importar"),
});

export type BulkCreateEventsRequest = z.infer<typeof bulkCreateEventsSchema>;

export const bulkDeleteEventsSchema = z.object({
  ids: z
    .array(z.string().trim().min(1))
    .min(1, "Selecione pelo menos uma postagem para excluir"),
});

export type BulkDeleteEventsRequest = z.infer<typeof bulkDeleteEventsSchema>;

export interface ComputedDatesResult {
  dates: string[];
  skippedDates: string[];
  conflictingDates: string[];
}

export function computeTargetDates(
  month: string,
  year: string,
  weekdays: number[],
  occupiedDates: Iterable<string> = [],
  conflictStrategy: ConflictStrategy = "skip_occupied"
): ComputedDatesResult {
  const monthNum = Number.parseInt(month, 10);
  const yearNum = Number.parseInt(year, 10);

  if (
    !Number.isFinite(monthNum) ||
    !Number.isFinite(yearNum) ||
    monthNum < 1 ||
    monthNum > 12
  ) {
    return { dates: [], skippedDates: [], conflictingDates: [] };
  }

  const weekdaySet = new Set(weekdays);
  const occupiedSet = new Set(occupiedDates);
  const daysInMonth = new Date(yearNum, monthNum, 0).getDate();

  const dates: string[] = [];
  const skippedDates: string[] = [];
  const conflictingDates: string[] = [];

  for (let day = 1; day <= daysInMonth; day++) {
    const current = new Date(yearNum, monthNum - 1, day);
    if (!weekdaySet.has(current.getDay())) continue;

    const brDate = `${String(day).padStart(2, "0")}/${month}/${year}`;
    const isOccupied = occupiedSet.has(brDate);

    if (isOccupied && conflictStrategy === "skip_occupied") {
      skippedDates.push(brDate);
      continue;
    }

    if (isOccupied) {
      conflictingDates.push(brDate);
    }

    dates.push(brDate);
  }

  return { dates, skippedDates, conflictingDates };
}

export function suggestNextEmptyMonth(
  existingEvents: Pick<CalendarEventInput, "date">[],
  referenceDate: Date = new Date()
): { month: string; year: string } {
  const occupiedMonths = new Set<string>();
  for (const event of existingEvents) {
    const parts = event.date.split("/");
    if (parts.length === 3) {
      occupiedMonths.add(`${parts[2]}-${parts[1]}`);
    }
  }

  let year = referenceDate.getFullYear();
  let month = referenceDate.getMonth() + 1;

  for (let i = 0; i < 24; i++) {
    const mStr = String(month).padStart(2, "0");
    const yStr = String(year);
    if (!occupiedMonths.has(`${yStr}-${mStr}`)) {
      return { month: mStr, year: yStr };
    }
    month++;
    if (month > 12) {
      month = 1;
      year++;
    }
  }

  return {
    month: String(referenceDate.getMonth() + 1).padStart(2, "0"),
    year: String(referenceDate.getFullYear()),
  };
}
