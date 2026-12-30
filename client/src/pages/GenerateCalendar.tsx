import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowLeft,
  Calendar as CalendarIcon,
  Check,
  CheckCircle2,
  Loader2,
  Pencil,
  RotateCcw,
  Sparkles,
  Trash2,
} from "lucide-react";
import {
  brDateToIso,
  classifyDiretriz,
  formatos as allFormatos,
  isoDateToBr,
  objetivos,
  pilares,
  statusOptions,
  type CalendarEventInput,
  type EventStatus,
  type Formato,
} from "@/lib/calendarData";
import {
  WEEKDAY_OPTIONS,
  computeTargetDates,
  suggestNextEmptyMonth,
  type ConflictStrategy,
} from "@shared/calendarGeneration";
import {
  requestCalendarGeneration,
  useBulkCreateEvents,
  useEvents,
  useGeneratorStatus,
} from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const MONTH_OPTIONS = [
  { value: "01", label: "Janeiro" },
  { value: "02", label: "Fevereiro" },
  { value: "03", label: "Março" },
  { value: "04", label: "Abril" },
  { value: "05", label: "Maio" },
  { value: "06", label: "Junho" },
  { value: "07", label: "Julho" },
  { value: "08", label: "Agosto" },
  { value: "09", label: "Setembro" },
  { value: "10", label: "Outubro" },
  { value: "11", label: "Novembro" },
  { value: "12", label: "Dezembro" },
] as const;

type Step = "config" | "loading" | "review";

interface DraftItem {
  tempId: string;
  selected: boolean;
  event: CalendarEventInput;
}

const LOADING_MESSAGES = [
  "Lendo histórico recente para evitar temas repetidos...",
  "Consultando diretriz 70/20/10, efemérides espíritas e recursos do app...",
  "Gerando hooks A/B, legendas completas e briefs visuais com DeepSeek...",
  "Validando datas, formatos e schema editorial...",
];

