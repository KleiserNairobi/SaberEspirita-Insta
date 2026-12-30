import express from "express";
import { createServer } from "http";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import {
  calendarEventInputSchema,
  compareEventDates,
  generateProductionKitRequestSchema,
  type CalendarEvent,
} from "../shared/events.ts";
import {
  bulkCreateEventsSchema,
  bulkDeleteEventsSchema,
  generateCalendarRequestSchema,
} from "../shared/calendarGeneration.ts";
import {
  generateCalendar,
  getGeneratorStatus,
  loadLocalEnv,
} from "./services/calendarGenerator.ts";
import {
  canGenerateProductionKit,
  generateProductionKit,
} from "./services/productionKitGenerator.ts";

loadLocalEnv();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.resolve(__dirname, "data");

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const EVENTS_FILE = path.join(DATA_DIR, "events.json");

function readEvents(): CalendarEvent[] {
  if (!fs.existsSync(EVENTS_FILE)) {
    return [];
  }
  const raw = fs.readFileSync(EVENTS_FILE, "utf-8");
  return JSON.parse(raw) as CalendarEvent[];
}

function writeEvents(events: CalendarEvent[]) {
  const tempFile = `${EVENTS_FILE}.tmp`;
  fs.writeFileSync(tempFile, `${JSON.stringify(events, null, 2)}\n`, "utf-8");
  fs.renameSync(tempFile, EVENTS_FILE);
}

function generateNextId(events: CalendarEvent[]): string {
  const maxId = events.reduce((max, event) => {
    const parsed = Number.parseInt(event.id, 10);
    return Number.isFinite(parsed) && parsed > max ? parsed : max;
  }, 0);
  return String(maxId + 1);
}

