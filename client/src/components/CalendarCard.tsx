import { useState } from "react";
import { toast } from "sonner";
import {
  ChevronRight,
  ClipboardCopy,
  Image as ImageIcon,
  Layers,
  MessageCircle,
  Sparkles,
  Trash2,
  Video,
} from "lucide-react";
import { type CalendarEvent, type EventStatus, type Formato } from "@/lib/calendarData";
import { useDeleteEvent } from "@/lib/api";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import EventFormDialog from "./EventFormDialog";
import ProductionKitSection from "./ProductionKitSection";

interface CalendarCardProps {
  event: CalendarEvent;
  selected?: boolean;
  onToggleSelect?: (id: string) => void;
}

const formatoIcons: Record<Formato, React.ReactNode> = {
  Carrossel: <Layers className="w-3.5 h-3.5" />,
  Reels: <Video className="w-3.5 h-3.5" />,
  Stories: <MessageCircle className="w-3.5 h-3.5" />,
  "Post Estático": <ImageIcon className="w-3.5 h-3.5" />,
};

const objetivoBg: Record<string, string> = {
  TOFU: "bg-primary/10 text-primary border-primary/20",
  MOFU: "bg-secondary/20 text-foreground border-secondary/30",
  BOFU: "bg-accent text-accent-foreground border-border",
};

const pilarColors: Record<string, string> = {
  "Estudo Doutrinário": "bg-primary/10 text-primary",
  "Reflexão Moral": "bg-secondary/20 text-foreground",
  "Prece e Consolo": "bg-accent text-accent-foreground",
  "Educação Espírita": "bg-muted text-foreground",
  "Prova e Autoridade": "bg-secondary/15 text-foreground",
  "Produto/App": "bg-primary/15 text-primary",
};

const statusColors: Record<EventStatus, string> = {
  Ideia: "bg-muted text-muted-foreground border-border",
  "Em aprovação": "bg-amber-100 text-amber-900 border-amber-300",
  Aprovado: "bg-primary/10 text-primary border-primary/20",
  "Em Produção": "bg-secondary/20 text-foreground border-secondary/30",
  Produzido: "bg-accent text-accent-foreground border-border",
  Programado: "bg-sky-100 text-sky-900 border-sky-300",
  Publicado: "bg-primary text-primary-foreground border-transparent",
};