export default function GenerateCalendar() {
  const [, setLocation] = useLocation();
  const { data: existingEvents = [] } = useEvents();
  const { data: generatorStatus } = useGeneratorStatus();
  const bulkCreate = useBulkCreateEvents();

  const initialQuery = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return {
      month: params.get("month"),
      year: params.get("year"),
    };
  }, []);

  const [step, setStep] = useState<Step>("config");
  const [month, setMonth] = useState<string>(initialQuery.month || "06");
  const [year, setYear] = useState<string>(
    initialQuery.year || String(new Date().getFullYear())
  );
  const [initializedPeriod, setInitializedPeriod] = useState(
    Boolean(initialQuery.month && initialQuery.year)
  );

  // Padrão: Terça, Sexta e Sábado (melhores dias reais da conta)
  const [weekdays, setWeekdays] = useState<number[]>([2, 5, 6]);
  const [selectedFormatos, setSelectedFormatos] = useState<Formato[]>([
    "Carrossel",
    "Post Estático",
    "Reels",
  ]);
  const [valorPct, setValorPct] = useState<number>(70);
  const [autoridadePct, setAutoridadePct] = useState<number>(20);
  const [ofertaPct, setOfertaPct] = useState<number>(10);
  const [conflictStrategy, setConflictStrategy] =
    useState<ConflictStrategy>("skip_occupied");
  const [initialStatus, setInitialStatus] = useState<EventStatus>("Ideia");
  const [contexto, setContexto] = useState<string>("");

  const [loadingMsgIdx, setLoadingMsgIdx] = useState(0);
  const abortControllerRef = useRef<AbortController | null>(null);

  const [drafts, setDrafts] = useState<DraftItem[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [editingDraft, setEditingDraft] = useState<DraftItem | null>(null);

  useEffect(() => {
    if (!initializedPeriod && existingEvents.length > 0) {
      const suggestion = suggestNextEmptyMonth(existingEvents);
      setMonth(suggestion.month);
      setYear(suggestion.year);
      setInitializedPeriod(true);
    }
  }, [existingEvents, initializedPeriod]);

  useEffect(() => {
    if (step !== "loading") return;
    setLoadingMsgIdx(0);
    const interval = setInterval(() => {
      setLoadingMsgIdx(prev => (prev + 1) % LOADING_MESSAGES.length);
    }, 3500);
    return () => clearInterval(interval);
  }, [step]);

  const availableYears = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const years = new Set<string>([
      String(currentYear),
      String(currentYear + 1),
    ]);
    for (const ev of existingEvents) {
      const parts = ev.date.split("/");
      if (parts.length === 3 && parts[2]) years.add(parts[2]);
    }
    return Array.from(years).sort();
  }, [existingEvents]);

  const occupiedDatesSet = useMemo(
    () => new Set(existingEvents.map(e => e.date)),
    [existingEvents]
  );

  const computedDates = useMemo(
    () =>
      computeTargetDates(
        month,
        year,
        weekdays,
        occupiedDatesSet,
        conflictStrategy
      ),
    [month, year, weekdays, occupiedDatesSet, conflictStrategy]
  );

  const diretrizSum = valorPct + autoridadePct + ofertaPct;
  const monthLabel =
    MONTH_OPTIONS.find(m => m.value === month)?.label ?? month;

  const canGenerate =
    computedDates.dates.length > 0 &&
    selectedFormatos.length > 0 &&
    diretrizSum === 100 &&
    (generatorStatus?.configured ?? true);

  function toggleWeekday(day: number) {
    setWeekdays(prev =>
      prev.includes(day)
        ? prev.filter(d => d !== day)
        : [...prev, day].sort((a, b) => a - b)
    );
  }

  function toggleFormato(fmt: Formato) {
    setSelectedFormatos(prev =>
      prev.includes(fmt) ? prev.filter(f => f !== fmt) : [...prev, fmt]
    );
  }

  async function handleGenerate() {
    if (!canGenerate) return;

    const controller = new AbortController();
    abortControllerRef.current = controller;
    setStep("loading");

    try {
      const result = await requestCalendarGeneration(
        {
          month,
          year,
          weekdays,
          diretriz: {
            valor: valorPct,
            autoridade: autoridadePct,
            oferta: ofertaPct,
          },
          formatos: selectedFormatos,
          contexto,
          conflictStrategy,
          initialStatus,
        },
        controller.signal
      );

      setDrafts(
        result.events.map((ev, idx) => ({
          tempId: `draft-${Date.now()}-${idx}`,
          selected: true,
          event: ev,
        }))
      );
      setWarnings(result.warnings ?? []);
      setStep("review");
      toast.success(
        `${result.events.length} postagens geradas para revisão!`
      );
    } catch (error) {
      if (controller.signal.aborted) {
        toast.info("Geração cancelada.");
        setStep("config");
        return;
      }
      toast.error(
        error instanceof Error ? error.message : "Erro ao gerar calendário"
      );
      setStep("config");
    } finally {
      abortControllerRef.current = null;
    }
  }

  function handleCancelGeneration() {
    abortControllerRef.current?.abort();
  }

  const selectedDrafts = useMemo(
    () => drafts.filter(d => d.selected),
    [drafts]
  );

  const previewSummary = useMemo(() => {
    const total = selectedDrafts.length;
    let valor = 0;
    let autoridade = 0;
    let oferta = 0;
    for (const item of selectedDrafts) {
      const cat = classifyDiretriz(item.event.pilar);
      if (cat === "valor") valor++;
      else if (cat === "autoridade") autoridade++;
      else oferta++;
    }
    const pct = (n: number) => (total > 0 ? Math.round((n / total) * 100) : 0);
    return {
      total,
      valorPct: pct(valor),
      autoridadePct: pct(autoridade),
      ofertaPct: pct(oferta),
    };
  }, [selectedDrafts]);

  async function handleConfirmImport() {
    if (selectedDrafts.length === 0) {
      toast.error("Selecione pelo menos uma postagem para importar.");
      return;
    }
    try {
      const result = await bulkCreate.mutateAsync(
        selectedDrafts.map(d => d.event)
      );
      toast.success(
        `${result.count} postagens adicionadas ao calendário de ${monthLabel}/${year}!`
      );
      setLocation(`/?month=${month}&year=${year}`);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Erro ao importar postagens"
      );
    }
  }

  function handleToggleSelectAll() {
    const allSelected = drafts.every(d => d.selected);
    setDrafts(prev => prev.map(d => ({ ...d, selected: !allSelected })));
  }

  function handleRemoveDraft(tempId: string) {
    setDrafts(prev => prev.filter(d => d.tempId !== tempId));
  }

  function handleSaveDraftEdit(updated: DraftItem) {
    setDrafts(prev =>
      prev.map(d => (d.tempId === updated.tempId ? updated : d))
    );
    setEditingDraft(null);
    toast.success("Postagem ajustada na prévia.");
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/60 bg-card/60 backdrop-blur-sm sticky top-0 z-20">
        <div className="container py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setLocation("/")}
            >
              <ArrowLeft className="w-4 h-4 mr-1" />
              Voltar ao Calendário
            </Button>
            <div className="h-5 w-px bg-border hidden sm:block" />
            <h1 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />
              Gerar Calendário Editorial
            </h1>
          </div>

          {generatorStatus && (
            <Badge
              variant={generatorStatus.configured ? "secondary" : "destructive"}
              className="text-xs"
            >
              {generatorStatus.configured
                ? `${generatorStatus.provider} · ${generatorStatus.model}`
                : "API Key não configurada (.env)"}
            </Badge>
          )}
        </div>
      </header>

      <main className="container py-8 max-w-5xl space-y-8">
        {/* Stepper */}
        <div className="flex items-center justify-center gap-2 sm:gap-4 text-sm">
          {[
            { id: "config", num: 1, label: "Configurar" },
            { id: "loading", num: 2, label: "Gerar" },
            { id: "review", num: 3, label: "Revisar e Importar" },
          ].map((s, idx) => {
            const active = step === s.id;
            const completed =
              (s.id === "config" && step !== "config") ||
              (s.id === "loading" && step === "review");
            return (
              <div key={s.id} className="flex items-center gap-2">
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold border ${
                    completed
                      ? "bg-primary text-primary-foreground border-primary"
                      : active
                        ? "bg-primary/15 text-primary border-primary"
                        : "bg-muted text-muted-foreground border-border"
                  }`}
                >
                  {completed ? <Check className="w-4 h-4" /> : s.num}
                </div>
                <span
                  className={
                    active || completed
                      ? "font-semibold text-foreground"
                      : "text-muted-foreground"
                  }
                >
                  {s.label}
                </span>
                {idx < 2 && (
                  <div className="w-6 sm:w-12 h-px bg-border mx-1" />
                )}
              </div>
            );
          })}
        </div>

        {/* ETAPA 1: CONFIGURAÇÃO */}
        {step === "config" && (
          <div className="space-y-6">
            {generatorStatus && !generatorStatus.configured && (
              <Card className="p-4 border-destructive/40 bg-destructive/5 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
                <div className="text-sm">
                  <p className="font-semibold text-destructive">
                    Chave da API DeepSeek não encontrada
                  </p>
                  <p className="text-muted-foreground">
                    Configure <code>DEEPSEEK_API_KEY</code> no arquivo{" "}
                    <code>.env</code> na raiz do projeto e reinicie o servidor.
                  </p>
                </div>
              </Card>
            )}

            <Card className="glass-card p-6 space-y-6">
              {/* Período */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-semibold">Mês e Ano</label>
                  <div className="grid grid-cols-2 gap-3">
                    <Select value={month} onValueChange={setMonth}>
                      <SelectTrigger>
                        <SelectValue placeholder="Mês" />
                      </SelectTrigger>
                      <SelectContent>
                        {MONTH_OPTIONS.map(m => (
                          <SelectItem key={m.value} value={m.value}>
                            {m.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    <Select value={year} onValueChange={setYear}>
                      <SelectTrigger>
                        <SelectValue placeholder="Ano" />
                      </SelectTrigger>
                      <SelectContent>
                        {availableYears.map(y => (
                          <SelectItem key={y} value={y}>
                            {y}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold">
                    Status inicial das postagens
                  </label>
                  <Select
                    value={initialStatus}
                    onValueChange={v => setInitialStatus(v as EventStatus)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {statusOptions.map(s => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Dias da semana */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-sm font-semibold">
                    Cadência (Dias da semana)
                  </label>
                  <span className="text-xs text-muted-foreground">
                    Melhores horários reais: Sáb 15h · Ter 18h · Sex 18h · Seg 18h
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {WEEKDAY_OPTIONS.map(day => {
                    const active = weekdays.includes(day.value);
                    return (
                      <button
                        key={day.value}
                        type="button"
                        onClick={() => toggleWeekday(day.value)}
                        className={`px-3.5 py-2 rounded-lg text-sm font-medium border transition-colors ${
                          active
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-background text-muted-foreground border-border hover:bg-accent"
                        }`}
                      >
                        {day.short}
                      </button>
                    );
                  })}
                </div>

                {/* Resumo dinâmico de datas */}
                <div className="rounded-lg bg-muted/50 border border-border/60 p-3 text-sm flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CalendarIcon className="w-4 h-4 text-primary" />
                    <span>
                      <strong>{computedDates.dates.length}</strong> data(s)
                      serão geradas em{" "}
                      <strong>
                        {monthLabel}/{year}
                      </strong>
                    </span>
                  </div>
                  {computedDates.skippedDates.length > 0 && (
                    <span className="text-xs text-amber-800">
                      {computedDates.skippedDates.length} data(s) já ocupada(s)
                      serão puladas
                    </span>
                  )}
                  {computedDates.conflictingDates.length > 0 && (
                    <span className="text-xs text-amber-800">
                      {computedDates.conflictingDates.length} data(s) já possuem
                      postagem (múltiplos no mesmo dia)
                    </span>
                  )}
                </div>
              </div>

              {/* Conflitos */}
              <div className="space-y-2">
                <label className="text-sm font-semibold">
                  Se já houver postagens neste mês
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setConflictStrategy("skip_occupied")}
                    className={`p-3 rounded-lg border text-left text-sm transition-colors ${
                      conflictStrategy === "skip_occupied"
                        ? "border-primary bg-primary/10"
                        : "border-border hover:bg-accent/50"
                    }`}
                  >
                    <p className="font-semibold">Pular datas já ocupadas</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Recomendado — evita dois posts no mesmo dia.
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConflictStrategy("allow_multiple")}
                    className={`p-3 rounded-lg border text-left text-sm transition-colors ${
                      conflictStrategy === "allow_multiple"
                        ? "border-primary bg-primary/10"
                        : "border-border hover:bg-accent/50"
                    }`}
                  >
                    <p className="font-semibold">
                      Permitir múltiplos posts no mesmo dia
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Gera em todas as datas da cadência, marcando conflitos na
                      prévia.
                    </p>
                  </button>
                </div>
              </div>

              {/* Formatos */}
              <div className="space-y-2">
                <label className="text-sm font-semibold">
                  Formatos permitidos
                </label>
                <div className="flex flex-wrap gap-2">
                  {allFormatos.map(fmt => {
                    const active = selectedFormatos.includes(fmt);
                    return (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => toggleFormato(fmt)}
                        className={`px-3.5 py-2 rounded-lg text-sm font-medium border transition-colors ${
                          active
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-background text-muted-foreground border-border hover:bg-accent"
                        }`}
                      >
                        {fmt}
                      </button>
                    );
                  })}
                </div>
                <p className="text-xs text-muted-foreground">
                  Conforme dados da conta, Carrossel é priorizado para
                  salvamentos e Reels ficam limitados a 2–3 no mês.
                </p>
              </div>

              {/* Diretriz 70/20/10 */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-semibold">
                    Diretriz de Conteúdo (Valor / Autoridade / Oferta)
                  </label>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setValorPct(70);
                      setAutoridadePct(20);
                      setOfertaPct(10);
                    }}
                    className="h-7 text-xs"
                  >
                    <RotateCcw className="w-3 h-3 mr-1" />
                    Restaurar 70/20/10
                  </Button>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <span className="text-xs text-muted-foreground block mb-1">
                      Valor (%)
                    </span>
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      value={valorPct}
                      onChange={e => setValorPct(Number(e.target.value) || 0)}
                    />
                  </div>
                  <div>
                    <span className="text-xs text-muted-foreground block mb-1">
                      Autoridade (%)
                    </span>
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      value={autoridadePct}
                      onChange={e =>
                        setAutoridadePct(Number(e.target.value) || 0)
                      }
                    />
                  </div>
                  <div>
                    <span className="text-xs text-muted-foreground block mb-1">
                      Oferta / App (%)
                    </span>
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      value={ofertaPct}
                      onChange={e => setOfertaPct(Number(e.target.value) || 0)}
                    />
                  </div>
                </div>
                {diretrizSum !== 100 && (
                  <p className="text-xs text-destructive font-medium">
                    A soma atual é {diretrizSum}%. Ajuste para totalizar 100%.
                  </p>
                )}
              </div>

              {/* Contexto livre */}
              <div className="space-y-2">
                <label className="text-sm font-semibold">
                  Contexto adicional do mês (opcional)
                </label>
                <Textarea
                  rows={3}
                  value={contexto}
                  onChange={e => setContexto(e.target.value)}
                  placeholder="Ex.: Destacar novo curso no app, focar em efeméride específica, evitar tema X ou incluir campanha do mês..."
                />
                <p className="text-xs text-muted-foreground">
                  O histórico recente já é enviado automaticamente para evitar
                  temas repetidos, assim como as efemérides espíritas e recursos
                  do app.
                </p>
              </div>

              {/* Botão gerar */}
              <div className="pt-2 flex items-center justify-end gap-3 border-t border-border/60">
                <Button variant="outline" onClick={() => setLocation("/")}>
                  Cancelar
                </Button>
                <Button
                  size="lg"
                  disabled={!canGenerate}
                  onClick={handleGenerate}
                >
                  <Sparkles className="w-4 h-4 mr-2" />
                  Gerar {computedDates.dates.length} postagens para{" "}
                  {monthLabel}/{year}
                </Button>
              </div>
            </Card>
          </div>
        )}

        {/* ETAPA 2: CARREGANDO */}
        {step === "loading" && (
          <Card className="glass-card p-10 text-center space-y-6">
            <Loader2 className="w-10 h-10 text-primary animate-spin mx-auto" />
            <div className="space-y-2 max-w-md mx-auto">
              <h2 className="text-2xl font-bold">
                Montando o calendário de {monthLabel}/{year}
              </h2>
              <p className="text-sm text-muted-foreground">
                {LOADING_MESSAGES[loadingMsgIdx]}
              </p>
              <p className="text-xs text-muted-foreground pt-2">
                Isso costuma levar entre 15 e 35 segundos para{" "}
                {computedDates.dates.length} postagens completas.
              </p>
            </div>
            <Button variant="outline" onClick={handleCancelGeneration}>
              Cancelar geração
            </Button>
          </Card>
        )}

        {/* ETAPA 3: REVISÃO EM STAGING */}
        {step === "review" && (
          <div className="space-y-6">
            {warnings.length > 0 && (
              <Card className="p-4 border-amber-300 bg-amber-50/70 space-y-1">
                {warnings.map((w, i) => (
                  <p
                    key={i}
                    className="text-xs text-amber-900 flex items-center gap-2"
                  >
                    <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                    {w}
                  </p>
                ))}
              </Card>
            )}

            {/* Resumo e ações do staging */}
            <Card className="glass-card p-5 space-y-4 sticky top-20 z-10 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold">
                    Prévia — {monthLabel}/{year}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {selectedDrafts.length} de {drafts.length} postagens
                    selecionadas para importação (nada foi salvo ainda)
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleToggleSelectAll}
                  >
                    {drafts.every(d => d.selected)
                      ? "Desmarcar todas"
                      : "Selecionar todas"}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setStep("config")}
                  >
                    Voltar e ajustar
                  </Button>
                  <Button
                    size="sm"
                    disabled={
                      selectedDrafts.length === 0 || bulkCreate.isPending
                    }
                    onClick={handleConfirmImport}
                  >
                    <CheckCircle2 className="w-4 h-4 mr-1.5" />
                    {bulkCreate.isPending
                      ? "Salvando..."
                      : `Adicionar ${selectedDrafts.length} ao calendário`}
                  </Button>
                </div>
              </div>

              {/* Barra 70/20/10 da prévia */}
              <div className="pt-2 border-t border-border/60">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-1.5">
                  <span className="font-semibold">
                    Distribuição da prévia selecionada
                  </span>
                  <div className="flex flex-wrap gap-3 text-muted-foreground">
                    <span>
                      Valor: <strong>{previewSummary.valorPct}%</strong> (meta{" "}
                      {valorPct}%)
                    </span>
                    <span>
                      Autoridade:{" "}
                      <strong>{previewSummary.autoridadePct}%</strong> (meta{" "}
                      {autoridadePct}%)
                    </span>
                    <span>
                      Oferta: <strong>{previewSummary.ofertaPct}%</strong> (meta{" "}
                      {ofertaPct}%)
                    </span>
                  </div>
                </div>
                <div className="h-2 w-full rounded-full bg-muted overflow-hidden flex">
                  <div
                    className="bg-primary transition-all"
                    style={{ width: `${previewSummary.valorPct}%` }}
                  />
                  <div
                    className="bg-secondary transition-all"
                    style={{ width: `${previewSummary.autoridadePct}%` }}
                  />
                  <div
                    className="bg-amber-500 transition-all"
                    style={{ width: `${previewSummary.ofertaPct}%` }}
                  />
                </div>
              </div>
            </Card>

            {/* Lista de cards em staging */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {drafts.map(item => {
                const hasConflict = occupiedDatesSet.has(item.event.date);
                return (
                  <Card
                    key={item.tempId}
                    className={`glass-card p-5 space-y-3 transition-opacity ${
                      item.selected ? "opacity-100" : "opacity-55"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <label className="flex items-start gap-2.5 cursor-pointer flex-1 min-w-0">
                        <input
                          type="checkbox"
                          checked={item.selected}
                          onChange={() =>
                            setDrafts(prev =>
                              prev.map(d =>
                                d.tempId === item.tempId
                                  ? { ...d, selected: !d.selected }
                                  : d
                              )
                            )
                          }
                          className="w-4 h-4 mt-1 rounded border-border accent-primary flex-shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-semibold text-muted-foreground">
                              {item.event.date}
                            </span>
                            {hasConflict && (
                              <Badge
                                variant="outline"
                                className="text-[10px] border-amber-400 text-amber-800 bg-amber-50"
                              >
                                Data já ocupada
                              </Badge>
                            )}
                          </div>
                          <h3 className="font-bold text-base mt-0.5 leading-snug">
                            {item.event.hookA}
                          </h3>
                        </div>
                      </label>

                      <div className="flex items-center gap-1 flex-shrink-0">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setEditingDraft(item)}
                          title="Editar na prévia"
                        >
                          <Pencil className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:text-destructive"
                          onClick={() => handleRemoveDraft(item.tempId)}
                          title="Remover da prévia"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant="secondary">{item.event.formato}</Badge>
                      <Badge variant="outline">{item.event.pilar}</Badge>
                      <Badge variant="outline">{item.event.objetivo}</Badge>
                    </div>

                    <p className="text-xs text-muted-foreground">
                      <strong>Hook B:</strong> {item.event.hookB}
                    </p>

                    <p className="text-sm text-muted-foreground line-clamp-3 whitespace-pre-line">
                      {item.event.descricao}
                    </p>

                    <div className="text-xs text-muted-foreground pt-2 border-t border-border/50 space-y-1">
                      <p>
                        <strong>CTA:</strong> {item.event.cta}
                      </p>
                      <p>
                        <strong>Métrica:</strong> {item.event.metrica}
                      </p>
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* Modal de edição inline do item na prévia */}
      {editingDraft && (
        <DraftEditModal
          draft={editingDraft}
          onClose={() => setEditingDraft(null)}
          onSave={handleSaveDraftEdit}
        />
      )}
    </div>
  );
}

function DraftEditModal({
  draft,
  onClose,
  onSave,
}: {
  draft: DraftItem;
  onClose: () => void;
  onSave: (updated: DraftItem) => void;
}) {
  const [dateIso, setDateIso] = useState(brDateToIso(draft.event.date));
  const [formato, setFormato] = useState<Formato>(draft.event.formato);
  const [pilar, setPilar] = useState(draft.event.pilar);
  const [objetivo, setObjetivo] = useState(draft.event.objetivo);
  const [status, setStatus] = useState<EventStatus>(draft.event.status);
  const [hookA, setHookA] = useState(draft.event.hookA);
  const [hookB, setHookB] = useState(draft.event.hookB);
  const [descricao, setDescricao] = useState(draft.event.descricao);
  const [cta, setCta] = useState(draft.event.cta);
  const [briefText, setBriefText] = useState(draft.event.brief.join("\n"));
  const [metrica, setMetrica] = useState(draft.event.metrica);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!dateIso || !hookA.trim() || !descricao.trim()) {
      toast.error("Preencha data, Hook A e descrição.");
      return;
    }
    onSave({
      ...draft,
      event: {
        ...draft.event,
        date: isoDateToBr(dateIso),
        formato,
        pilar,
        objetivo,
        status,
        hookA: hookA.trim(),
        hookB: hookB.trim() || hookA.trim(),
        descricao: descricao.trim(),
        cta: cta.trim(),
        brief: briefText
          .split("\n")
          .map(s => s.trim())
          .filter(Boolean),
        metrica: metrica.trim() || "Salvamentos",
      },
    });
  }

  return (
    <Dialog open onOpenChange={open => !open && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar Postagem na Prévia</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium block mb-1">Data</label>
              <Input
                type="date"
                value={dateIso}
                onChange={e => setDateIso(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm font-medium block mb-1">Status</label>
              <Select
                value={status}
                onValueChange={v => setStatus(v as EventStatus)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {statusOptions.map(s => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="text-sm font-medium block mb-1">Pilar</label>
              <Select
                value={pilar}
                onValueChange={v =>
                  setPilar(v as CalendarEventInput["pilar"])
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {pilares.map(p => (
                    <SelectItem key={p} value={p}>
                      {p}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium block mb-1">Formato</label>
              <Select
                value={formato}
                onValueChange={v => setFormato(v as Formato)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {allFormatos.map(f => (
                    <SelectItem key={f} value={f}>
                      {f}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium block mb-1">Objetivo</label>
              <Select
                value={objetivo}
                onValueChange={v =>
                  setObjetivo(v as CalendarEventInput["objetivo"])
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {objetivos.map(o => (
                    <SelectItem key={o} value={o}>
                      {o}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <label className="text-sm font-medium block mb-1">Hook A</label>
            <Input value={hookA} onChange={e => setHookA(e.target.value)} />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">Hook B</label>
            <Input value={hookB} onChange={e => setHookB(e.target.value)} />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">
              Descrição / Legenda
            </label>
            <Textarea
              rows={5}
              value={descricao}
              onChange={e => setDescricao(e.target.value)}
            />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">CTA</label>
            <Input value={cta} onChange={e => setCta(e.target.value)} />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">
              Brief Visual (um por linha)
            </label>
            <Textarea
              rows={3}
              value={briefText}
              onChange={e => setBriefText(e.target.value)}
            />
          </div>
          <div>
            <label className="text-sm font-medium block mb-1">
              Métrica-chave
            </label>
            <Input value={metrica} onChange={e => setMetrica(e.target.value)} />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit">Aplicar na Prévia</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
