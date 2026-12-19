import { useEffect, useMemo, useState } from "react";
import { PeriodFilter } from "@/components/PeriodFilter";
import { inAcertoPeriod, inJanelaComissao, type AcertoPeriod } from "@/lib/rhAcertoPeriod";
import { formatDateBR, normalizeDateInput, getLocalDateISO } from "@/lib/date";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { HandCoins, Wrench, Loader2, Save, CheckCircle2, History, Plus } from "lucide-react";
import { toast } from "@/lib/notice";
import { useConfirmDialog } from "@/hooks/useConfirmDialog";
import { HistoricoComissoesTab } from "./HistoricoComissoesTab";
import {
  calcularComissao,
  createComissao,
  fetchAgregadosColheitaPorMotorista,
  fetchCtesElegiveisComissao,
  type AgregadoColheitaRow,
  type ColaboradorRH,
  type CteElegivel,
  type Comissao,
} from "@/services/rh";

type TipoComissao = "motorista" | "embarque";
type OperacaoMotorista = "frete" | "colheita";

interface ComissoesTabProps {
  colaboradores: ColaboradorRH[];
  onAdicionar?: (comissoes: Comissao[]) => Promise<void>;
}

const formatBRL = (n: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(n || 0);

/**
 * Aba de Comissões — RH
 *
 * Tipo "Motorista" + Operação "Frete":
 *   Lista CT-es elegíveis (autorizados na SEFAZ, com motorista colaborador-RH
 *   e sem comissão gerada). O usuário define o % e seleciona quais CT-es
 *   geram comissão. Base: contrato vinculado ou, sem contrato, frete do CT-e.
 *
 * Tipo "Por Embarque": desabilitado ("Em manutenção").
 */
export function ComissoesTab({ colaboradores, periodo, onAdicionar }: ComissoesTabProps & { periodo?: AcertoPeriod }) {
  const [tab, setTab] = useState<"gerar" | "historico">("gerar");
  const [tipo, setTipo] = useState<TipoComissao>("motorista");
  const [operacao, setOperacao] = useState<OperacaoMotorista>("frete");
  const [colaboradorId, setColaboradorId] = useState<string>("");
  const [percentual, setPercentual] = useState<string>("5");

  const [ctes, setCtes] = useState<CteElegivel[]>([]);
  const [loadingCtes, setLoadingCtes] = useState(false);
  const [selecionados, setSelecionados] = useState<Set<string>>(new Set());
  const [salvando, setSalvando] = useState(false);
  const { confirm, ConfirmDialog } = useConfirmDialog();

  // Colheita
  const [colheitaInicio, setColheitaInicio] = useState<string>("");
  const [colheitaFim, setColheitaFim] = useState<string>("");
  const [agregados, setAgregados] = useState<AgregadoColheitaRow[]>([]);
  const [loadingAgregados, setLoadingAgregados] = useState(false);
  const [agregadosSelecionados, setAgregadosSelecionados] = useState<Set<string>>(new Set());

  // Colaboradores elegíveis conforme o tipo
  const elegiveis = useMemo(() => {
    if (tipo === "motorista") {
      return colaboradores.filter((c) => c.tipo === "motorista" && c.ativo);
    }
    return colaboradores.filter((c) => c.ativo);
  }, [colaboradores, tipo]);

  // Quando aberto para um único colaborador (janela de movimentação), já seleciona
  useEffect(() => {
    if (elegiveis.length === 1 && colaboradores.length === 1) setColaboradorId(elegiveis[0].id);
  }, [elegiveis, colaboradores.length]);

  // Reset seleção se colaborador atual deixar de ser elegível
  useEffect(() => {
    if (colaboradorId && !elegiveis.some((c) => c.id === colaboradorId)) {
      setColaboradorId("");
    }
  }, [elegiveis, colaboradorId]);

  // Carrega CT-es elegíveis quando combo "Motorista + Frete + colaborador" estiver pronto
  useEffect(() => {
    if (tipo !== "motorista" || operacao !== "frete" || !colaboradorId) {
      setCtes([]);
      setSelecionados(new Set());
      return;
    }
    let cancelled = false;
    (async () => {
      setLoadingCtes(true);
      try {
        const data = await fetchCtesElegiveisComissao(colaboradorId);
        if (!cancelled) {
          setCtes(periodo ? data.filter((c: any) => inJanelaComissao(c.data_emissao, periodo)) : data);
          setSelecionados(new Set());
        }
      } catch (err: any) {
        if (!cancelled) toast.error("Erro ao carregar CT-es: " + err.message);
      } finally {
        if (!cancelled) setLoadingCtes(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [tipo, operacao, colaboradorId, periodo?.inicio, periodo?.fim]);

  // Carrega agregados de colheita (Motorista + Colheita + colaborador)
  useEffect(() => {
    if (tipo !== "motorista" || operacao !== "colheita" || !colaboradorId) {
      setAgregados([]);
      setAgregadosSelecionados(new Set());
      return;
    }
    let cancelled = false;
    (async () => {
      setLoadingAgregados(true);
      try {
        const data = await fetchAgregadosColheitaPorMotorista(
          colaboradorId,
          periodo?.inicio || colheitaInicio || null,
          periodo?.fim || colheitaFim || null
        );
        if (!cancelled) {
          setAgregados(periodo ? data.filter((a) => inAcertoPeriod(a.endDate || a.startDate, periodo)) : data);
          setAgregadosSelecionados(new Set());
        }
      } catch (err: any) {
        if (!cancelled) toast.error("Erro ao carregar colheitas: " + err.message);
      } finally {
        if (!cancelled) setLoadingAgregados(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [tipo, operacao, colaboradorId, colheitaInicio, colheitaFim, periodo?.inicio, periodo?.fim]);

  const pctNum = Math.max(0, Math.min(100, Number(percentual.replace(",", ".")) || 0));
  const ctesElegiveis = ctes.filter((c) => !c.jaComissionado);
  const ctesSelecionados = ctes.filter((c) => selecionados.has(c.id) && !c.jaComissionado);
  const totalBase = ctesSelecionados.reduce((s, c) => s + c.valor_frete, 0);
  const totalComissao = ctesSelecionados.reduce(
    (s, c) => s + calcularComissao(c.valor_frete, pctNum),
    0
  );

  const toggle = (id: string) => {
    const cte = ctes.find((c) => c.id === id);
    if (cte?.jaComissionado) return;
    setSelecionados((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  const toggleAll = () => {
    if (selecionados.size === ctesElegiveis.length) setSelecionados(new Set());
    else setSelecionados(new Set(ctesElegiveis.map((c) => c.id)));
  };

  const handleGerar = async () => {
    if (ctesSelecionados.length === 0) {
      toast.error("Selecione ao menos um CT-e");
      return;
    }
    if (pctNum <= 0) {
      toast.error("Informe um percentual maior que zero");
      return;
    }
    const ok = await confirm({
      title: onAdicionar ? "Adicionar comissões à movimentação" : "Gerar comissões",
      description: `Serão geradas ${ctesSelecionados.length} comissão(ões) com percentual de ${pctNum}%.\n\nBase total: ${formatBRL(
        totalBase
      )}\nTotal de comissões: ${formatBRL(totalComissao)}\n\nOs registros ficarão como “pendente” até serem enviados para a folha.`,
      confirmLabel: onAdicionar ? "Adicionar" : "Gerar",
    });
    if (!ok) return;
    setSalvando(true);
    try {
      let okCount = 0;
      const criadas: Comissao[] = [];
      for (const cte of ctesSelecionados) {
        const criada = await createComissao({
          colaborador_id: colaboradorId,
          tipo: "motorista",
          origem: "cte",
          referencia_id: cte.id,
          valor_base: cte.valor_frete,
          percentual: pctNum,
          valor_calculado: calcularComissao(cte.valor_frete, pctNum),
          data_referencia: normalizeDateInput(cte.data_emissao) || getLocalDateISO(),
          observacoes: `CT-e ${cte.numero ?? "—"}/${cte.serie}`,
        });
        criadas.push(criada);
        okCount++;
      }
      if (onAdicionar) await onAdicionar(criadas);
      else toast.success(`${okCount} comissão(ões) gerada(s) — pendentes para folha`);
      // Recarrega lista (CT-es processados ficam marcados como já comissionados)
      const data = await fetchCtesElegiveisComissao(colaboradorId);
      setCtes(periodo ? data.filter((c) => inJanelaComissao(c.data_emissao, periodo)) : data);
      setSelecionados(new Set());
    } catch (err: any) {
      toast.error("Erro ao gerar comissões: " + err.message);
    } finally {
      setSalvando(false);
    }
  };

  // === Colheita ===
  const agregadosElegiveis = agregados.filter((a) => !a.jaComissionado);
  const agregadosSel = agregados.filter(
    (a) => agregadosSelecionados.has(a.assignmentId) && !a.jaComissionado
  );
  const totalAgregadosBase = agregadosSel.reduce((s, a) => s + a.valorTotal, 0);
  // Colheita: a comissão é o próprio valor da diária calculada (dias × valor diária).
  // Não há percentual aplicável — o motorista recebe exatamente o total apurado no filtro.
  const totalAgregadosComissao = totalAgregadosBase;
  const toggleAgr = (id: string) => {
    const a = agregados.find((x) => x.assignmentId === id);
    if (a?.jaComissionado) return;
    setAgregadosSelecionados((p) => {
      const n = new Set(p);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  };
  const toggleAgrAll = () => {
    if (agregadosSelecionados.size === agregadosElegiveis.length)
      setAgregadosSelecionados(new Set());
    else setAgregadosSelecionados(new Set(agregadosElegiveis.map((a) => a.assignmentId)));
  };

  const handleGerarColheita = async () => {
    if (agregadosSel.length === 0) {
      toast.error("Selecione ao menos uma colheita");
      return;
    }
    const ok = await confirm({
      title: "Gerar comissões",
      description: `Serão geradas ${agregadosSel.length} comissão(ões) de colheita.\n\nValor total (dias × diária): ${formatBRL(
        totalAgregadosComissao
      )}\n\nOs registros ficarão como “pendente” até serem enviados para a folha.`,
      confirmLabel: "Gerar",
    });
    if (!ok) return;
    setSalvando(true);
    try {
      let okCount = 0;
      const criadas: Comissao[] = [];
      for (const a of agregadosSel) {
        const criada = await createComissao({
          colaborador_id: colaboradorId,
          tipo: "motorista",
          origem: "colheita",
          referencia_id: a.assignmentId,
          valor_base: a.valorTotal,
          percentual: null,
          valor_calculado: a.valorTotal,
          data_referencia: a.endDate || a.startDate,
          observacoes: `${a.farmName} · ${a.diasTrabalhados} dia(s) × ${formatBRL(a.valorDiaria)}`,
        });
        criadas.push(criada);
        okCount++;
      }
      if (onAdicionar) await onAdicionar(criadas);
      else toast.success(`${okCount} comissão(ões) de colheita gerada(s) — pendentes para folha`);
      const data = await fetchAgregadosColheitaPorMotorista(
        colaboradorId,
        periodo?.inicio || colheitaInicio || null,
        periodo?.fim || colheitaFim || null
      );
      setAgregados(periodo ? data.filter((a) => inAcertoPeriod(a.endDate || a.startDate, periodo)) : data);
      setAgregadosSelecionados(new Set());
    } catch (err: any) {
      toast.error("Erro ao gerar comissões: " + err.message);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="space-y-4">
      <Tabs value={tab} onValueChange={(v) => setTab(v as "gerar" | "historico")}>
        {!onAdicionar && <TabsList>
          <TabsTrigger value="gerar" className="text-xs gap-1.5">
            <Plus className="h-3.5 w-3.5" /> Gerar
          </TabsTrigger>
          <TabsTrigger value="historico" className="text-xs gap-1.5">
            <History className="h-3.5 w-3.5" /> Histórico
          </TabsTrigger>
        </TabsList>}

        <TabsContent value="historico" className="mt-4">
          <HistoricoComissoesTab colaboradores={colaboradores} />
        </TabsContent>

        <TabsContent value="gerar" className="mt-4">
          <Card>
            <CardContent className="p-4 space-y-4">
              <div className="flex items-center gap-2">
                <HandCoins className="h-4 w-4 text-primary" />
                <div>
                  <h3 className="text-sm font-semibold text-foreground">Comissões</h3>
                  <p className="text-[11px] text-muted-foreground">
                    Gere comissões a partir de CT-es autorizados — ficam pendentes até serem
                    enviadas para a folha.
                  </p>
                </div>
              </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 max-w-4xl">
          {/* Tipo de Comissão */}
          <div className="space-y-1.5">
            <Label className="text-xs">Tipo de Comissão</Label>
            <Select value={tipo} onValueChange={(v) => setTipo(v as TipoComissao)}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="Selecione o tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="motorista">Motorista</SelectItem>
                <SelectItem value="embarque" disabled>
                  <span className="flex items-center gap-2">
                    Por Embarque
                    <Badge
                      variant="outline"
                      className="text-[9px] px-1.5 py-0 gap-1 text-muted-foreground"
                    >
                      <Wrench className="h-2.5 w-2.5" /> Em manutenção
                    </Badge>
                  </span>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Operação */}
          <div className="space-y-1.5">
            <Label className="text-xs">Operação</Label>
            <Select
              value={operacao}
              onValueChange={(v) => setOperacao(v as OperacaoMotorista)}
              disabled={tipo !== "motorista"}
            >
              <SelectTrigger className="h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="frete">Frete (CT-e)</SelectItem>
                <SelectItem value="colheita">Colheita (Diária)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Colaborador */}
          <div className="space-y-1.5">
            <Label className="text-xs">Colaborador</Label>
            <Select value={colaboradorId} onValueChange={setColaboradorId}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue
                  placeholder={
                    elegiveis.length === 0
                      ? tipo === "motorista"
                        ? "Nenhum motorista (RH)"
                        : "Nenhum colaborador disponível"
                      : "Selecione um colaborador"
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {elegiveis.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.full_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Percentual */}
        {tipo === "motorista" && operacao === "frete" && colaboradorId && (
          <div className="grid grid-cols-1 sm:grid-cols-[160px_1fr] gap-3 items-end max-w-4xl">
            <div className="space-y-1.5">
              <Label className="text-xs">Percentual (%)</Label>
              <Input
                type="number"
                inputMode="decimal"
                step="0.5"
                min="0"
                max="100"
                value={percentual}
                onChange={(e) => setPercentual(e.target.value)}
                className="h-9 text-xs"
              />
            </div>
            <p className="text-[11px] text-muted-foreground">
              Cálculo: <span className="font-medium">valor do contrato × percentual; sem contrato, valor do CT-e × percentual</span>. Comissões
              ficam <Badge variant="outline" className="text-[9px] px-1.5 py-0">pendente</Badge>{" "}
              até serem enviadas para a folha.
            </p>
          </div>
        )}

        {/* Lista de CT-es elegíveis */}
        {tipo === "motorista" && operacao === "frete" && colaboradorId && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-foreground">CT-es elegíveis</p>
              {ctesElegiveis.length > 0 && (
                <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={toggleAll}>
                  {selecionados.size === ctesElegiveis.length ? "Limpar" : "Selecionar todos"}
                </Button>
              )}
            </div>

            {loadingCtes ? (
              <div className="flex items-center gap-2 text-xs text-muted-foreground py-6 justify-center">
                <Loader2 className="h-3.5 w-3.5 animate-spin" /> Carregando CT-es...
              </div>
            ) : ctes.length === 0 ? (
              <p className="text-xs text-muted-foreground py-6 text-center border border-dashed border-border rounded-md">
                Nenhum CT-e encontrado para este motorista. Apenas CT-es autorizados pela SEFAZ
                aparecem aqui.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5 max-h-[520px] overflow-auto pr-1">
                {(onAdicionar ? ctesElegiveis : ctes).map((c) => {
                  const checked = selecionados.has(c.id);
                  const comissaoCalc = calcularComissao(c.valor_frete, pctNum);
                  const isDone = c.jaComissionado;
                  return (
                    <label
                      key={c.id}
                      className={`block rounded-md border p-3 text-xs transition-colors ${
                        isDone
                          ? "opacity-60 cursor-not-allowed bg-muted/20 border-border"
                          : "cursor-pointer hover:border-primary/40 hover:shadow-sm border-border"
                      } ${checked && !isDone ? "bg-primary/5 border-primary/40" : "bg-background"}`}
                    >
                      <div className="flex items-start gap-2">
                        <Checkbox
                          checked={checked && !isDone}
                          disabled={isDone}
                          onCheckedChange={() => toggle(c.id)}
                          className="mt-0.5"
                        />
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-mono text-[10px] text-muted-foreground">
                              CT-e {c.numero ?? "—"}/{c.serie}
                              {c.tipo_talao === "servico" && (
                                <span className="ml-1 font-sans not-italic text-[9px] rounded bg-muted px-1 py-0.5">
                                  Serviço
                                </span>
                              )}
                            </p>
                            {isDone && (
                              <Badge variant="secondary" className="text-[9px] px-1.5 py-0 gap-1 shrink-0">
                                <CheckCircle2 className="h-2.5 w-2.5" /> Gerada
                              </Badge>
                            )}
                          </div>
                          <p className="font-medium truncate">{c.motorista_nome}</p>
                          <p className="truncate text-[10px] text-muted-foreground">
                            {c.remetente_nome} → {c.destinatario_nome}
                          </p>
                          {c.data_emissao && (
                            <p className="text-[10px] text-muted-foreground">
                              {formatDateBR(c.data_emissao)}
                            </p>
                          )}
                          <div className="flex items-center justify-between pt-1.5 border-t border-border/60">
                            <div>
                              <p className="text-[9px] uppercase text-muted-foreground tracking-wide">{c.origem_base === "contrato" ? "Valor do contrato" : "Frete do CT-e"}</p>
                              <p className="font-semibold tabular-nums">{formatBRL(c.valor_frete)}</p>
                            </div>
                            {!isDone && (
                              <div className="text-right">
                                <p className="text-[9px] uppercase text-muted-foreground tracking-wide">Comissão</p>
                                <p className="font-semibold text-primary tabular-nums">{formatBRL(comissaoCalc)}</p>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}

            {/* Footer com totais e ação */}
            {selecionados.size > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-md bg-muted/40 border border-border">
                <div className="flex flex-wrap gap-4 text-xs">
                  <div>
                    <span className="text-muted-foreground">Selecionados:</span>{" "}
                    <span className="font-semibold">{selecionados.size}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Base total:</span>{" "}
                    <span className="font-semibold tabular-nums">{formatBRL(totalBase)}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Total comissão ({pctNum}%):</span>{" "}
                    <span className="font-semibold text-primary tabular-nums">
                      {formatBRL(totalComissao)}
                    </span>
                  </div>
                </div>
                <Button size="sm" className="h-8 gap-1.5" onClick={handleGerar} disabled={salvando}>
                  {salvando ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  {onAdicionar ? "Adicionar à movimentação" : "Gerar comissões"}
                </Button>
              </div>
            )}
          </div>
        )}

        {/* === Bloco Colheita === */}
        {tipo === "motorista" && operacao === "colheita" && colaboradorId && (
          <>
            {/* Filtros de período (sem percentual — comissão = valor da diária) */}
            {!periodo && <div className="grid grid-cols-1 sm:grid-cols-[2fr_2fr] gap-3 items-end max-w-4xl">
              <div className="space-y-1.5">
                <Label className="text-xs">Período</Label>
                <PeriodFilter
                  inicio={colheitaInicio}
                  fim={colheitaFim}
                  onChange={(i, f) => { setColheitaInicio(i); setColheitaFim(f); }}
                />
              </div>
              <p className="text-[11px] text-muted-foreground">
                Mesmo cálculo da aba <span className="font-medium">Agregados</span> dos relatórios:
                <span className="font-medium"> dias × diária</span>. A comissão é o próprio valor
                apurado — não se aplica percentual.
              </p>
            </div>}

            {/* Lista de colheitas */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-foreground">Colheitas do motorista</p>
                {agregadosElegiveis.length > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 text-xs"
                    onClick={toggleAgrAll}
                  >
                    {agregadosSelecionados.size === agregadosElegiveis.length
                      ? "Limpar"
                      : "Selecionar todas"}
                  </Button>
                )}
              </div>

              {loadingAgregados ? (
                <div className="flex items-center gap-2 text-xs text-muted-foreground py-6 justify-center">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Carregando colheitas...
                </div>
              ) : agregados.length === 0 ? (
                <p className="text-xs text-muted-foreground py-6 text-center border border-dashed border-border rounded-md">
                  Nenhuma colheita encontrada para este motorista no período selecionado.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5 max-h-[520px] overflow-auto pr-1">
                  {agregados.map((a) => {
                    const checked = agregadosSelecionados.has(a.assignmentId);
                    const isDone = a.jaComissionado;
                    return (
                      <label
                        key={a.assignmentId}
                        className={`block rounded-md border p-3 text-xs transition-colors ${
                          isDone
                            ? "opacity-60 cursor-not-allowed bg-muted/20 border-border"
                            : "cursor-pointer hover:border-primary/40 hover:shadow-sm border-border"
                        } ${checked && !isDone ? "bg-primary/5 border-primary/40" : "bg-background"}`}
                      >
                        <div className="flex items-start gap-2">
                          <Checkbox
                            checked={checked && !isDone}
                            disabled={isDone}
                            onCheckedChange={() => toggleAgr(a.assignmentId)}
                            className="mt-0.5"
                          />
                          <div className="flex-1 min-w-0 space-y-1">
                            <div className="flex items-start justify-between gap-2">
                              <p className="font-medium truncate">{a.farmName}</p>
                              {isDone && (
                                <Badge variant="secondary" className="text-[9px] px-1.5 py-0 gap-1 shrink-0">
                                  <CheckCircle2 className="h-2.5 w-2.5" /> Gerada
                                </Badge>
                              )}
                            </div>
                            <p className="text-[10px] text-muted-foreground truncate">
                              {a.vehiclePlate ? `${a.vehiclePlate} · ` : ""}
                              {formatDateBR(a.startDate)}
                              {a.endDate
                                ? ` → ${formatDateBR(a.endDate)}`
                                : " → atual"}
                            </p>
                            <div className="flex items-center justify-between pt-1.5 border-t border-border/60">
                              <div>
                                <p className="text-[9px] uppercase text-muted-foreground tracking-wide">
                                  Dias × Diária
                                </p>
                                <p className="font-medium tabular-nums">
                                  {a.diasTrabalhados} × {formatBRL(a.valorDiaria)}
                                </p>
                              </div>
                              <div className="text-right">
                                <p className="text-[9px] uppercase text-muted-foreground tracking-wide">Total</p>
                                <p className="font-semibold text-primary tabular-nums">
                                  {formatBRL(a.valorTotal)}
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}

              {agregadosSelecionados.size > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-md bg-muted/40 border border-border">
                  <div className="flex flex-wrap gap-4 text-xs">
                    <div>
                      <span className="text-muted-foreground">Selecionadas:</span>{" "}
                      <span className="font-semibold">{agregadosSelecionados.size}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Total comissão:</span>{" "}
                      <span className="font-semibold text-primary tabular-nums">
                        {formatBRL(totalAgregadosComissao)}
                      </span>
                    </div>
                  </div>
                  <Button
                    size="sm"
                    className="h-8 gap-1.5"
                    onClick={handleGerarColheita}
                    disabled={salvando}
                  >
                    {salvando ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Save className="h-3.5 w-3.5" />
                    )}
                    {onAdicionar ? "Adicionar à movimentação" : "Gerar comissões"}
                  </Button>
                </div>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
        </TabsContent>
      </Tabs>
      {ConfirmDialog}
    </div>
  );
}
