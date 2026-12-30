import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Copy, Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  brDateToIso,
  formatos,
  isoDateToBr,
  objetivos,
  pilares,
  responsaveis,
  statusOptions,
  type CalendarEvent,
  type CalendarEventInput,
} from "@/lib/calendarData";
import { useCreateEvent, useUpdateEvent } from "@/lib/api";

const formSchema = z.object({
  dateIso: z.string().min(1, "Data é obrigatória"),
  canal: z.string().trim().min(1, "Canal é obrigatório"),
  formato: z.enum(formatos),
  hookA: z.string().trim().min(1, "Hook A é obrigatório"),
  hookB: z.string().trim().min(1, "Hook B é obrigatório"),
  descricao: z.string().trim().min(1, "Descrição é obrigatória"),
  cta: z.string().trim().min(1, "CTA é obrigatório"),
  objetivo: z.enum(objetivos),
  pilar: z.enum(pilares),
  responsavel: z.array(z.string()),
  brief: z.string(),
  metrica: z.string().trim().min(1, "Métrica é obrigatória"),
  status: z.enum(statusOptions),
});

type FormValues = z.infer<typeof formSchema>;

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function buildFormValues(
  mode: "create" | "edit" | "duplicate",
  event?: CalendarEvent
): FormValues {
  if (!event || mode === "create") {
    return {
      dateIso: getTodayIso(),
      canal: "Instagram",
      formato: "Carrossel",
      hookA: "",
      hookB: "",
      descricao: "",
      cta: "",
      objetivo: "TOFU",
      pilar: "Estudo Doutrinário",
      responsavel: ["E1", "E3", "E4"],
      brief: "",
      metrica: "Salvamentos",
      status: "Ideia",
    };
  }

  return {
    dateIso: brDateToIso(event.date) || getTodayIso(),
    canal: event.canal || "Instagram",
    formato: event.formato,
    hookA: mode === "duplicate" ? `${event.hookA} (cópia)` : event.hookA,
    hookB: event.hookB,
    descricao: event.descricao,
    cta: event.cta,
    objetivo: event.objetivo,
    pilar: event.pilar,
    responsavel: [...event.responsavel],
    brief: event.brief.join("\n"),
    metrica: event.metrica,
    status: mode === "duplicate" ? "Ideia" : event.status,
  };
}

interface EventFormDialogProps {
  mode: "create" | "edit" | "duplicate";
  event?: CalendarEvent;
  trigger?: React.ReactNode;
}

export default function EventFormDialog({
  mode,
  event,
  trigger,
}: EventFormDialogProps) {
  const [open, setOpen] = useState(false);
  const createEvent = useCreateEvent();
  const updateEvent = useUpdateEvent();

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: buildFormValues(mode, event),
  });

  useEffect(() => {
    if (open) {
      form.reset(buildFormValues(mode, event));
    }
  }, [open, mode, event, form]);

  const isPending = createEvent.isPending || updateEvent.isPending;

  async function onSubmit(values: FormValues) {
    const payload: CalendarEventInput = {
      date: isoDateToBr(values.dateIso),
      canal: values.canal,
      formato: values.formato,
      hookA: values.hookA,
      hookB: values.hookB,
      descricao: values.descricao,
      cta: values.cta,
      objetivo: values.objetivo,
      pilar: values.pilar,
      responsavel: values.responsavel,
      brief: values.brief
        .split("\n")
        .map(s => s.trim())
        .filter(Boolean),
      metrica: values.metrica,
      status: values.status,
    };

    try {
      if (mode === "edit" && event) {
        await updateEvent.mutateAsync({ id: event.id, ...payload });
        toast.success("Postagem atualizada com sucesso!");
      } else {
        await createEvent.mutateAsync(payload);
        toast.success(
          mode === "duplicate"
            ? "Postagem duplicada com sucesso!"
            : "Postagem criada com sucesso!"
        );
      }
      setOpen(false);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Erro ao salvar postagem"
      );
    }
  }

  const title =
    mode === "create"
      ? "Nova Postagem"
      : mode === "duplicate"
        ? "Duplicar Postagem"
        : "Editar Postagem";

  const description =
    mode === "create"
      ? "Preencha os detalhes para agendar uma nova postagem no calendário."
      : mode === "duplicate"
        ? "Ajuste a data e os detalhes da cópia antes de salvar."
        : "Faça as alterações necessárias nos detalhes da postagem.";

  const defaultTrigger =
    mode === "create" ? (
      <Button>
        <Plus className="w-4 h-4 mr-1" />
        Nova Postagem
      </Button>
    ) : mode === "duplicate" ? (
      <Button
        variant="ghost"
        size="icon"
        title="Duplicar postagem"
        aria-label="Duplicar postagem"
      >
        <Copy className="h-4 w-4" />
      </Button>
    ) : (
      <Button
        variant="ghost"
        size="icon"
        title="Editar postagem"
        aria-label="Editar postagem"
      >
        <Pencil className="h-4 w-4" />
      </Button>
    );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger ?? defaultTrigger}</DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="dateIso"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Data</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="status"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Status</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione o status" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {statusOptions.map(option => (
                          <SelectItem key={option} value={option}>
                            {option}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <FormField
                control={form.control}
                name="pilar"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Pilar</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione o pilar" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {pilares.map(option => (
                          <SelectItem key={option} value={option}>
                            {option}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="formato"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Formato</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione o formato" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {formatos.map(option => (
                          <SelectItem key={option} value={option}>
                            {option}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="objetivo"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Objetivo (Funil)</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Selecione o objetivo" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {objetivos.map(option => (
                          <SelectItem key={option} value={option}>
                            {option}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="space-y-3">
              <FormField
                control={form.control}
                name="hookA"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Hook A (Principal)</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Gancho principal da postagem..."
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="hookB"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Hook B (Alternativo / Teste A/B)</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Variação alternativa do gancho..."
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="descricao"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Descrição / Legenda</FormLabel>
                  <FormControl>
                    <Textarea
                      rows={4}
                      placeholder="Texto ou resumo da legenda para o Instagram..."
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="cta"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Call-to-Action (CTA)</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Ex: Salve este post e compartilhe com um amigo!"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="brief"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Brief Visual (um item por linha)</FormLabel>
                  <FormControl>
                    <Textarea
                      rows={3}
                      placeholder={"Slide 1: Capa com título forte\nSlide 2: Desenvolvimento..."}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="metrica"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Métrica-chave</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Ex: Salvamentos, Comentários, Cliques"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="canal"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Canal</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="responsavel"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Responsáveis</FormLabel>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {responsaveis.map(resp => {
                      const selected = field.value.includes(resp.code);
                      return (
                        <button
                          key={resp.code}
                          type="button"
                          onClick={() => {
                            const next = selected
                              ? field.value.filter(
                                  (v: string) => v !== resp.code
                                )
                              : [...field.value, resp.code];
                            field.onChange(next);
                          }}
                          className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                            selected
                              ? "bg-primary text-primary-foreground border-primary"
                              : "bg-background text-muted-foreground border-border hover:bg-accent"
                          }`}
                        >
                          {resp.code} · {resp.label}
                        </button>
                      );
                    })}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setOpen(false)}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending
                  ? "Salvando..."
                  : mode === "edit"
                    ? "Salvar Alterações"
                    : "Criar Postagem"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
