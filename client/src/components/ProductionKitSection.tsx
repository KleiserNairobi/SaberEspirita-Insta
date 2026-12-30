import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  CheckCircle2,
  ClipboardCopy,
  Loader2,
  Lock,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { type CalendarEvent } from "@/lib/calendarData";
import { useGenerateProductionKit, useUpdateEvent } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

const ALLOWED_STATUSES = new Set<CalendarEvent["status"]>([
  "Aprovado",
  "Em Produção",
  "Produzido",
  "Programado",
  "Publicado",
]);

interface ProductionKitSectionProps {
  event: CalendarEvent;
}

export default function ProductionKitSection({
  event,
}: ProductionKitSectionProps) {
  const kit = event.productionKit;
  const [selectedHook, setSelectedHook] = useState<"A" | "B">(
    kit?.selectedHook ?? "A"
  );
  const [extraInstructions, setExtraInstructions] = useState("");
  const [showGeneratorForm, setShowGeneratorForm] = useState(!kit);

  useEffect(() => {
    if (kit?.selectedHook) {
      setSelectedHook(kit.selectedHook);
    }
  }, [kit?.selectedHook]);

  const generateKit = useGenerateProductionKit();
  const updateEvent = useUpdateEvent();

  const isAllowed = ALLOWED_STATUSES.has(event.status);

  async function copyText(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${label} copiado!`);
    } catch {
      toast.error("Não foi possível copiar para a área de transferência.");
    }
  }

  async function handleQuickApprove() {
    try {
      await updateEvent.mutateAsync({ ...event, status: "Aprovado" });
      toast.success("Status atualizado para Aprovado!");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Erro ao aprovar postagem"
      );
    }
  }

  async function handleGenerate() {
    try {
      await generateKit.mutateAsync({
        id: event.id,
        payload: {
          selectedHook,
          extraInstructions: extraInstructions.trim(),
        },
      });
      setShowGeneratorForm(false);
      toast.success("Kit de Produção gerado e salvo!");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Erro ao gerar Kit de Produção"
      );
    }
  }

  function formatSlidesForCopy() {
    if (!kit) return "";
    return kit.slides
      .map(
        s =>
          `${s.numero}. ${s.titulo}\nTexto: ${s.texto}\nVisual: ${s.visual}`
      )
      .join("\n\n");
  }

  return (
    <div className="pt-4 border-t border-border/70 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-primary" />
          <h4 className="font-semibold">
            Kit de Produção (BestContent Social)
          </h4>
        </div>
        {kit && (
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="text-xs">
              Hook {kit.selectedHook}
            </Badge>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 text-xs"
              onClick={() => setShowGeneratorForm(prev => !prev)}
            >
              <RefreshCw className="w-3.5 h-3.5 mr-1" />
              {showGeneratorForm ? "Ocultar opções" : "Regenerar"}
            </Button>
          </div>
        )}
      </div>

      {/* Trava de status (Ideia / Em aprovação) */}
      {!isAllowed ? (
        <div className="rounded-lg border border-border bg-muted/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-sm">
            <Lock className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />
            <p className="text-muted-foreground">
              Altere o status para <strong>Aprovado</strong> ou{" "}
              <strong>Em Produção</strong> para gerar o prompt e o roteiro de
              criação no BestContent Social.
            </p>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={handleQuickApprove}
            disabled={updateEvent.isPending}
            className="flex-shrink-0"
          >
            <CheckCircle2 className="w-4 h-4 mr-1.5 text-primary" />
            {updateEvent.isPending ? "Aprovando..." : "Aprovar agora"}
          </Button>
        </div>
      ) : (
        <>
          {/* Formulário de geração / regeneração */}
          {(showGeneratorForm || !kit) && (
            <div className="rounded-lg border border-border/80 bg-muted/25 p-4 space-y-4">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-foreground">
                  Escolha qual Hook será usado na arte:
                </p>
                <div className="grid grid-cols-1 gap-2">
                  {(["A", "B"] as const).map(opt => {
                    const text = opt === "A" ? event.hookA : event.hookB;
                    const active = selectedHook === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setSelectedHook(opt)}
                        className={`text-left p-3 rounded-lg border text-sm transition-colors ${
                          active
                            ? "border-primary bg-primary/10"
                            : "border-border bg-background hover:bg-accent/50"
                        }`}
                      >
                        <span className="font-semibold text-primary mr-1.5">
                          Hook {opt}:
                        </span>
                        <span>{text}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground block">
                  Instrução extra (opcional)
                </label>
                <Input
                  value={extraInstructions}
                  onChange={e => setExtraInstructions(e.target.value)}
                  placeholder="Ex.: Fazer em 6 slides, destacar tela da aba Ore, tom ainda mais acolhedor..."
                />
              </div>

              <Button
                onClick={handleGenerate}
                disabled={generateKit.isPending}
                className="w-full sm:w-auto"
              >
                {generateKit.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Gerando Kit com DeepSeek...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 mr-2" />
                    {kit
                      ? "Regenerar Kit para BestContent Social"
                      : "Gerar Kit para BestContent Social"}
                  </>
                )}
              </Button>
            </div>
          )}

          {/* Resultado salvo */}
          {kit && (
            <div className="space-y-4">
              {/* Hook utilizado */}
              <div className="rounded-lg border border-border/70 bg-muted/30 px-3.5 py-2.5 text-xs">
                <span className="font-semibold text-primary mr-1.5">
                  Hook {kit.selectedHook} usado na capa:
                </span>
                <span className="text-foreground">{kit.hookText}</span>
              </div>

              {/* Prompt principal BestContent Social */}
              <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wide text-primary">
                    Prompt pronto · BestContent Social
                  </span>
                  <Button
                    size="sm"
                    onClick={() =>
                      copyText(
                        kit.promptBestContent,
                        "Prompt do BestContent Social"
                      )
                    }
                    className="h-7 text-xs"
                  >
                    <ClipboardCopy className="w-3.5 h-3.5 mr-1.5" />
                    Copiar Prompt
                  </Button>
                </div>
                <p className="text-sm leading-relaxed whitespace-pre-line text-foreground">
                  {kit.promptBestContent}
                </p>
              </div>

              {/* Roteiro Slide a Slide / Cena a Cena */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    {event.formato === "Reels"
                      ? "Roteiro Cena a Cena"
                      : event.formato === "Stories"
                        ? "Sequência de Telas"
                        : event.formato === "Post Estático"
                          ? "Estrutura da Arte"
                          : `Roteiro Slide a Slide (${kit.slides.length} slides)`}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => copyText(formatSlidesForCopy(), "Roteiro")}
                    className="h-7 text-xs"
                  >
                    <ClipboardCopy className="w-3.5 h-3.5 mr-1.5" />
                    Copiar Roteiro
                  </Button>
                </div>
                <div className="space-y-2">
                  {kit.slides.map(slide => (
                    <div
                      key={slide.numero}
                      className="p-3 rounded-lg glass-card space-y-1 text-sm"
                    >
                      <p className="font-semibold">
                        {slide.numero}. {slide.titulo}
                      </p>
                      <p className="text-foreground whitespace-pre-line">
                        {slide.texto}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        <span className="font-semibold">Visual:</span>{" "}
                        {slide.visual}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Prompt de Imagem */}
              <div className="rounded-lg glass-card p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Prompt de Imagem (Capa / Fundo)
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      copyText(kit.promptImagem, "Prompt de imagem")
                    }
                    className="h-7 text-xs"
                  >
                    <ClipboardCopy className="w-3.5 h-3.5 mr-1.5" />
                    Copiar Imagem
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {kit.promptImagem}
                </p>
              </div>

              {/* Dicas de Design */}
              {kit.dicasDesign.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Dicas de Design & Legibilidade
                  </span>
                  <ul className="space-y-1">
                    {kit.dicasDesign.map((dica, idx) => (
                      <li
                        key={idx}
                        className="text-xs text-muted-foreground flex gap-2"
                      >
                        <span className="text-primary font-bold">•</span>
                        {dica}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