export default function CalendarCard({
  event,
  selected = false,
  onToggleSelect,
}: CalendarCardProps) {
  const [open, setOpen] = useState(false);
  const deleteEvent = useDeleteEvent();

  async function handleDelete() {
    try {
      await deleteEvent.mutateAsync(event.id);
      toast.success("Postagem excluída.");
      setOpen(false);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Erro ao excluir postagem"
      );
    }
  }

  async function handleCopyCaption() {
    const activeHook = event.productionKit?.hookText || event.hookA;
    const text = `${activeHook}\n\n${event.descricao}\n\n${event.cta}`;
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Legenda e CTA copiados!");
    } catch {
      toast.error("Não foi possível copiar para a área de transferência.");
    }
  }

  return (
    <>
      <Card
        className={`glass-card hover:shadow-md transition-all duration-300 overflow-hidden group flex flex-col ${
          selected ? "ring-2 ring-primary border-primary/50" : ""
        }`}
      >
        <div className="p-6 flex-1 flex flex-col">
          {/* Header */}
          <div className="flex items-start justify-between gap-2 mb-4">
            <div className="min-w-0 flex items-start gap-2.5">
              {onToggleSelect && (
                <input
                  type="checkbox"
                  checked={selected}
                  onChange={() => onToggleSelect(event.id)}
                  aria-label={`Selecionar postagem de ${event.date}`}
                  className="mt-1 w-4 h-4 rounded border-border accent-primary cursor-pointer flex-shrink-0"
                />
              )}
              <div className="min-w-0">
                <div className="text-sm font-medium text-muted-foreground mb-1">
                  {event.date}
                </div>
                <h3 className="text-lg font-bold line-clamp-2">{event.hookA}</h3>
              </div>
            </div>
            <div className="flex items-center gap-1 flex-shrink-0">
              <Badge className={`${statusColors[event.status]} border`}>
                {event.status}
              </Badge>
              <EventFormDialog mode="edit" event={event} />
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    title="Excluir postagem"
                    aria-label="Excluir postagem"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Excluir postagem?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Esta ação removerá permanentemente a postagem de{" "}
                      <strong>{event.date}</strong> (“{event.hookA}”) do
                      calendário.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancelar</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleDelete}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      {deleteEvent.isPending ? "Excluindo..." : "Excluir"}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>

          {/* Formato e Pilar */}
          <div className="flex items-center gap-2 mb-4 flex-wrap">
            <Badge variant="secondary" className="flex items-center gap-1">
              {formatoIcons[event.formato]}
              {event.formato}
            </Badge>
            <Badge className={`${pilarColors[event.pilar]} border-0`}>
              {event.pilar}
            </Badge>
            <Badge variant="outline">{event.objetivo}</Badge>
            {event.productionKit && (
              <Badge
                variant="outline"
                className="flex items-center gap-1 border-primary/40 text-primary bg-primary/5"
              >
                <Sparkles className="w-3 h-3" />
                Kit pronto
              </Badge>
            )}
          </div>

          {/* Descrição resumida */}
          <p className="text-sm text-muted-foreground line-clamp-2 mb-4 flex-1">
            {event.descricao}
          </p>

          {/* Métrica e Responsáveis */}
          <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground mb-4">
            <div className="truncate">
              <span className="font-semibold">Métrica:</span> {event.metrica}
            </div>
            {event.responsavel.length > 0 && (
              <div className="flex gap-1 flex-shrink-0">
                {event.responsavel.map(resp => (
                  <span
                    key={resp}
                    className="px-1.5 py-0.5 rounded bg-muted/70 text-[11px] font-medium"
                  >
                    {resp}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* CTA */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setOpen(true)}
            className="w-full justify-between text-primary hover:bg-accent"
          >
            Ver detalhes
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </Card>

      {/* Modal de detalhes */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center justify-between gap-2 pr-8 flex-wrap">
              <DialogTitle className="text-2xl">
                {event.date} — {event.formato}
              </DialogTitle>
              <div className="flex items-center gap-1">
                <Badge className={`${statusColors[event.status]} border`}>
                  {event.status}
                </Badge>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleCopyCaption}
                  title="Copiar legenda e CTA"
                  aria-label="Copiar legenda e CTA"
                >
                  <ClipboardCopy className="h-4 w-4" />
                </Button>
                <EventFormDialog mode="edit" event={event} />
                <EventFormDialog mode="duplicate" event={event} />
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-destructive hover:text-destructive"
                      title="Excluir postagem"
                      aria-label="Excluir postagem"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Excluir postagem?</AlertDialogTitle>
                      <AlertDialogDescription>
                        Esta ação removerá permanentemente a postagem de{" "}
                        <strong>{event.date}</strong> (“{event.hookA}”) do
                        calendário.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={handleDelete}
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      >
                        {deleteEvent.isPending ? "Excluindo..." : "Excluir"}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>
          </DialogHeader>

          <div className="space-y-6">
            {/* Hooks A/B */}
            <div>
              <h4 className="font-semibold mb-2">Hooks A/B</h4>
              <div className="space-y-2">
                <div className="p-3 glass-card rounded-lg">
                  <p className="text-sm">
                    <span className="font-semibold">A:</span> {event.hookA}
                  </p>
                </div>
                <div className="p-3 glass-card rounded-lg">
                  <p className="text-sm">
                    <span className="font-semibold">B:</span> {event.hookB}
                  </p>
                </div>
              </div>
            </div>

            {/* Descrição completa */}
            <div>
              <h4 className="font-semibold mb-2">Descrição/Legenda</h4>
              <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
                {event.descricao}
              </p>
            </div>

            {/* CTA */}
            <div>
              <h4 className="font-semibold mb-2">Call-to-Action</h4>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {event.cta}
              </p>
            </div>

            {/* Informações de Funil e Pilar */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <h4 className="font-semibold mb-2">Objetivo (Funil)</h4>
                <Badge className={`${objetivoBg[event.objetivo]} border`}>
                  {event.objetivo}
                </Badge>
              </div>
              <div>
                <h4 className="font-semibold mb-2">Pilar</h4>
                <Badge className={`${pilarColors[event.pilar]} border-0`}>
                  {event.pilar}
                </Badge>
              </div>
            </div>

            {/* Responsáveis */}
            <div>
              <h4 className="font-semibold mb-2">Responsáveis</h4>
              <div className="flex gap-2 flex-wrap">
                {event.responsavel.map(resp => (
                  <Badge key={resp} variant="outline">
                    {resp}
                  </Badge>
                ))}
              </div>
            </div>

            {/* Brief de Design */}
            {event.brief.length > 0 && (
              <div>
                <h4 className="font-semibold mb-2">Brief de Design</h4>
                <ul className="space-y-2">
                  {event.brief.map((item, idx) => (
                    <li
                      key={idx}
                      className="text-sm text-muted-foreground flex gap-2"
                    >
                      <span className="text-primary font-bold">•</span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Métrica-chave */}
            <div>
              <h4 className="font-semibold mb-2">Métrica-chave</h4>
              <p className="text-sm text-muted-foreground">{event.metrica}</p>
            </div>

            {/* Kit de Produção (BestContent Social) */}
            <ProductionKitSection event={event} />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
