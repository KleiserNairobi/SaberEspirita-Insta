import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  type CalendarEvent,
  type CalendarEventInput,
  type GenerateProductionKitRequest,
} from "./calendarData";
import {
  type GenerateCalendarRequest,
  type GenerateCalendarResponse,
} from "@shared/calendarGeneration";

export interface GeneratorStatus {
  configured: boolean;
  provider: string;
  model: string;
}

async function parseErrorMessage(res: Response, fallback: string) {
  try {
    const data = await res.json();
    if (typeof data?.error === "string") return data.error;
  } catch {
    // ignora resposta não-JSON
  }
  return fallback;
}

export function useEvents() {
  return useQuery<CalendarEvent[]>({
    queryKey: ["events"],
    queryFn: async () => {
      const res = await fetch("/api/events");
      if (!res.ok) {
        throw new Error(
          await parseErrorMessage(res, "Falha ao carregar postagens")
        );
      }
      return res.json();
    },
  });
}

export function useGeneratorStatus() {
  return useQuery<GeneratorStatus>({
    queryKey: ["calendar-generator-status"],
    queryFn: async () => {
      const res = await fetch("/api/calendar/status");
      if (!res.ok) {
        throw new Error("Falha ao verificar status do gerador");
      }
      return res.json();
    },
  });
}

export function useCreateEvent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (event: CalendarEventInput) => {
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(event),
      });
      if (!res.ok) {
        throw new Error(await parseErrorMessage(res, "Falha ao criar postagem"));
      }
      return res.json() as Promise<CalendarEvent>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["events"] });
    },
  });
}

export function useBulkCreateEvents() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (events: CalendarEventInput[]) => {
      const res = await fetch("/api/events/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ events }),
      });
      if (!res.ok) {
        throw new Error(
          await parseErrorMessage(res, "Falha ao importar postagens em lote")
        );
      }
      return res.json() as Promise<{ count: number; events: CalendarEvent[] }>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["events"] });
    },
  });
}

export async function requestCalendarGeneration(
  payload: GenerateCalendarRequest,
  signal?: AbortSignal
): Promise<GenerateCalendarResponse> {
  const res = await fetch("/api/calendar/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });
  if (!res.ok) {
    throw new Error(
      await parseErrorMessage(res, "Falha ao gerar calendário editorial")
    );
  }
  return res.json() as Promise<GenerateCalendarResponse>;
}

export function useUpdateEvent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (event: CalendarEvent) => {
      const { id, ...payload } = event;
      const res = await fetch(`/api/events/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        throw new Error(
          await parseErrorMessage(res, "Falha ao atualizar postagem")
        );
      }
      return res.json() as Promise<CalendarEvent>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["events"] });
    },
  });
}

export function useGenerateProductionKit() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: string;
      payload: GenerateProductionKitRequest;
    }) => {
      const res = await fetch(`/api/events/${id}/production-kit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        throw new Error(
          await parseErrorMessage(res, "Falha ao gerar Kit de Produção")
        );
      }
      return res.json() as Promise<CalendarEvent>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["events"] });
    },
  });
}

export function useDeleteEvent() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/events/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        throw new Error(
          await parseErrorMessage(res, "Falha ao excluir postagem")
        );
      }
      return res.json() as Promise<{ deleted: boolean; id: string }>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["events"] });
    },
  });
}

export function useBulkDeleteEvents() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (ids: string[]) => {
      const res = await fetch("/api/events/bulk-delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids }),
      });

      if (res.status === 404) {
        // Fallback caso o servidor antigo ainda não tenha sido reiniciado
        let deletedCount = 0;
        for (const id of ids) {
          const singleRes = await fetch(`/api/events/${id}`, {
            method: "DELETE",
          });
          if (singleRes.ok) deletedCount += 1;
        }
        return { deleted: true, deletedCount };
      }

      if (!res.ok) {
        throw new Error(
          await parseErrorMessage(res, "Falha ao excluir postagens em lote")
        );
      }
      return res.json() as Promise<{ deleted: boolean; deletedCount: number }>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["events"] });
    },
  });
}