export function createApp() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  app.get("/api/calendar/status", (_req, res) => {
    res.json(getGeneratorStatus());
  });

  app.post("/api/calendar/generate", async (req, res) => {
    const parsed = generateCalendarRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: "Parâmetros inválidos para geração do calendário",
        details: parsed.error.flatten().fieldErrors,
      });
    }

    const controller = new AbortController();
    let clientDisconnected = false;

    res.on("close", () => {
      if (!res.writableEnded) {
        clientDisconnected = true;
        controller.abort();
      }
    });

    try {
      const existingEvents = readEvents();
      console.log(
        `[calendar/generate] Iniciando geração para ${parsed.data.month}/${parsed.data.year}...`
      );
      const result = await generateCalendar(
        parsed.data,
        existingEvents,
        undefined,
        controller.signal
      );
      console.log(
        `[calendar/generate] Concluído: ${result.events.length} postagens geradas.`
      );
      if (!res.writableEnded) {
        res.json(result);
      }
    } catch (error) {
      if (clientDisconnected || res.writableEnded) {
        console.log("[calendar/generate] Geração cancelada pelo cliente.");
        return;
      }
      console.error("Error generating calendar:", error);
      const message =
        error instanceof Error
          ? error.message
          : "Falha ao gerar calendário editorial";
      res.status(500).json({ error: message });
    }
  });

  app.get("/api/events", (_req, res) => {
    try {
      const events = readEvents().sort((a, b) =>
        compareEventDates(a.date, b.date)
      );
      res.json(events);
    } catch (error) {
      console.error("Error reading events:", error);
      res.status(500).json({ error: "Falha ao ler postagens" });
    }
  });

  app.post("/api/events", (req, res) => {
    try {
      const parsed = calendarEventInputSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          error: "Dados inválidos",
          details: parsed.error.flatten().fieldErrors,
        });
      }

      const events = readEvents();
      const newEvent: CalendarEvent = {
        id: generateNextId(events),
        ...parsed.data,
      };

      events.push(newEvent);
      writeEvents(events);
      res.status(201).json(newEvent);
    } catch (error) {
      console.error("Error creating event:", error);
      res.status(500).json({ error: "Falha ao criar postagem" });
    }
  });

  app.post("/api/events/bulk", (req, res) => {
    try {
      const parsed = bulkCreateEventsSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          error: "Lista de postagens inválida",
          details: parsed.error.flatten().fieldErrors,
        });
      }

      const events = readEvents();
      let nextNum = events.reduce((max, event) => {
        const n = Number.parseInt(event.id, 10);
        return Number.isFinite(n) && n > max ? n : max;
      }, 0);

      const created: CalendarEvent[] = parsed.data.events.map(item => {
        nextNum += 1;
        return {
          id: String(nextNum),
          ...item,
        };
      });

      events.push(...created);
      writeEvents(events);
      res.status(201).json({ count: created.length, events: created });
    } catch (error) {
      console.error("Error bulk creating events:", error);
      res.status(500).json({ error: "Falha ao salvar postagens em lote" });
    }
  });

  app.put("/api/events/:id", (req, res) => {
    try {
      const { id } = req.params;
      const parsed = calendarEventInputSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          error: "Dados inválidos",
          details: parsed.error.flatten().fieldErrors,
        });
      }

      const events = readEvents();
      const index = events.findIndex(e => e.id === id);

      if (index === -1) {
        return res.status(404).json({ error: "Postagem não encontrada" });
      }

      const updated: CalendarEvent = {
        id,
        ...parsed.data,
        productionKit:
          parsed.data.productionKit ?? events[index].productionKit,
      };

      events[index] = updated;
      writeEvents(events);
      res.json(updated);
    } catch (error) {
      console.error("Error updating event:", error);
      res.status(500).json({ error: "Falha ao atualizar postagem" });
    }
  });

  app.post("/api/events/:id/production-kit", async (req, res) => {
    const { id } = req.params;
    const parsed = generateProductionKitRequestSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      return res.status(400).json({
        error: "Parâmetros inválidos para gerar o Kit de Produção",
        details: parsed.error.flatten().fieldErrors,
      });
    }

    const events = readEvents();
    const index = events.findIndex(e => e.id === id);
    if (index === -1) {
      return res.status(404).json({ error: "Postagem não encontrada" });
    }

    const targetEvent = events[index];
    if (!canGenerateProductionKit(targetEvent.status)) {
      return res.status(400).json({
        error: `Altere o status para "Aprovado" ou "Em Produção" antes de gerar o Kit de Produção (atual: "${targetEvent.status}").`,
      });
    }

    const controller = new AbortController();
    let clientDisconnected = false;

    res.on("close", () => {
      if (!res.writableEnded) {
        clientDisconnected = true;
        controller.abort();
      }
    });

    try {
      console.log(
        `[production-kit] Gerando kit para post #${id} (${targetEvent.formato}, Hook ${parsed.data.selectedHook})...`
      );
      const productionKit = await generateProductionKit(
        targetEvent,
        parsed.data,
        undefined,
        controller.signal
      );

      // Re-lê para evitar race condition com outras edições concorrentes
      const freshEvents = readEvents();
      const freshIndex = freshEvents.findIndex(e => e.id === id);
      if (freshIndex === -1) {
        return res.status(404).json({ error: "Postagem não encontrada" });
      }

      const updatedEvent: CalendarEvent = {
        ...freshEvents[freshIndex],
        productionKit,
      };
      freshEvents[freshIndex] = updatedEvent;
      writeEvents(freshEvents);

      console.log(`[production-kit] Kit salvo com sucesso para post #${id}.`);
      if (!res.writableEnded) {
        res.json(updatedEvent);
      }
    } catch (error) {
      if (clientDisconnected || res.writableEnded) {
        console.log(`[production-kit] Geração cancelada pelo cliente (#${id}).`);
        return;
      }
      console.error("Error generating production kit:", error);
      const message =
        error instanceof Error
          ? error.message
          : "Falha ao gerar Kit de Produção";
      res.status(500).json({ error: message });
    }
  });

  app.post("/api/events/bulk-delete", (req, res) => {
    try {
      const parsed = bulkDeleteEventsSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({
          error: "Lista de IDs inválida para exclusão em lote",
          details: parsed.error.flatten().fieldErrors,
        });
      }

      const idSet = new Set(parsed.data.ids);
      const events = readEvents();
      const remaining = events.filter(e => !idSet.has(e.id));
      const deletedCount = events.length - remaining.length;

      if (deletedCount > 0) {
        writeEvents(remaining);
      }

      res.json({ deleted: true, deletedCount });
    } catch (error) {
      console.error("Error bulk deleting events:", error);
      res.status(500).json({ error: "Falha ao excluir postagens em lote" });
    }
  });

  app.delete("/api/events/:id", (req, res) => {
    try {
      const { id } = req.params;
      const events = readEvents();
      const index = events.findIndex(e => e.id === id);

      if (index === -1) {
        return res.status(404).json({ error: "Postagem não encontrada" });
      }

      events.splice(index, 1);
      writeEvents(events);
      res.json({ deleted: true, id });
    } catch (error) {
      console.error("Error deleting event:", error);
      res.status(500).json({ error: "Falha ao excluir postagem" });
    }
  });

  // Serve static files from dist/public in production
  const staticPath =
    process.env.NODE_ENV === "production"
      ? path.resolve(__dirname, "public")
      : path.resolve(__dirname, "..", "dist", "public");

  if (fs.existsSync(staticPath)) {
    app.use(express.static(staticPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(staticPath, "index.html"));
    });
  }

  return app;
}

async function startServer() {
  const app = createApp();
  const server = createServer(app);
  const port = process.env.PORT || 3000;

  server.listen(port, () => {
    console.log(`Server running on http://localhost:${port}/`);
  });
}

const isMainModule =
  process.argv[1] && path.resolve(process.argv[1]) === __filename;

if (isMainModule || process.env.NODE_ENV === "production") {
  startServer().catch(console.error);
}
