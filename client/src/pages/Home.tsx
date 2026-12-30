import { useState, useMemo } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";
import {
  classifyDiretriz,
  compareEventDates,
  formatos,
  objetivos,
  pilares,
  responsaveis,
  statusOptions,
} from "@/lib/calendarData";
import { useBulkDeleteEvents, useEvents } from "@/lib/api";
import CalendarCard from "@/components/CalendarCard";
import EventFormDialog from "@/components/EventFormDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import {
  AlertCircle,
  ArrowUpDown,
  CheckSquare,
  RefreshCw,
  Search,
  Sparkles,
  Square,
  Trash2,
  X,
} from "lucide-react";

const monthOptions = [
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

function parseMonthYear(date: string) {
  const parts = date.split("/");
  if (parts.length !== 3) return null;
  const month = parts[1];
  const year = parts[2];
  if (!month || !year) return null;
  return { month, year };
}

export default function Home() {
  const [, setLocation] = useLocation();
  const initialParams = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return {
      month: params.get("month") || "all",
      year: params.get("year") || "all",
    };
  }, []);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPilares, setSelectedPilares] = useState<string[]>([]);
  const [selectedFormatos, setSelectedFormatos] = useState<string[]>([]);
  const [selectedObjetivos, setSelectedObjetivos] = useState<string[]>([]);
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);
  const [selectedResponsaveis, setSelectedResponsaveis] = useState<string[]>(
    []
  );
  const [selectedMonth, setSelectedMonth] = useState<string>(
    initialParams.month
  );
  const [selectedYear, setSelectedYear] = useState<string>(initialParams.year);
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const { data: events = [], isLoading, isError, error, refetch } = useEvents();
  const bulkDeleteEvents = useBulkDeleteEvents();

  const availableYears = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const years = new Set<string>([
      String(currentYear),
      String(currentYear + 1),
    ]);
    for (const event of events) {
      const monthYear = parseMonthYear(event.date);
      if (monthYear?.year) years.add(monthYear.year);
    }
    return Array.from(years).sort();
  }, [events]);

  const filteredEvents = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return events
      .filter(event => {
        const monthYear = parseMonthYear(event.date);
        const monthMatch =
          selectedMonth === "all" || monthYear?.month === selectedMonth;
        const yearMatch =
          selectedYear === "all" || monthYear?.year === selectedYear;

        const pilarMatch =
          selectedPilares.length === 0 || selectedPilares.includes(event.pilar);
        const formatoMatch =
          selectedFormatos.length === 0 ||
          selectedFormatos.includes(event.formato);
        const objetivoMatch =
          selectedObjetivos.length === 0 ||
          selectedObjetivos.includes(event.objetivo);
        const statusMatch =
          selectedStatuses.length === 0 ||
          selectedStatuses.includes(event.status);
        const responsavelMatch =
          selectedResponsaveis.length === 0 ||
          event.responsavel.some(r => selectedResponsaveis.includes(r));

        const searchMatch =
          normalizedQuery.length === 0 ||
          [
            event.hookA,
            event.hookB,
            event.descricao,
            event.cta,
            event.metrica,
            event.date,
          ].some(field => field.toLowerCase().includes(normalizedQuery));

        return (
          monthMatch &&
          yearMatch &&
          pilarMatch &&
          formatoMatch &&
          objetivoMatch &&
          statusMatch &&
          responsavelMatch &&
          searchMatch
        );
      })
      .sort((a, b) => {
        const diff = compareEventDates(a.date, b.date);
        return sortOrder === "asc" ? diff : -diff;
      });
  }, [
    events,
    searchQuery,
    selectedMonth,
    selectedYear,
    selectedPilares,
    selectedFormatos,
    selectedObjetivos,
    selectedStatuses,
    selectedResponsaveis,
    sortOrder,
  ]);

  const summary = useMemo(() => {
    const total = filteredEvents.length;
    let valor = 0;
    let autoridade = 0;
    let oferta = 0;
    let publicados = 0;
    let programados = 0;
    let pendentes = 0;

    for (const event of filteredEvents) {
      const cat = classifyDiretriz(event.pilar);
      if (cat === "valor") valor++;
      else if (cat === "autoridade") autoridade++;
      else oferta++;

      if (event.status === "Publicado") publicados++;
      else if (event.status === "Programado") programados++;
      else pendentes++;
    }

    const pct = (n: number) => (total > 0 ? Math.round((n / total) * 100) : 0);

    return {
      total,
      publicados,
      programados,
      pendentes,
      valorPct: pct(valor),
      autoridadePct: pct(autoridade),
      ofertaPct: pct(oferta),
    };
  }, [filteredEvents]);

  const toggleFilter = (
    value: string,
    state: string[],
    setState: (s: string[]) => void
  ) => {
    setState(
      state.includes(value) ? state.filter(v => v !== value) : [...state, value]
    );
  };

  const clearFilters = () => {
    setSearchQuery("");
    setSelectedPilares([]);
    setSelectedFormatos([]);
    setSelectedObjetivos([]);
    setSelectedStatuses([]);
    setSelectedResponsaveis([]);
    setSelectedMonth("all");
    setSelectedYear("all");
  };

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    selectedPilares.length > 0 ||
    selectedFormatos.length > 0 ||
    selectedObjetivos.length > 0 ||
    selectedStatuses.length > 0 ||
    selectedResponsaveis.length > 0 ||
    selectedMonth !== "all" ||
    selectedYear !== "all";

  const visibleSelectedIds = useMemo(
    () => filteredEvents.filter(e => selectedIds.has(e.id)).map(e => e.id),
    [filteredEvents, selectedIds]
  );

  const allVisibleSelected =
    filteredEvents.length > 0 &&
    visibleSelectedIds.length === filteredEvents.length;

  const toggleSelectEvent = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      setSelectedIds(prev => {
        const next = new Set(prev);
        for (const e of filteredEvents) next.delete(e.id);
        return next;
      });
    } else {
      setSelectedIds(prev => {
        const next = new Set(prev);
        for (const e of filteredEvents) next.add(e.id);
        return next;
      });
    }
  };

  const handleBulkDelete = async () => {
    if (visibleSelectedIds.length === 0) return;
    try {
      const res = await bulkDeleteEvents.mutateAsync(visibleSelectedIds);
      setSelectedIds(prev => {
        const next = new Set(prev);
        for (const id of visibleSelectedIds) next.delete(id);
        return next;
      });
      toast.success(
        `${res.deletedCount} ${res.deletedCount === 1 ? "postagem excluída" : "postagens excluídas"}.`
      );
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Erro ao excluir postagens selecionadas"
      );
    }
  };

  return (
    <div className="min-h-screen bg-background smooth-scroll">
      {/* Hero Section */}
      <section className="relative pt-10 pb-6 md:pt-14 md:pb-8 overflow-hidden">
        <div className="container relative z-10">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div className="max-w-2xl">
              <h1 className="text-4xl md:text-5xl font-bold mb-3">
                Calendário
                <br />
                <span className="text-gradient">Saber Espírita</span>
              </h1>
              <p className="text-base md:text-lg text-muted-foreground">
                Planejamento estratégico de conteúdo para o Instagram da
                Comunidade Saber Espírita
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
              <Button
                variant="outline"
                onClick={() => {
                  const params = new URLSearchParams();
                  if (selectedMonth !== "all") params.set("month", selectedMonth);
                  if (selectedYear !== "all") params.set("year", selectedYear);
                  const qs = params.toString();
                  setLocation(qs ? `/gerar?${qs}` : "/gerar");
                }}
              >
                <Sparkles className="w-4 h-4 mr-1.5 text-primary" />
                Gerar Calendário
              </Button>
              <EventFormDialog mode="create" />
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="pt-4 pb-12 md:pt-6 md:pb-16">
        <div className="container">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            {/* Sidebar de Filtros */}
            <aside className="lg:col-span-1">
              <div className="sticky top-8 space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold">Filtros</h2>
                  {hasActiveFilters && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={clearFilters}
                      className="text-primary hover:bg-accent h-8 px-2"
                    >
                      <X className="w-4 h-4 mr-1" />
                      Limpar tudo
                    </Button>
                  )}
                </div>

                {/* Busca textual */}
                <div className="relative">
                  <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="Buscar por tema, hook, legenda..."
                    className="pl-9"
                  />
                </div>

                {/* Filtro por Mês/Ano */}
                <div>
                  <h3 className="text-sm font-semibold mb-3">Mês / Ano</h3>
                  <div className="grid grid-cols-2 gap-2">
                    <Select
                      value={selectedMonth}
                      onValueChange={setSelectedMonth}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Mês" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todos</SelectItem>
                        {monthOptions.map(month => (
                          <SelectItem key={month.value} value={month.value}>
                            {month.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    <Select
                      value={selectedYear}
                      onValueChange={setSelectedYear}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Ano" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Todos</SelectItem>
                        {availableYears.map(year => (
                          <SelectItem key={year} value={year}>
                            {year}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Filtro por Status */}
                <div>
                  <h3 className="text-sm font-semibold mb-3">Status</h3>
                  <div className="space-y-2">
                    {statusOptions.map(status => (
                      <label
                        key={status}
                        className="flex items-center gap-2 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={selectedStatuses.includes(status)}
                          onChange={() =>
                            toggleFilter(
                              status,
                              selectedStatuses,
                              setSelectedStatuses
                            )
                          }
                          className="w-4 h-4 rounded border-border accent-primary"
                        />
                        <span className="text-sm text-muted-foreground">
                          {status}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Filtro por Pilar */}
                <div>
                  <h3 className="text-sm font-semibold mb-3">
                    Pilar de Conteúdo
                  </h3>
                  <div className="space-y-2">
                    {pilares.map(pilar => (
                      <label
                        key={pilar}
                        className="flex items-center gap-2 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={selectedPilares.includes(pilar)}
                          onChange={() =>
                            toggleFilter(
                              pilar,
                              selectedPilares,
                              setSelectedPilares
                            )
                          }
                          className="w-4 h-4 rounded border-border accent-primary"
                        />
                        <span className="text-sm text-muted-foreground">
                          {pilar}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Filtro por Formato */}
                <div>
                  <h3 className="text-sm font-semibold mb-3">Formato</h3>
                  <div className="space-y-2">
                    {formatos.map(formato => (
                      <label
                        key={formato}
                        className="flex items-center gap-2 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={selectedFormatos.includes(formato)}
                          onChange={() =>
                            toggleFilter(
                              formato,
                              selectedFormatos,
                              setSelectedFormatos
                            )
                          }
                          className="w-4 h-4 rounded border-border accent-primary"
                        />
                        <span className="text-sm text-muted-foreground">
                          {formato}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Filtro por Objetivo */}
                <div>
                  <h3 className="text-sm font-semibold mb-3">
                    Objetivo (Funil)
                  </h3>
                  <div className="space-y-2">
                    {objetivos.map(objetivo => (
                      <label
                        key={objetivo}
                        className="flex items-center gap-2 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={selectedObjetivos.includes(objetivo)}
                          onChange={() =>
                            toggleFilter(
                              objetivo,
                              selectedObjetivos,
                              setSelectedObjetivos
                            )
                          }
                          className="w-4 h-4 rounded border-border accent-primary"
                        />
                        <span className="text-sm text-muted-foreground">
                          {objetivo}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Filtro por Responsável */}
                <div>
                  <h3 className="text-sm font-semibold mb-3">Responsável</h3>
                  <div className="space-y-2">
                    {responsaveis.map(resp => (
                      <label
                        key={resp.code}
                        className="flex items-center gap-2 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={selectedResponsaveis.includes(resp.code)}
                          onChange={() =>
                            toggleFilter(
                              resp.code,
                              selectedResponsaveis,
                              setSelectedResponsaveis
                            )
                          }
                          className="w-4 h-4 rounded border-border accent-primary"
                        />
                        <span className="text-sm text-muted-foreground">
                          <span className="font-medium text-foreground">
                            {resp.code}
                          </span>{" "}
                          · {resp.label}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </aside>

            {/* Grid de Cards */}
            <main className="lg:col-span-3 space-y-6">
              {/* Resumo e Diretriz 70/20/10 */}
              {!isLoading && !isError && events.length > 0 && (
                <div className="glass-card rounded-xl p-5 space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div>
                      <p className="text-xs text-muted-foreground">No recorte</p>
                      <p className="text-2xl font-bold">{summary.total}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Publicados</p>
                      <p className="text-2xl font-bold text-primary">
                        {summary.publicados}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">
                        Programados
                      </p>
                      <p className="text-2xl font-bold text-sky-700">
                        {summary.programados}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">
                        Em aberto
                      </p>
                      <p className="text-2xl font-bold text-muted-foreground">
                        {summary.pendentes}
                      </p>
                    </div>
                  </div>

                  {/* Barra 70/20/10 */}
                  <div className="pt-2 border-t border-border/60">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs mb-2">
                      <span className="font-semibold">
                        Diretriz 70/20/10 (recorte atual)
                      </span>
                      <div className="flex flex-wrap gap-3 text-muted-foreground">
                        <span>
                          <span className="inline-block w-2 h-2 rounded-full bg-primary mr-1" />
                          Valor: <strong>{summary.valorPct}%</strong> (meta 70%)
                        </span>
                        <span>
                          <span className="inline-block w-2 h-2 rounded-full bg-secondary mr-1" />
                          Autoridade: <strong>{summary.autoridadePct}%</strong>{" "}
                          (meta 20%)
                        </span>
                        <span>
                          <span className="inline-block w-2 h-2 rounded-full bg-amber-500 mr-1" />
                          Oferta/App: <strong>{summary.ofertaPct}%</strong>{" "}
                          (meta 10%)
                        </span>
                      </div>
                    </div>
                    <div className="h-2 w-full rounded-full bg-muted overflow-hidden flex">
                      <div
                        className="bg-primary transition-all duration-300"
                        style={{ width: `${summary.valorPct}%` }}
                      />
                      <div
                        className="bg-secondary transition-all duration-300"
                        style={{ width: `${summary.autoridadePct}%` }}
                      />
                      <div
                        className="bg-amber-500 transition-all duration-300"
                        style={{ width: `${summary.ofertaPct}%` }}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Barra de resultados, seleção em lote e ordenação */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-muted-foreground">
                  Mostrando{" "}
                  <span className="font-semibold text-foreground">
                    {filteredEvents.length}
                  </span>{" "}
                  de{" "}
                  <span className="font-semibold text-foreground">
                    {events.length}
                  </span>{" "}
                  postagens
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  {filteredEvents.length > 0 && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={toggleSelectAllVisible}
                    >
                      {allVisibleSelected ? (
                        <>
                          <CheckSquare className="w-3.5 h-3.5 mr-1.5 text-primary" />
                          Desmarcar todos
                        </>
                      ) : (
                        <>
                          <Square className="w-3.5 h-3.5 mr-1.5" />
                          Selecionar todos ({filteredEvents.length})
                        </>
                      )}
                    </Button>
                  )}

                  {visibleSelectedIds.length > 0 && (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="destructive"
                          size="sm"
                          disabled={bulkDeleteEvents.isPending}
                        >
                          <Trash2 className="w-3.5 h-3.5 mr-1.5" />
                          Excluir selecionados ({visibleSelectedIds.length})
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>
                            Excluir {visibleSelectedIds.length}{" "}
                            {visibleSelectedIds.length === 1
                              ? "postagem"
                              : "postagens"}
                            ?
                          </AlertDialogTitle>
                          <AlertDialogDescription>
                            Esta ação removerá permanentemente{" "}
                            <strong>
                              {visibleSelectedIds.length}{" "}
                              {visibleSelectedIds.length === 1
                                ? "postagem selecionada"
                                : "postagens selecionadas"}
                            </strong>{" "}
                            do calendário (incluindo eventuais Kits de Produção
                            salvos). Não é possível desfazer.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={handleBulkDelete}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          >
                            {bulkDeleteEvents.isPending
                              ? "Excluindo..."
                              : `Excluir (${visibleSelectedIds.length})`}
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setSortOrder(prev => (prev === "asc" ? "desc" : "asc"))
                    }
                  >
                    <ArrowUpDown className="w-3.5 h-3.5 mr-1.5" />
                    {sortOrder === "asc"
                      ? "Data: crescente"
                      : "Data: decrescente"}
                  </Button>
                </div>
              </div>

              {isLoading ? (
                <div className="flex justify-center py-12">
                  <p className="text-muted-foreground">
                    Carregando postagens...
                  </p>
                </div>
              ) : isError ? (
                <div className="glass-card rounded-xl p-8 text-center space-y-3">
                  <AlertCircle className="w-8 h-8 text-destructive mx-auto" />
                  <p className="font-semibold">
                    Não foi possível carregar as postagens
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {error instanceof Error
                      ? error.message
                      : "Verifique se o servidor local está em execução."}
                  </p>
                  <Button variant="outline" onClick={() => refetch()}>
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Tentar novamente
                  </Button>
                </div>
              ) : filteredEvents.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {filteredEvents.map(event => (
                    <CalendarCard
                      key={event.id}
                      event={event}
                      selected={selectedIds.has(event.id)}
                      onToggleSelect={toggleSelectEvent}
                    />
                  ))}
                </div>
              ) : (
                <div className="glass-card rounded-xl text-center py-12 px-6">
                  <p className="text-muted-foreground mb-4">
                    Nenhuma postagem encontrada com os filtros selecionados.
                  </p>
                  {hasActiveFilters ? (
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {selectedMonth !== "all" && selectedYear !== "all" && (
                        <Button
                          onClick={() =>
                            setLocation(
                              `/gerar?month=${selectedMonth}&year=${selectedYear}`
                            )
                          }
                        >
                          <Sparkles className="w-4 h-4 mr-1.5" />
                          Gerar calendário para{" "}
                          {monthOptions.find(m => m.value === selectedMonth)
                            ?.label ?? selectedMonth}
                          /{selectedYear}
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        onClick={clearFilters}
                        className="hover:bg-accent"
                      >
                        Limpar filtros
                      </Button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <Button
                        variant="outline"
                        onClick={() => setLocation("/gerar")}
                      >
                        <Sparkles className="w-4 h-4 mr-1.5 text-primary" />
                        Gerar Calendário
                      </Button>
                      <EventFormDialog mode="create" />
                    </div>
                  )}
                </div>
              )}
            </main>
          </div>
        </div>
      </section>

      {/* Footer */}
      <section className="py-12 border-t border-border/60">
        <div className="container">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div>
              <h3 className="font-bold mb-2">Saber Espírita</h3>
              <p className="text-sm text-muted-foreground">
                Ecossistema digital de estudo, reflexão, meditação e prece
                fundamentado na Doutrina Espírita.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-3">Distribuição de Tarefas</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                {responsaveis.map(resp => (
                  <li key={resp.code}>
                    <span className="font-semibold">{resp.code}:</span>{" "}
                    {resp.label}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-3">Diretriz 70/20/10</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>
                  <span className="font-semibold">70%</span> Conteúdo de Valor
                </li>
                <li>
                  <span className="font-semibold">20%</span> Prova/Autoridade
                </li>
                <li>
                  <span className="font-semibold">10%</span> Oferta (App)
                </li>
              </ul>
            </div>
          </div>
          <div className="mt-8 pt-8 border-t border-border/60 text-center text-sm text-muted-foreground">
            <p>© 2026 Comunidade Saber Espírita · Calendário de Conteúdo</p>
          </div>
        </div>
      </section>
    </div>
  );
}
