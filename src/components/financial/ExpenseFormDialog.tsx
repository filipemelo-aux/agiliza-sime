import { useState, useEffect, useRef, useMemo } from "react";
import { VehicleSelectGroups } from "@/components/fleet/VehicleSelectGroups";
import { supabase } from "@/integrations/supabase/client";
import { getVehicleKmFloorAtDate, kmFloorMessage } from "@/lib/fleet/vehicleLatestKm";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { PersonSearchInput } from "@/components/freight/PersonSearchInput";
import { PersonCreateDialog } from "@/components/PersonEditDialog";
import { isInformalSupplierAccount } from "@/lib/personSimplified";
import { MaintenanceFields, type MaintenanceItem } from "./MaintenanceFields";
import { toast } from "@/lib/notice";
import { Switch } from "@/components/ui/switch";
import { matchCatalogItem, type CatalogItem } from "@/lib/stock/catalogMatch";
import { Upload, FileText, Trash2, Fuel, Wrench, ChevronDown, ChevronUp, Plus, Minus, FolderTree, CalendarDays, Paperclip, UserPlus, Check, ChevronsUpDown, Printer, Split, Package, Building2 } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { cn } from "@/lib/utils";
import { parseNfeXml, mergeNfeData, type NfeItem, type NfeDuplicata } from "@/lib/nfeXmlParser";
import { maskName, maskSentence, maskCurrency, unmaskCurrency, formatCurrency, maskCNPJ, maskDocument } from "@/lib/masks";
import { format } from "date-fns";
import { splitPdfPages } from "@/lib/pdfSplitter";
import { useConfirmDialog } from "@/hooks/useConfirmDialog";
import { getLocalDateISO, addMonthsPreserveDay, formatDateBR } from "@/lib/date";
import { PlanoContasCombobox } from "./PlanoContasCombobox";
import { CheckIssueDialog } from "./CheckIssueDialog";
import VehicleRateioEditor from "./VehicleRateioEditor";
import { RateioModeDialog } from "./RateioModeDialog";
import { rateioFromItens } from "./ManualItemsEditor";
import { type RateioRow, loadRateio, saveRateio } from "@/lib/rateio";
import { type RateioModo, modoDoRateioSalvo, validarRateioPorModo, somaEstoque, valorRateavelPorItem } from "@/lib/rateioModo";
import { EmpresaSelect } from "./EmpresaControls";
import { DuplicateExpenseDialog } from "./DuplicateExpenseDialog";
import { findDuplicateExpenses, type DuplicateMatch } from "@/lib/expenseDuplicates";
import { runSingleFlight } from "@/lib/singleFlight";
import { type ExpenseComposition, expenseCompositionTotal, sumExpenseItems, compositionFromAccount, isMaintenanceAccount } from "@/lib/expenseComposition";
import { expenseAccountVehicleError, expenseAccountVehicleHint, maintenanceServiceAccountCode } from "@/lib/expenseVehicleAccountRules";

const CENTRO_CUSTO_OPTIONS = [
  { value: "frota_propria", label: "Frota Própria" },
  { value: "frota_terceiros", label: "Frota Terceiros" },
  { value: "administrativo", label: "Administrativo" },
  { value: "operacional", label: "Operacional" },
];

const FORMA_PAGAMENTO_OPTIONS = [
  { value: "pix", label: "PIX" },
  { value: "boleto", label: "Boleto" },
  { value: "cartao_credito", label: "Cartão de Crédito" },
  { value: "cartao_debito", label: "Cartão de Débito" },
  { value: "transferencia", label: "Transferência" },
  { value: "dinheiro", label: "Dinheiro" },
  { value: "cheque", label: "Cheque" },
];

const ORIGEM_MAP: Record<string, string> = {
  manual: "Manual",
  xml: "Importação XML",
  abastecimento: "Abastecimento",
};

interface ChartAccount { id: string; codigo: string; nome: string; tipo: string; conta_pai_id: string | null; tipo_operacional?: string | null; centro_custo_default?: string | null; }


interface Expense {
  is_reembolso?: boolean;
  reembolso_colaborador_id?: string | null;
  reembolso_colaborador_nome?: string | null;
  reembolso_folha_item_id?: string | null;
  id: string;
  empresa_id?: string | null;
  descricao: string;
  plano_contas_id: string | null;
  centro_custo: string;
  valor_total: number;
  valor_pago: number;
  data_emissao: string;
  data_vencimento: string | null;
  status: string;
  forma_pagamento: string | null;
  favorecido_nome: string | null;
  favorecido_id: string | null;
  documento_fiscal_numero: string | null;
  chave_nfe: string | null;
  observacoes: string | null;
  veiculo_placa: string | null;
  litros: number | null;
  
  numero_multa: string | null;
  numero_cheque?: string | null;
  documento_fiscal_importado?: boolean;
  xml_original?: string | null;
  fornecedor_cnpj?: string | null;
  veiculo_id?: string | null;
  tipo_manutencao?: string | null;
  km_atual?: number | null;
  fornecedor_mecanica?: string | null;
  tempo_parado?: string | null;
  proxima_manutencao_km?: number | null;
  origem?: string;
  created_at?: string;
  updated_at?: string;
  created_by?: string;
  unidade_id?: string | null;
  
}

interface PaymentRecord {
  id: string;
  valor: number;
  forma_pagamento: string;
  data_pagamento: string;
  observacoes: string | null;
  created_at: string;
}

interface FuelingRecord {
  id: string;
  data_abastecimento: string;
  quantidade_litros: number;
  valor_total: number;
  posto_combustivel: string | null;
  status_faturamento: string;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  expense?: Expense | null;
  empresaId: string;
  chartAccounts: ChartAccount[];
  onSaved: (savedExpenseId?: string) => void;
  initialValues?: { valorTotal?: string; dataEmissao?: string; dataVencimento?: string; descricao?: string; favorecidoId?: string | null; favorecidoNome?: string | null; planoContasCodigo?: string; veiculoId?: string | null } | null;
  /** XML de NF-e para pré-importar ao abrir (ex.: vindo da consulta de notas recebidas). */
  initialXml?: string | null;
  /** Vários XMLs de NF-e do mesmo fornecedor importados numa única despesa */
  initialXmls?: string[] | null;
  /** Aberto pela tela de Estoque: todas as peças vêm marcadas para o estoque */
  stockEntry?: boolean;
}

export function ExpenseFormDialog({ open, onOpenChange, expense, empresaId, chartAccounts: externalChartAccounts, onSaved, initialValues, initialXml, initialXmls, stockEntry }: Props) {
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isEditing = !!expense;

  const [empresaSelecionada, setEmpresaSelecionada] = useState<string>(empresaId || "");
  const [descricao, setDescricao] = useState("");
  const [manualItemsEnabled, setManualItemsEnabled] = useState(false);
  const [newItemDesc, setNewItemDesc] = useState("");
  const [newItemQtd, setNewItemQtd] = useState("1");
  const [newItemValor, setNewItemValor] = useState("");
  const [planoContasId, setPlanoContasId] = useState("");
  const [centroCusto, setCentroCusto] = useState("operacional");
  const [valorTotal, setValorTotal] = useState("");
  const [dataEmissao, setDataEmissao] = useState(getLocalDateISO());
  const [dataVencimento, setDataVencimento] = useState("");
  const [formaPagamento, setFormaPagamento] = useState("");
  const [numeroCheque, setNumeroCheque] = useState("");
  const [checkDialogOpen, setCheckDialogOpen] = useState(false);
  const [autoSavedId, setAutoSavedId] = useState<string | null>(null);
  const [serviceDialogOpen, setServiceDialogOpen] = useState(false);
  const [partsServiceLink, setPartsServiceLink] = useState<{ id: string; valor: number; doc: string | null } | null>(null);
  const [checkExpenseId, setCheckExpenseId] = useState<string | null>(null);
  const [checkParcela, setCheckParcela] = useState<{ id: string | null; numero: number; total: number; valor: number; data: string } | null>(null);
  const [chequesParcela, setChequesParcela] = useState<Record<number, string>>({});
  useEffect(() => {
    if (!open && autoSavedId) { onSaved(autoSavedId); setAutoSavedId(null); setCheckExpenseId(null); }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const [isReembolso, setIsReembolso] = useState(false);
  const [reembolsoColaboradorId, setReembolsoColaboradorId] = useState<string | null>(null);
  const [reembolsoColaboradorNome, setReembolsoColaboradorNome] = useState("");
  const reembolsoLocked = !!expense?.reembolso_folha_item_id || (isEditing && Number(expense?.valor_pago || 0) > 0);
  const [favorecidoNome, setFavorecidoNome] = useState("");
  const [favorecidoId, setFavorecidoId] = useState<string | null>(null);
  const [favorecidoCategory, setFavorecidoCategory] = useState<string | null>(null);
  const lastAutoSalaryDescRef = useRef<string>("");
  const [docFiscal, setDocFiscal] = useState("");
  const [chaveNfe, setChaveNfe] = useState("");
  const [observacoes, setObservacoes] = useState("");
  const [veiculoPlaca, setVeiculoPlaca] = useState("");
  const [litros, setLitros] = useState("");
  
  const [numeroMulta, setNumeroMulta] = useState("");
  const [saving, setSaving] = useState(false);
  const saveLockRef = useRef(false);
  const [showCreateFornecedor, setShowCreateFornecedor] = useState(false);

  // NF-e fields
  const [fornecedorCnpj, setFornecedorCnpj] = useState("");
  const [xmlOriginal, setXmlOriginal] = useState<string | null>(null);
  const [documentoImportado, setDocumentoImportado] = useState(false);
  const [itensNota, setItensNota] = useState<NfeItem[]>([]);
  // Cadastro de Peças e Produtos: identifica automaticamente as peças marcadas para o estoque
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const needsCatalog = open && itensNota.some(i => i.estoque);
  useEffect(() => {
    if (!needsCatalog || catalog.length) return;
    supabase.from("stock_items").select("id, descricao, codigo, apelidos, unidade").eq("ativo", true).order("descricao")
      .then(({ data }) => setCatalog((data as any) || []));
  }, [needsCatalog, catalog.length]);
  useEffect(() => {
    if (!catalog.length) return;
    if (!itensNota.some(i => i.estoque && i.stock_item_id === undefined)) return;
    setItensNota(prev => prev.map(i => i.estoque && i.stock_item_id === undefined
      ? { ...i, stock_item_id: matchCatalogItem(i.descricao, i.codigo, catalog)?.id ?? null } : i));
  }, [catalog, itensNota]);
  const [inputMode, setInputMode] = useState<"manual" | "xml">("manual");

  // Installments (parcelas)
  interface Parcela { numero: number; valor: string; data_vencimento: string; boleto_url?: string | null; status?: string; id?: string; }
  const [parcelas, setParcelas] = useState<Parcela[]>([]);
  const [useParcelas, setUseParcelas] = useState(false);
  const [intervaloDias, setIntervaloDias] = useState(30);
  const [intervaloTipo, setIntervaloTipo] = useState<"meses" | "dias">("meses");
  const [boletoPdfFile, setBoletoPdfFile] = useState<File | null>(null);
  const [boletoPdfExistingUrl, setBoletoPdfExistingUrl] = useState<string | null>(null);
  const boletoInputRef = useRef<HTMLInputElement>(null);

  // Maintenance fields
  const [isManutencao, setIsManutencao] = useState(false);
  const [composition, setComposition] = useState<ExpenseComposition>("geral");
  const [linkedNfseId, setLinkedNfseId] = useState<string | null>(null);
  const [linkedServicePaid, setLinkedServicePaid] = useState(false);
  const [veiculoId, setVeiculoId] = useState<string | null>(null);
  const [rateioModo, setRateioModo] = useState<null | RateioModo>(null);
  const [rateioPerguntaAberta, setRateioPerguntaAberta] = useState(false);
  const [rateioRowsManual, setRateioRows] = useState<RateioRow[]>([]);
  const [tipoManutencao, setTipoManutencao] = useState("corretiva");
  const [kmAtual, setKmAtual] = useState("");
  const [descricaoServico, setDescricaoServico] = useState("");
  const [fornecedorMecanica, setFornecedorMecanica] = useState("");
  const [tipoServico, setTipoServico] = useState("");
  const [tempoParado, setTempoParado] = useState("");
  const [proximaManutencaoKm, setProximaManutencaoKm] = useState("");
  const [dataProximaManutencao, setDataProximaManutencao] = useState("");
  const [itensManutencao, setItensManutencao] = useState<MaintenanceItem[]>([]);
  const [fleetVehicles, setFleetVehicles] = useState<Array<{ id: string; plate: string; brand: string | null; model: string | null; unit_category?: string | null; vehicle_type?: string | null }>>([]);

  // NFSe / Ordem de Serviço linked to maintenance
  const [hasNfse, setHasNfse] = useState(false);
  const [nfseNumero, setNfseNumero] = useState("");
  interface NfseServiceItem { descricao: string; quantidade: number; valor_unitario: number; valor_total: number; }
  const [nfseItens, setNfseItens] = useState<NfseServiceItem[]>([]);
  const [nfseNewDesc, setNfseNewDesc] = useState("");
  const [nfseNewQtd, setNfseNewQtd] = useState("1");
  const [nfseNewValor, setNfseNewValor] = useState("");
  const [nfseDataEmissao, setNfseDataEmissao] = useState("");
  const [nfseDataVencimento, setNfseDataVencimento] = useState("");
  const [nfseFormaPagamento, setNfseFormaPagamento] = useState("");
  const [nfseFornecedorNome, setNfseFornecedorNome] = useState("");
  const [nfseFornecedorId, setNfseFornecedorId] = useState<string | null>(null);
  const [nfseObservacoes, setNfseObservacoes] = useState("");
   const [nfseUseParcelas, setNfseUseParcelas] = useState(false);
   interface NfseParcela { numero: number; valor: string; data_vencimento: string; }
   const [nfseParcelas, setNfseParcelas] = useState<NfseParcela[]>([]);
   const [nfseBoletoPdfFile, setNfseBoletoPdfFile] = useState<File | null>(null);
   const nfseBoletoInputRef = useRef<HTMLInputElement>(null);
  const nfseValorTotal = useMemo(() => sumExpenseItems(nfseItens), [nfseItens]);

  // Use external chart accounts
  const [chartAccounts, setChartAccounts] = useState<ChartAccount[]>([]);

  useEffect(() => {
    if (!open) return;
    if (externalChartAccounts.length > 0) {
      setChartAccounts(externalChartAccounts);
    } else {
      supabase.from("chart_of_accounts").select("id, codigo, nome, tipo, conta_pai_id, tipo_operacional, centro_custo_default").eq("ativo", true).order("codigo")
        .then(({ data }) => setChartAccounts((data as any) || []));
    }
    supabase.from("vehicles").select("id, plate, brand, model, unit_category, vehicle_type").eq("is_active", true).eq("fleet_type", "propria").order("plate")
      .then(({ data }) => setFleetVehicles((data as any) || []));
  }, [open, externalChartAccounts]);

  // Build hierarchical path for a chart account
  const chartMap = useMemo(() => {
    const m = new Map<string, ChartAccount>();
    chartAccounts.forEach(a => m.set(a.id, a));
    return m;
  }, [chartAccounts]);

  const getChartPath = (chartId: string | null | undefined): string => {
    if (!chartId) return "";
    const parts: string[] = [];
    let current = chartMap.get(chartId);
    while (current) {
      parts.unshift(current.nome);
      current = current.conta_pai_id ? chartMap.get(current.conta_pai_id) : undefined;
    }
    return parts.join(" › ");
  };

  const getChartCode = (chartId: string | null | undefined): string => {
    if (!chartId) return "";
    return chartMap.get(chartId)?.codigo || "";
  };

  // Derive maintenance from selected chart account
  const selectedAccount = chartAccounts.find(c => c.id === planoContasId);
  // Fornecedor informal (borracharia/lavajato): habilita cadastro simplificado e busca por telefone/e-mail.
  const informalSupplier = isInformalSupplierAccount(selectedAccount?.codigo);

  const skipMaintenanceAutoSelectRef = useRef(false);

  // When maintenance switch is toggled ON, auto-select a maintenance chart account allowed for the vehicle
  useEffect(() => {
    if (isManutencao && !planoContasId) {
      if (skipMaintenanceAutoSelectRef.current) {
        skipMaintenanceAutoSelectRef.current = false;
        return;
      }
      const manutencaoAccount = despesaChartAccounts.find(a =>
        a.tipo_operacional === "manutencao" && !expenseAccountVehicleError(a, expenseVehicles, chartAccounts));
      if (manutencaoAccount) {
        setPlanoContasId(manutencaoAccount.id);
      }
    }
  }, [isManutencao]);

  // Filtered chart accounts for expense form (only despesa type)
  const despesaChartAccounts = useMemo(() => {
    const all = chartAccounts.filter(a => a.tipo === "despesa");
    // Mark which accounts are parents (have children)
    const parentIds = new Set(all.filter(a => a.conta_pai_id).map(a => a.conta_pai_id!));
    // Return only leaf accounts (not parents) for selection
    return all.filter(a => !parentIds.has(a.id));
  }, [chartAccounts]);

  // Histórico
  const [paymentHistory, setPaymentHistory] = useState<PaymentRecord[]>([]);
  const { confirm, ConfirmDialog } = useConfirmDialog();
  const [dupMatches, setDupMatches] = useState<DuplicateMatch[] | null>(null);
  const dupResolver = useRef<((ok: boolean) => void) | null>(null);
  const askDuplicate = (m: DuplicateMatch[]) => new Promise<boolean>((resolve) => { dupResolver.current = resolve; setDupMatches(m); });
  const resolveDuplicate = (ok: boolean) => { setDupMatches(null); dupResolver.current?.(ok); dupResolver.current = null; };
  const [showHistory, setShowHistory] = useState(false);

  // Fuel linking
  const [unfueledRecords, setUnfueledRecords] = useState<FuelingRecord[]>([]);
  const [showFuelSuggestion, setShowFuelSuggestion] = useState(false);

  // Collapsible sections
  const [showDocFiscal, setShowDocFiscal] = useState(false);


  useEffect(() => {
    if (!open) return;
    if (expense) {
      setEmpresaSelecionada(expense.empresa_id || empresaId || "");
      setIsReembolso(!!expense.is_reembolso);
      setReembolsoColaboradorId(expense.reembolso_colaborador_id || null);
      setReembolsoColaboradorNome(expense.reembolso_colaborador_nome || "");
      setDescricao(expense.descricao);
      setPlanoContasId(expense.plano_contas_id || "");
      setCentroCusto(expense.centro_custo);
      setValorTotal(String(expense.valor_total));
      setDataEmissao(expense.data_emissao);
      setDataVencimento(expense.data_vencimento || "");
      setFormaPagamento(expense.forma_pagamento || "");
      setFavorecidoNome(expense.favorecido_nome || "");
      setFavorecidoId(expense.favorecido_id || null);
      setDocFiscal(expense.documento_fiscal_numero || "");
      setChaveNfe(expense.chave_nfe || "");
      setObservacoes(expense.observacoes || "");
      setVeiculoPlaca(expense.veiculo_placa || "");
      setLitros(expense.litros ? String(expense.litros) : "");
      
      setNumeroMulta(expense.numero_multa || "");
      setNumeroCheque((expense as any).numero_cheque || "");
      setFornecedorCnpj(maskDocument(expense.fornecedor_cnpj || ""));
      setDocumentoImportado(expense.documento_fiscal_importado || false);
      setXmlOriginal(expense.xml_original || null);
      setInputMode(expense.documento_fiscal_importado ? "xml" : "manual");
      // Só a marcação da conta (Comportamento Operacional) define se a despesa é manutenção
      const expAccount = chartAccounts.find(c => c.id === expense.plano_contas_id);
      const loadedMode = compositionFromAccount(expAccount);
      setIsManutencao(loadedMode !== "geral");
      setComposition(loadedMode);
      setHasNfse(false);
      setLinkedNfseId(null);
      setDescricaoServico(expense.descricao);
      setManualItemsEnabled(false);
      setItensNota([]);
      setItensManutencao([]);
      setNfseItens([]);
      loadLinkedService(expense.id);
      setVeiculoId(expense.veiculo_id || null);
      loadRateio({ expense_id: expense.id }).then(async (rr) => {
        setRateioRows(rr);
        if (!rr.length) { setRateioModo(null); return; }
        const { data: itensComVeiculo } = await supabase.from("expense_items")
          .select("id").eq("expense_id", expense.id).not("veiculo_id", "is", null).limit(1);
        setRateioModo(modoDoRateioSalvo(true, itensComVeiculo?.length || 0));
      });
      setTipoManutencao(expense.tipo_manutencao || "corretiva");
      setKmAtual(expense.km_atual ? String(expense.km_atual) : "");
      setTipoServico("interno");
      setFornecedorMecanica(expense.fornecedor_mecanica || "");
      setTempoParado(expense.tempo_parado || "");
      setProximaManutencaoKm(expense.proxima_manutencao_km ? String(expense.proxima_manutencao_km) : "");
      setShowDocFiscal(!!(expense.documento_fiscal_numero || expense.chave_nfe));
      setShowHistory(false);
      
      if (expense.id) {
        loadItems(expense.id);
        // Always load maintenance items when editing — they may exist regardless of current account type
        loadMaintenanceItems(expense.id);
        loadPaymentHistory(expense.id);
        loadInstallments(expense.id);
      }
    } else {
      resetForm();
    }
  }, [expense, open, chartAccounts]);

  // Favorecido resolvido de forma assíncrona (ex.: busca no cadastro a partir do extrato)
  useEffect(() => {
    if (!open || expense) return;
    if (initialValues?.favorecidoId) {
      setFavorecidoId(initialValues.favorecidoId);
      setFavorecidoNome(initialValues.favorecidoNome || "");
    } else if (initialValues?.favorecidoNome) {
      setFavorecidoNome((prev) => prev || initialValues.favorecidoNome || "");
    }
  }, [open, expense, initialValues?.favorecidoId, initialValues?.favorecidoNome]);

  // Show fuel suggestion for combustivel account
  const isCategoryCombustivel = selectedAccount?.tipo_operacional === "combustivel";
  useEffect(() => {
    if (isCategoryCombustivel && !isEditing) {
      loadUnfueledRecords();
    } else {
      setShowFuelSuggestion(false);
      setUnfueledRecords([]);
    }
  }, [isCategoryCombustivel, isEditing]);

  const loadUnfueledRecords = async () => {
    const { data } = await supabase
      .from("fuelings")
      .select("id, data_abastecimento, quantidade_litros, valor_total, posto_combustivel, status_faturamento")
      .eq("status_faturamento", "nao_faturado")
      .is("deleted_at", null)
      .order("data_abastecimento", { ascending: false })
      .limit(5);
    if (data && data.length > 0) {
      setUnfueledRecords(data as any);
      setShowFuelSuggestion(true);
    }
  };

  const loadItems = async (expenseId: string) => {
    const { data } = await supabase.from("expense_items").select("*").eq("expense_id", expenseId).order("created_at");
    if (data) {
      if (data.length > 0) {
        setManualItemsEnabled(true);
        // Conta de manutenção com itens de nota gravados abre com a lista de peças, desde que o valor
        // salvo seja a soma dos itens (a lista de peças recalcula o total)
        const soma = sumExpenseItems(data.map(d => ({ quantidade: Number(d.quantidade), valor_unitario: Number(d.valor_unitario) })));
        if (Math.abs(soma - Number(expense?.valor_total || 0)) < 0.01) setComposition(prev => prev === "servico" ? "pecas" : prev);
      }
      setItensNota(data.map(d => ({
        descricao: d.descricao, quantidade: Number(d.quantidade),
        valor_unitario: Number(d.valor_unitario), valor_total: Number(d.valor_total),
        ncm: d.ncm || "", cfop: d.cfop || "", unidade: d.unidade || "",
        estoque: !!(d as any).destinado_estoque,
        codigo: (d as any).codigo || undefined,
        stock_item_id: (d as any).stock_item_id ?? undefined,
        veiculo_id: (d as any).veiculo_id ?? null,
      })));
    }
  };

  const loadMaintenanceItems = async (expenseId: string) => {
    const { data } = await supabase.from("expense_maintenance_items" as any).select("*").eq("expense_id", expenseId).order("created_at");
    if (data) {
       setItensManutencao((data as any[]).map(d => ({
        descricao: d.descricao,
        quantidade: Number(d.quantidade), valor_unitario: Number(d.valor_unitario), valor_total: Number(d.valor_total),
      })));
    }
  };

  const loadLinkedService = async (expenseId: string) => {
    const { data: maintenance } = await supabase.from("maintenances").select("nfse_expense_id").eq("expense_id", expenseId).maybeSingle();
    if (!maintenance?.nfse_expense_id) return;
    const { data: service } = await supabase.from("expenses").select("*").eq("id", maintenance.nfse_expense_id).single();
    if (!service) return;
    setComposition("misto"); setIsManutencao(true); setHasNfse(true);
    setLinkedNfseId(service.id);
    setLinkedServicePaid(Number(service.valor_pago) > 0);
    setNfseNumero(service.documento_fiscal_numero || "");
    setNfseFornecedorNome(service.favorecido_nome || ""); setNfseFornecedorId(service.favorecido_id);
    setNfseDataEmissao(service.data_emissao); setNfseDataVencimento(service.data_vencimento || "");
    setNfseFormaPagamento(service.forma_pagamento || ""); setNfseObservacoes(service.observacoes || "");
    const { data: items } = await supabase.from("expense_maintenance_items").select("descricao, quantidade, valor_unitario, valor_total").eq("expense_id", service.id);
    setNfseItens(items?.length ? items.map(i => ({ ...i, quantidade: Number(i.quantidade), valor_unitario: Number(i.valor_unitario), valor_total: Number(i.valor_total) })) : [{ descricao: service.descricao, quantidade: 1, valor_unitario: Number(service.valor_total), valor_total: Number(service.valor_total) }]);
  };

  const loadPaymentHistory = async (expenseId: string) => {
    const { data } = await supabase.from("expense_payments" as any).select("*").eq("expense_id", expenseId).order("created_at", { ascending: false });
    setPaymentHistory((data as any) || []);
  };

  /** Registra o saldo restante como desconto obtido e baixa a conta (sem saída de caixa). */
  const lancarDescontoSaldo = async () => {
    if (!expense?.id) return;
    const pago = paymentHistory.reduce((s, p: any) => s + Number(p.valor || 0) + Number(p.desconto || 0), 0);
    const saldo = Math.round((Number(expense.valor_total || 0) - pago) * 100) / 100;
    if (saldo <= 0.009) return void toast.info("Esta conta não tem saldo a pagar.");
    const ok = await confirm({
      title: "Lançar desconto",
      description: `Registrar ${formatCurrency(saldo)} como desconto obtido e baixar a conta como paga?\n\nNão haverá saída de dinheiro no fluxo de caixa.`,
      confirmLabel: "Lançar desconto e baixar",
    });
    if (!ok) return;
    const { error } = await supabase.from("expense_payments" as any).insert({
      expense_id: expense.id, valor: 0, desconto: saldo, juros: 0,
      forma_pagamento: "desconto", data_pagamento: getLocalDateISO(),
      observacoes: "Desconto obtido na quitação", created_by: user?.id, skip_cashflow: true,
    } as any);
    if (error) return void toast.error(error.message);
    toast.success("Desconto lançado — conta baixada como paga.");
    onOpenChange(false);
    onSaved(expense.id);
  };

  // IDs das parcelas carregadas do banco (para UPDATE seletivo e remoção explícita).
  const loadedInstallmentIds = useRef<string[]>([]);
  /** Refaz a grade com `count` parcelas preservando pagas (intactas) e reaproveitando IDs das abertas. */
  const rebuildParcelas = (count: number) => {
    const paid = parcelas.filter(p => p.status === "pago");
    const open = parcelas.filter(p => p.status !== "pago");
    const openCount = Math.max(count - paid.length, paid.length > 0 ? 0 : 1);
    const total = Number(valorTotal) || 0;
    const remaining = Math.max(Math.round((total - paid.reduce((s, p) => s + (Number(p.valor) || 0), 0)) * 100) / 100, 0);
    const each = openCount > 0 ? Math.floor(remaining / openCount * 100) / 100 : 0;
    const base = new Date((dataVencimento || dataEmissao || getLocalDateISO()) + "T12:00:00");
    const next: Parcela[] = [...paid];
    for (let k = 0; k < openCount; k++) {
      const i = paid.length + k;
      const d = intervaloTipo === "meses" ? addMonthsPreserveDay(base, intervaloDias * i) : (() => { const dd = new Date(base); dd.setDate(dd.getDate() + intervaloDias * i); return dd; })();
      const prev = open[k];
      next.push({ ...(prev || {}), numero: i + 1, status: prev?.status || "pendente", data_vencimento: prev?.data_vencimento && k < open.length ? prev.data_vencimento : getLocalDateISO(d), valor: (k === openCount - 1 ? remaining - each * (openCount - 1) : each).toFixed(2) });
    }
    setParcelas(next.map((p, i) => ({ ...p, numero: i + 1 })));
  };

  const loadInstallments = async (expenseId: string) => {
    const { data } = await supabase.from("expense_installments" as any).select("*").eq("expense_id", expenseId).order("numero_parcela");
    loadedInstallmentIds.current = ((data as any[]) || []).map((d: any) => d.id);
    if (data && (data as any[]).length > 0) {
      setUseParcelas(true);
      setParcelas((data as any[]).map((d: any) => ({
        numero: d.numero_parcela,
        valor: String(d.valor),
        data_vencimento: d.data_vencimento,
        boleto_url: d.boleto_url || null,
        status: d.status || "pendente",
        id: d.id,
      })));
      // Check if any installment has boleto attached
      const hasBoleto = (data as any[]).some((d: any) => d.boleto_url);
      if (hasBoleto) {
        setBoletoPdfExistingUrl("__per_installment__");
      }
    } else {
      setUseParcelas(false);
      setParcelas([]);
    }
  };

  // Carrega categoria e CNPJ do favorecido (necessário para regras de auto-descrição e preenchimento)
  useEffect(() => {
    if (!favorecidoId) { setFavorecidoCategory(null); return; }
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("profiles")
        .select("category, cnpj, user_id, razao_social, nome_fantasia, full_name")
        .eq("id", favorecidoId)
        .maybeSingle();
      if (cancelled || !data) return;
      const p = data as any;
      setFavorecidoCategory(p.category || null);
      setFavorecidoNome((prev) => prev || p.razao_social || p.full_name || p.nome_fantasia || "");
      let doc: string | null = p.cnpj || null;
      // Colaboradores/motoristas guardam o CPF nos documentos pessoais.
      if (!doc && p.user_id) {
        const { data: dd } = await supabase.from("driver_documents").select("cpf").eq("user_id", p.user_id).maybeSingle();
        doc = dd?.cpf || null;
      }
      if (cancelled) return;
      if (doc) setFornecedorCnpj((prev) => prev || maskDocument(doc!));
    })();
    return () => { cancelled = true; };
  }, [favorecidoId]);


  // Regra: descrição automática quando conta = Salários
  // - Motorista: emissão+vencimento entre dia 16-30 → "Comissão 01 a 15 (mês atual)."
  //              emissão+vencimento entre dia 01-15 → "Comissão 16 a (último dia) (mês anterior)."
  // - Colaborador (não motorista): emissão+vencimento entre 01 e o último dia do mês → "Folha (mês atual) ref (mês anterior)"
  useEffect(() => {
    if (!selectedAccount) return;
    const accNameNorm = (selectedAccount.nome || "")
      .toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const isSalaryAccount = accNameNorm.includes("salario") || accNameNorm.includes("folha");
    if (!isSalaryAccount) return;
    if (!favorecidoCategory || !dataEmissao || !dataVencimento) return;

    const parseISO = (s: string) => {
      const [y, m, d] = s.split("-").map(Number);
      return new Date(y, m - 1, d);
    };
    const dE = parseISO(dataEmissao);
    const dV = parseISO(dataVencimento);
    const dayE = dE.getDate();
    const dayV = dV.getDate();
    const inFirstHalf = dayE >= 1 && dayE <= 15 && dayV >= 1 && dayV <= 15;
    const inSecondHalf = dayE >= 16 && dayV >= 16;
    const lastDayCurrent = new Date(dE.getFullYear(), dE.getMonth() + 1, 0).getDate();
    const sameMonth = dE.getFullYear() === dV.getFullYear() && dE.getMonth() === dV.getMonth();
    const inFullMonth = sameMonth && dayE >= 1 && dayV <= lastDayCurrent;

    const MONTHS = ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
    const currentMonthName = MONTHS[dE.getMonth()];
    const prevDate = new Date(dE.getFullYear(), dE.getMonth() - 1, 1);
    const prevMonthName = MONTHS[prevDate.getMonth()];
    const prevLastDay = new Date(dE.getFullYear(), dE.getMonth(), 0).getDate();

    let auto = "";
    if (favorecidoCategory === "motorista") {
      if (inSecondHalf) auto = `Comissão 01 a 15 ${currentMonthName}.`;
      else if (inFirstHalf) auto = `Comissão 16 a ${prevLastDay} ${prevMonthName}.`;
    } else if (favorecidoCategory === "colaborador") {
      if (inFullMonth) auto = `Folha ${currentMonthName} ref ${prevMonthName}`;
    }
    if (!auto) return;

    // Sempre sobrescreve quando os critérios são atendidos
    lastAutoSalaryDescRef.current = auto;
    if (descricao !== auto) setDescricao(auto);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedAccount?.id, favorecidoCategory, dataEmissao, dataVencimento]);


  const resetForm = () => {
    setIsReembolso(false); setReembolsoColaboradorId(null); setReembolsoColaboradorNome("");
    setDescricao(initialValues?.descricao || ""); setPlanoContasId(""); setCentroCusto("");
    setValorTotal(initialValues?.valorTotal || ""); setDataEmissao(initialValues?.dataEmissao || getLocalDateISO()); setDataVencimento(initialValues?.dataVencimento || "");
    setFormaPagamento(""); setFavorecidoNome(initialValues?.favorecidoNome || ""); setFavorecidoId(initialValues?.favorecidoId || null); setFavorecidoCategory(null); setDocFiscal("");
    setChaveNfe(""); setObservacoes(""); setVeiculoPlaca(""); setLitros("");
    setNumeroMulta(""); setFornecedorCnpj(""); setXmlOriginal(null); setDocumentoImportado(false);
    setItensNota([]); setInputMode("manual"); setNotasImportadas([]);
    setComposition("geral"); setLinkedNfseId(null); setLinkedServicePaid(false);
    setPartsServiceLink(null); setServiceDialogOpen(false);
    setManualItemsEnabled(!!stockEntry); setNewItemDesc(""); setNewItemQtd("1"); setNewItemValor("");
    setVeiculoId(null); setRateioModo(null); setRateioPerguntaAberta(false); setRateioRows([]); setTipoManutencao("corretiva"); setKmAtual(""); setDescricaoServico(""); setFornecedorMecanica(""); setTipoServico(""); setIsManutencao(false);
    setTempoParado(""); setProximaManutencaoKm(""); setDataProximaManutencao(""); setItensManutencao([]);
    setHasNfse(false); setNfseNumero(""); setNfseItens([]); setNfseNewDesc(""); setNfseNewQtd("1"); setNfseNewValor(""); setNfseDataEmissao("");
    setNfseDataVencimento(""); setNfseFormaPagamento(""); setNfseFornecedorNome(""); setNfseFornecedorId(null);
    setNfseObservacoes(""); setNfseUseParcelas(false); setNfseParcelas([]); setNfseBoletoPdfFile(null);
    setEmpresaSelecionada(empresaId || "");
    setPaymentHistory([]); setUnfueledRecords([]); setShowFuelSuggestion(false);
    setShowDocFiscal(true); setShowHistory(false);
    loadedInstallmentIds.current = []; setParcelas([]); setUseParcelas(false); setIntervaloDias(1); setIntervaloTipo("meses");
    setBoletoPdfFile(null); setBoletoPdfExistingUrl(null);
    
  };

  useEffect(() => {
    const list = initialXmls?.length ? initialXmls : (initialXml ? [initialXml] : []);
    if (!open || expense || !list.length) return;
    const t = setTimeout(() => {
      const files = list.map((x, i) => new File([x], `nfe-${i + 1}.xml`, { type: "text/xml" }));
      handleXmlImport({ target: { files, value: "" } } as unknown as React.ChangeEvent<HTMLInputElement>);
    }, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialXml, initialXmls]);

  const [notasImportadas, setNotasImportadas] = useState<ReturnType<typeof parseNfeXml>[]>([]);
  const appendXmlRef = useRef(false);
  const handleXmlImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const anexar = appendXmlRef.current && notasImportadas.length > 0;
    appendXmlRef.current = false;
    (async () => {
      try {
        const novas = (await Promise.all(files.map((f) => f.text()))).map((x) => parseNfeXml(x));
        const parsedList = anexar ? [...notasImportadas, ...novas] : novas;
        const seen = new Set<string>();
        const unique = parsedList.filter((p) => { const k = p.chave_nfe.replace(/\D/g, "") || p.numero_nota; if (seen.has(k)) return false; seen.add(k); return true; });
        const cnpjs = new Set(unique.map((p) => p.fornecedor_cnpj.replace(/\D/g, "")));
        if (cnpjs.size > 1) throw new Error("As notas selecionadas são de fornecedores diferentes. Uma despesa só pode juntar notas do mesmo fornecedor.");
        if (anexar && unique.length === notasImportadas.length) throw new Error("Essa nota já foi adicionada a esta despesa.");
        const parsed = mergeNfeData(unique);
        setNotasImportadas(unique);
        if (unique.length > 1) {
          const chaves = unique.map((p) => `NF ${p.numero_nota}: ${p.chave_nfe.replace(/\D/g, "")}`).join("\n");
          setObservacoes((prev) => {
            const base = (prev || "").replace(/\n?Notas fiscais desta despesa:\n(NF .*(\n|$))*/g, "").trim();
            return [base, `Notas fiscais desta despesa:\n${chaves}`].filter(Boolean).join("\n");
          });
        }
        // Auto-fill description with item summaries
        const itemSummary = parsed.itens.length > 0
          ? parsed.itens.map(i => i.descricao).join(", ")
          : `NF ${parsed.numero_nota}`;
        setDescricao(maskSentence(itemSummary));
        setFornecedorCnpj(parsed.fornecedor_cnpj);
        setDocFiscal(parsed.numero_nota);
        setChaveNfe(parsed.chave_nfe.replace(/\D/g, ""));
        setDataEmissao(parsed.data_emissao || getLocalDateISO());
        setValorTotal(String(parsed.valor_total));
        // Do NOT auto-select plano de contas from XML — let user choose manually
        setXmlOriginal(parsed.xml_original);
        setDocumentoImportado(true);
        if (anexar) {
          // Mantém os itens já trabalhados (rateio, estoque) e acrescenta só os da nova nota
          const novosItens = mergeNfeData(unique.slice(notasImportadas.length)).itens;
          setItensNota(prev => [...prev, ...novosItens.map(i => ({ ...i, estoque: !!stockEntry }))]);
        } else {
          setItensNota(parsed.itens.map(i => ({ ...i, estoque: !!stockEntry })));
        }
        // Nota importada numa conta de manutenção: mostra as peças. Sem a marcação, segue como despesa normal.
        setComposition(prev => prev === "servico" ? "pecas" : prev);
        // Auto-enable items display for XML imports (non-maintenance)
        if (parsed.itens.length > 0) {
          setManualItemsEnabled(true);
        }
        setShowDocFiscal(true);
        // Parse duplicatas/parcelas from XML
        if (parsed.duplicatas.length > 0) {
          setUseParcelas(true);
          setParcelas(parsed.duplicatas.map((d, i) => ({
            numero: i + 1,
            valor: String(d.valor),
            data_vencimento: d.vencimento,
          })));
          if (parsed.duplicatas[0]?.vencimento) {
            setDataVencimento(parsed.duplicatas[0].vencimento);
          }
        }

        // Lookup supplier in profiles by CNPJ/CPF — auto-create if not found
        if (parsed.fornecedor_cnpj) {
          const cnpjClean = parsed.fornecedor_cnpj.replace(/\D/g, "");
          const { data: supplier } = await supabase
            .from("profiles")
            .select("id, full_name, cnpj, razao_social, nome_fantasia")
            .eq("cnpj", cnpjClean)
            .maybeSingle();

          if (supplier) {
            setFavorecidoId(supplier.id);
            setFavorecidoNome(supplier.nome_fantasia || supplier.razao_social || supplier.full_name);
            toast.success(`XML importado: ${parsed.itens.length} item(ns)${parsed.duplicatas.length > 0 ? `, ${parsed.duplicatas.length} parcela(s)` : ""} — Fornecedor identificado automaticamente`);
          } else if (user?.id) {
            // Auto-create supplier from XML emitente data
            const em = parsed.emitente;
            const { data: created, error: createErr } = await supabase
              .from("profiles")
              .insert({
                user_id: user.id,
                full_name: em.razao_social || parsed.fornecedor_nome,
                razao_social: em.razao_social || null,
                nome_fantasia: em.nome_fantasia || null,
                cnpj: cnpjClean,
                inscricao_estadual: em.inscricao_estadual || null,
                person_type: cnpjClean.length <= 11 ? "fisica" : "juridica",
                category: "fornecedor",
                address_street: em.logradouro || null,
                address_number: em.numero || null,
                address_complement: em.complemento || null,
                address_neighborhood: em.bairro || null,
                address_city: em.municipio || null,
                address_state: em.uf || null,
                address_zip: em.cep || null,
                notes: `Cadastro automático via importação XML - NF ${parsed.numero_nota} em ${new Date().toLocaleDateString("pt-BR")}`,
              })
              .select("id, full_name, nome_fantasia, razao_social")
              .single();

            if (created && !createErr) {
              setFavorecidoId(created.id);
              setFavorecidoNome(created.nome_fantasia || created.razao_social || created.full_name);
              toast.success(`XML importado: ${parsed.itens.length} item(ns)${parsed.duplicatas.length > 0 ? `, ${parsed.duplicatas.length} parcela(s)` : ""} — Novo fornecedor criado automaticamente`);
            } else {
              setFavorecidoNome(parsed.fornecedor_nome);
              setFavorecidoId(null);
              toast.warning(`XML importado, mas não foi possível criar fornecedor automaticamente. Cadastre "${parsed.fornecedor_nome}" manualmente.`, { duration: 6000 });
            }
          } else {
            setFavorecidoNome(parsed.fornecedor_nome);
            toast.success(`XML importado: ${parsed.itens.length} item(ns)${parsed.duplicatas.length > 0 ? `, ${parsed.duplicatas.length} parcela(s)` : ""}`);
          }
        } else {
          setFavorecidoNome(parsed.fornecedor_nome);
          toast.success(`XML importado: ${parsed.itens.length} item(ns)${parsed.duplicatas.length > 0 ? `, ${parsed.duplicatas.length} parcela(s)` : ""}`);
        }
      } catch (err: any) {
        toast.error(err.message || "Erro ao processar XML");
      }
    })();
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const removeItem = (index: number) => {
    if (itensNota.length === 1) setValorTotal("");
    setItensNota(prev => prev.filter((_, i) => i !== index));
  };

  // Compra só para o estoque não pertence a um veículo, então não gera manutenção
  const somenteEstoque = composition === "pecas" && (itensNota.length > 0 ? itensNota.every(i => i.estoque) : !!stockEntry);
  const isMaintenanceType = isManutencao && !somenteEstoque;
  // Rateio: um modo por vez — "valor" (distribuição manual) ou "item" (cada peça com seu veículo)
  const rateioAtivo = rateioModo !== null;
  const rateioPorItem = rateioModo === "item" && composition !== "servico";
  // Itens marcados para o estoque não vão para nenhum veículo: o rateio recebe só o resto
  const valorEstoqueItens = somaEstoque(itensNota);
  const valorRateavel = rateioPorItem ? valorRateavelPorItem(itensNota, Number(valorTotal) || 0) : Number(valorTotal) || 0;
  const avisoEstoqueRateio = valorEstoqueItens > 0
    ? ` Itens marcados para o estoque não recebem veículo: ${formatCurrency(valorEstoqueItens)} ficam no estoque.`
    : " Itens marcados para o estoque não recebem veículo.";
  const rateioRows = rateioPorItem ? rateioFromItens(itensNota, valorRateavel) : rateioRowsManual;
  // Com rateio, a manutenção usa o primeiro veículo do rateio como principal
  const mainVeiculoId = rateioAtivo ? (rateioRows.find(r => r.veiculo_id)?.veiculo_id || null) : veiculoId;
  const expenseVehicleIds = new Set(
    rateioAtivo
      ? rateioRows.map(row => row.veiculo_id).filter((id): id is string => !!id)
      : mainVeiculoId ? [mainVeiculoId] : [],
  );
  const expenseVehicles = fleetVehicles.filter(vehicle => expenseVehicleIds.has(vehicle.id));
  const accountVehicleError = expenseAccountVehicleError(selectedAccount, expenseVehicles, chartAccounts);
  const accountVehicleHint = expenseAccountVehicleHint(expenseVehicles);
  const allowedChartAccounts = despesaChartAccounts.filter(
    account => !expenseAccountVehicleError(account, expenseVehicles, chartAccounts),
  );
  const handledAccountVehicleErrorRef = useRef<string | null>(null);

  // A placa pode ser escolhida depois da conta: nesse caso, não mantém uma seleção que passou a ser inválida.
  useEffect(() => {
    if (!open) {
      handledAccountVehicleErrorRef.current = null;
      return;
    }
    if (!accountVehicleError) {
      handledAccountVehicleErrorRef.current = null;
      return;
    }
    if (handledAccountVehicleErrorRef.current === accountVehicleError) return;
    handledAccountVehicleErrorRef.current = accountVehicleError;
    skipMaintenanceAutoSelectRef.current = true;
    setPlanoContasId("");
    toast.warning(`${accountVehicleError} A conta foi desmarcada; selecione outra conta compatível.`);
  }, [open, accountVehicleError]);

  const abrirRateio = (modo: RateioModo) => {
    setRateioPerguntaAberta(false);
    setRateioModo(modo);
    if (modo === "valor") {
      setRateioRows(veiculoId
        ? [{ veiculo_id: veiculoId, valor_rateado: Number(valorTotal) || 0, percentual: 100 }]
        : [{ veiculo_id: null, valor_rateado: 0, percentual: null }]);
    } else {
      setRateioRows([]);
    }
  };

  const cancelarRateio = () => {
    setRateioModo(null);
    setRateioPerguntaAberta(false);
    setRateioRows([]);
    setItensNota(prev => prev.map(i => ({ ...i, veiculo_id: null })));
  };

  const maintItemsSum = useMemo(() => sumExpenseItems(itensManutencao), [itensManutencao]);
  const notaItemsSum = useMemo(() => sumExpenseItems(itensNota), [itensNota]);
  const usesParts = composition === "pecas" || composition === "misto";
  const autoSumActive = composition === "servico" ? itensManutencao.length > 0
    : (usesParts || manualItemsEnabled) && itensNota.length > 0;
  const combinedTotal = expenseCompositionTotal(composition,
    autoSumActive && usesParts ? notaItemsSum : Number(valorTotal) || 0,
    composition === "servico" ? (autoSumActive ? maintItemsSum : Number(valorTotal) || 0) : nfseValorTotal,
    Number(valorTotal) || 0);
  useEffect(() => {
    if (autoSumActive) setValorTotal((composition === "servico" ? maintItemsSum : notaItemsSum).toFixed(2));
  }, [autoSumActive, composition, maintItemsSum, notaItemsSum]);

  useEffect(() => {
    const itens = composition === "servico" ? itensManutencao : composition === "pecas" ? itensNota.filter(i => !i.estoque) : [];
    if (itens.length > 0 && !descricaoServico.trim()) setDescricaoServico(itens.map(i => i.descricao).join(", "));
  }, [composition, itensManutencao, itensNota, descricaoServico]);

  const selectComposition = (mode: ExpenseComposition, chosenAccount?: ChartAccount) => {
    if (linkedNfseId && mode !== "misto") { toast.error("Esta despesa possui um serviço vinculado. Edite os documentos sem remover o vínculo."); return; }
    if (mode !== composition) setValorTotal("");
    setComposition(mode);
    const maintenance = mode !== "geral";
    setIsManutencao(maintenance); setHasNfse(mode === "misto");
    setManualItemsEnabled(mode === "pecas" || mode === "misto" || itensNota.length > 0 || !!stockEntry);
    setRateioModo(null); setRateioPerguntaAberta(false); setRateioRows([]);
    if (mode === "servico") setInputMode("manual");
    if (maintenance && !planoContasId && !chosenAccount) {
      const account = allowedChartAccounts.find(isMaintenanceAccount);
      if (account) { setPlanoContasId(account.id); if (account.centro_custo_default) setCentroCusto(account.centro_custo_default); }
    }
    if (mode === "misto" && !nfseFornecedorId) {
      setNfseFornecedorId(favorecidoId); setNfseFornecedorNome(favorecidoNome);
      setNfseDataEmissao(dataEmissao); setNfseDataVencimento(dataVencimento); setNfseFormaPagamento(formaPagamento);
    }
  };

  // Pré-preenchimento vindo de outra despesa (ex.: manutenção aberta a partir das peças)
  const appliedInitialAccountRef = useRef(false);
  useEffect(() => {
    if (!open) { appliedInitialAccountRef.current = false; return; }
    if (expense || appliedInitialAccountRef.current || !initialValues?.planoContasCodigo) return;
    const acc = chartAccounts.find(c => c.codigo === initialValues.planoContasCodigo);
    if (!acc) return;
    appliedInitialAccountRef.current = true;
    setPlanoContasId(acc.id);
    if (acc.centro_custo_default) setCentroCusto(acc.centro_custo_default);
    selectComposition(compositionFromAccount(acc, itensNota.length > 0), acc);
    if (initialValues.veiculoId) {
      setVeiculoId(initialValues.veiculoId);
      setVeiculoPlaca(fleetVehicles.find(v => v.id === initialValues.veiculoId)?.plate || "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, chartAccounts, initialValues, expense]);

  // Trava matemática: soma das parcelas (pagas + abertas) deve bater com o valor total.
  const parcelasSum = parcelas.reduce((s, p) => s + (Number(p.valor) || 0), 0);
  const parcelasMismatch = useParcelas && parcelas.length > 0 && Math.abs(parcelasSum - (Number(valorTotal) || 0)) > 0.009;

  const handleSave = async (opts?: { keepOpen?: boolean }): Promise<string | undefined> =>
    runSingleFlight(saveLockRef, async () => {
      setSaving(true);
      try {
        return await saveExpense(opts);
      } finally {
        setSaving(false);
      }
    });

  const saveExpense = async (opts?: { keepOpen?: boolean }): Promise<string | undefined> => {
    if (!empresaSelecionada) return void toast.error("Selecione a Empresa / Unidade");
    if (!planoContasId) return void toast.error("Selecione a conta contábil");
    if (accountVehicleError) return void toast.error(accountVehicleError);
    if (!descricao.trim()) return void toast.error("Informe a descrição");
    if (!valorTotal || Number(valorTotal) <= 0) return void toast.error("Informe o valor");
    if (!centroCusto) return void toast.error("Selecione o centro de custo");
    if (isReembolso && !reembolsoColaboradorId) return void toast.error("Selecione o motorista/colaborador do reembolso");
    if (!formaPagamento) return void toast.error("Selecione a forma de pagamento");
    if (favorecidoNome.trim() && !favorecidoId) {
      return void toast.error(
        `O favorecido "${favorecidoNome.trim()}" não tem cadastro vinculado. Selecione-o na busca ou cadastre-o pelo botão + antes de salvar.`,
        { duration: 6000 }
      );
    }
    if (useParcelas && parcelas.length > 0 && parcelasMismatch) return void toast.error("A soma das parcelas não bate com o valor total");
    // Peças vão para o veículo de destino, salvo quando todas entram no estoque
    const precisaVeiculoPecas = itensNota.length === 0 || itensNota.some(i => !i.estoque);
    if (composition === "pecas" && !veiculoId && !rateioAtivo && precisaVeiculoPecas) return void toast.error("Selecione o veículo de destino das peças");
    if (composition === "misto") {
      if (linkedServicePaid) return void toast.error("O serviço vinculado possui pagamentos. Edite essa conta separadamente para preservar os pagamentos.");
      if (nfseValorTotal <= 0) return void toast.error("Adicione os serviços executados e seus valores");
      if (!nfseFormaPagamento) return void toast.error("Selecione a forma de pagamento do serviço");
      if (nfseUseParcelas && Math.abs(nfseParcelas.reduce((sum, p) => sum + Number(p.valor), 0) - nfseValorTotal) > 0.01) return void toast.error("A soma das parcelas do serviço deve corresponder ao seu valor");
    }
    if (isMaintenanceType) {
      if (!mainVeiculoId) return void toast.error(rateioAtivo ? "Adicione os veículos do rateio" : "Selecione o veículo para manutenção");
      if (!tipoManutencao) return void toast.error("Selecione o tipo de manutenção");
      if (!hasNfse && !descricaoServico.trim()) return void toast.error("Informe a descrição do serviço");
      if (hasNfse && nfseFornecedorNome.trim() && !nfseFornecedorId) {
        return void toast.error(
          `O fornecedor da NFSe "${nfseFornecedorNome.trim()}" não tem cadastro vinculado. Selecione-o na busca ou cadastre-o antes de salvar.`,
          { duration: 6000 }
        );
      }

      if (!tipoServico) return void toast.error("Selecione o tipo do serviço");

      // O KM não pode ficar abaixo da leitura registrada até a data da despesa
      const kmFloor = await getVehicleKmFloorAtDate(mainVeiculoId, dataEmissao, expense?.id || autoSavedId);
      if (kmAtual && Number(kmAtual) > 0 && kmFloor && Number(kmAtual) < kmFloor.km) {
        return void toast.error(kmFloorMessage(kmFloor));
      }
    }

    const trimmedChave = chaveNfe.trim();
    if (trimmedChave) {
      const { data: existing } = await supabase.from("expenses").select("id").eq("chave_nfe", trimmedChave).is("deleted_at", null).maybeSingle();
      if (existing && existing.id !== expense?.id) return void toast.error("Já existe uma despesa com esta chave de NF-e.");
    }

    {
      const dups = await findDuplicateExpenses({
        selfId: expense?.id || autoSavedId || null,
        favorecidoId, fornecedorCnpj, documento: docFiscal,
        valor: Number(valorTotal) || null, vencimento: dataVencimento || null,
      });
      if (dups.length > 0 && !(await askDuplicate(dups))) return;
    }

    // Conta já paga parcialmente: trava e tratamento de desconto
    let descontoQuitacao = 0;
    let valorTotalFinal = Number(valorTotal);
    if (expense?.id) {
      const pagoAtual = paymentHistory.reduce((s, p: any) => s + Number(p.valor || 0) + Number(p.desconto || 0), 0);
      const totalOriginal = Number(expense.valor_total || 0);
      if (pagoAtual > 0) {
        if (valorTotalFinal < pagoAtual - 0.01) {
          return void toast.error(`O valor total não pode ser menor que o já pago (${formatCurrency(pagoAtual)}). Estorne um pagamento antes de reduzir.`);
        }
        const diferenca = Math.round((totalOriginal - valorTotalFinal) * 100) / 100;
        if (diferenca > 0.009) {
          const quitaComDesconto = valorTotalFinal <= pagoAtual + 0.01;
          const ok = await confirm({
            title: "Conta com pagamentos registrados",
            description: `Você reduziu o valor de ${formatCurrency(totalOriginal)} para ${formatCurrency(valorTotalFinal)}.\n\nDeseja lançar a diferença de ${formatCurrency(diferenca)} como DESCONTO obtido?${quitaComDesconto ? " A conta será baixada como paga." : ""}\n\nSe escolher "Apenas corrigir o valor", o total da conta será alterado sem registrar desconto.`,
            confirmLabel: "Lançar como desconto",
            cancelLabel: "Apenas corrigir o valor",
          });
          if (ok) { descontoQuitacao = diferenca; valorTotalFinal = totalOriginal; }
        }
      }
    }

    // Dados de manutenção já gravados numa conta sem a marcação são preservados enquanto a conta não mudar
    const preservaManutencao = !!expense && !isManutencao && expense.plano_contas_id === planoContasId && (!!expense.tipo_manutencao || (expense as { tipo_despesa?: string }).tipo_despesa === "manutencao");
    let removerManutencoes = false;
    if (expense?.id && !isMaintenanceType && !preservaManutencao) {
      const { data: registros, error: regErr } = await supabase.from("maintenances").select("id").eq("expense_id", expense.id);
      if (regErr) return void toast.error("Não foi possível conferir o histórico de manutenções: " + regErr.message);
      if (registros?.length) {
        const ok = await confirm({
          title: "Despesa deixa de ser manutenção",
          description: "Com esta alteração a despesa segue como despesa normal. O registro dela no histórico de manutenções do veículo será removido para o custo não contar duas vezes. Deseja continuar?",
          confirmLabel: "Continuar", cancelLabel: "Voltar",
        });
        if (!ok) return;
        removerManutencoes = true;
      }
    }

    // Derive tipo_despesa from account for backward compatibility
    const derivedTipoDespesa = isMaintenanceType ? "manutencao"
      : selectedAccount?.tipo_operacional === "combustivel" ? "combustivel"
      : "outros";

    const rErr = validarRateioPorModo({
      modo: rateioModo,
      itens: itensNota,
      rows: rateioRows,
      valorTotal: Number(valorTotal) || 0,
    });
    if (rErr) return void toast.error(rErr);

    setSaving(true);
    const payload: any = {
      empresa_id: empresaSelecionada || empresaId || null, unidade_id: empresaSelecionada || empresaId || null, descricao: descricao.trim(), tipo_despesa: derivedTipoDespesa,
      plano_contas_id: planoContasId || null, centro_custo: centroCusto,
      valor_total: valorTotalFinal, data_emissao: dataEmissao,
      data_vencimento: dataVencimento || null, forma_pagamento: formaPagamento || null,
      favorecido_nome: favorecidoNome.trim() || null, favorecido_id: favorecidoId || null,
      is_reembolso: isReembolso, reembolso_colaborador_id: isReembolso ? reembolsoColaboradorId : null,
      reembolso_colaborador_nome: isReembolso ? reembolsoColaboradorNome : null,
      documento_fiscal_numero: docFiscal.trim() || null, chave_nfe: trimmedChave || null,
      origem: documentoImportado ? "xml" : "manual",
      observacoes: observacoes.trim() || null, veiculo_placa: veiculoPlaca.trim() || null,
      litros: litros ? Number(litros) : null,
      numero_multa: numeroMulta.trim() || null, documento_fiscal_importado: documentoImportado,
      numero_cheque: formaPagamento === "cheque" ? (numeroCheque.trim() || null) : null,
      xml_original: xmlOriginal, fornecedor_cnpj: fornecedorCnpj.trim() || null,
      veiculo_id: isMaintenanceType ? (mainVeiculoId || null) : (rateioAtivo ? null : (veiculoId || null)),
      tipo_manutencao: isMaintenanceType ? tipoManutencao : null,
      km_atual: isMaintenanceType && kmAtual ? Number(kmAtual) : null,
      fornecedor_mecanica: isMaintenanceType ? (fornecedorMecanica.trim() || null) : null,
      tempo_parado: isMaintenanceType ? (tempoParado.trim() || null) : null,
      proxima_manutencao_km: isMaintenanceType && proximaManutencaoKm ? Number(proximaManutencaoKm) : null,
    };

    if (preservaManutencao) {
      for (const campo of ["tipo_despesa", "tipo_manutencao", "km_atual", "fornecedor_mecanica", "tempo_parado", "proxima_manutencao_km"]) delete payload[campo];
    }

    let expenseId = expense?.id || autoSavedId || undefined;

    if (expenseId) {
      const { error } = await supabase.from("expenses").update(payload).eq("id", expenseId);
      if (error) {
        toast.error(error.message.includes("idx_expenses_chave_nfe_unique") ? "Chave NF-e duplicada" : error.message);
        setSaving(false); return;
      }
      if (descontoQuitacao > 0) {
        const { error: dErr } = await supabase.from("expense_payments" as any).insert({
          expense_id: expenseId, valor: 0, desconto: descontoQuitacao, juros: 0,
          forma_pagamento: "desconto", data_pagamento: getLocalDateISO(),
          observacoes: "Desconto obtido na quitação", created_by: user?.id, skip_cashflow: true,
        } as any);
        if (dErr) { toast.error("Conta salva, mas o desconto não foi lançado: " + dErr.message); setSaving(false); return; }
      }
    } else {
      payload.created_by = user?.id;
      const { data, error } = await supabase.from("expenses").insert(payload).select("id").single();
      if (error) {
        toast.error(error.message.includes("idx_expenses_chave_nfe_unique") ? "Chave NF-e duplicada" : error.message);
        setSaving(false); return;
      }
      expenseId = data.id;
    }

    // Rateio por veículo (múltiplos veículos)
    if (expenseId) {
      try {
        await saveRateio({ expense_id: expenseId }, rateioAtivo ? rateioRows : [], user?.id);
      } catch (e: any) {
        toast.warning("Despesa salva, mas houve erro ao gravar o rateio: " + (e?.message || ""));
      }
    }

    if (expenseId) {
      await supabase.from("expense_items").delete().eq("expense_id", expenseId);
      if (composition !== "servico" && itensNota.length > 0) await supabase.from("expense_items").insert(itensNota.map(item => ({
        expense_id: expenseId, descricao: item.descricao, quantidade: item.quantidade,
        valor_unitario: item.valor_unitario, valor_total: item.valor_total,
        ncm: item.ncm || null, cfop: item.cfop || null, unidade: item.unidade || null,
        destinado_estoque: !!item.estoque,
        codigo: item.codigo || null,
        stock_item_id: item.estoque ? (item.stock_item_id || null) : null,
        veiculo_id: rateioPorItem && !item.estoque ? (item.veiculo_id || null) : null,
      })));
    }

    // Save installments + boleto PDF (split per page)
    if (expenseId) {
      if (useParcelas && parcelas.length > 0) {
        // Separate paid vs pending installments
        const paidParcelas = parcelas.filter(p => p.status === "pago" && p.id);
        const pendingParcelas = parcelas.filter(p => p.status !== "pago");

        // Edição: nunca apaga/recria. Só remove parcelas abertas que o usuário retirou da grade
        // e que não têm nenhum pagamento parcial vinculado.
        if (isEditing) {
          const keptIds = new Set(parcelas.filter(p => p.id).map(p => p.id!));
          const removed = loadedInstallmentIds.current.filter(id => !keptIds.has(id));
          if (removed.length > 0) {
            const { data: withPay } = await supabase.from("expense_payments").select("installment_id").in("installment_id", removed);
            const blocked = new Set(((withPay as any[]) || []).map(r => r.installment_id));
            const deletable = removed.filter(id => !blocked.has(id));
            if (deletable.length > 0) await supabase.from("expense_installments" as any).delete().in("id", deletable).neq("status", "pago");
            if (blocked.size > 0) toast.warning("Parcelas com pagamento parcial não foram removidas.");
          }
        } else {
          await supabase.from("expense_installments" as any).delete().eq("expense_id", expenseId);
        }

        // Split PDF into individual pages and upload each (only for pending)
        let boletoPaths: (string | null)[] = pendingParcelas.map(() => null);

        if (boletoPdfFile) {
          try {
            const pageBlobs = await splitPdfPages(boletoPdfFile);
            const ts = Date.now();
            for (let i = 0; i < pendingParcelas.length; i++) {
              if (i < pageBlobs.length) {
                const path = `boletos/${expenseId}/${ts}_parcela_${i + 1}.pdf`;
                const { error: upErr } = await supabase.storage
                  .from("payment-receipts")
                  .upload(path, pageBlobs[i], { upsert: true, contentType: "application/pdf" });
                if (!upErr) boletoPaths[i] = path;
              }
            }
            if (pageBlobs.length < pendingParcelas.length) {
              toast.info(`PDF tem ${pageBlobs.length} página(s) para ${pendingParcelas.length} parcelas pendentes. Parcelas excedentes ficaram sem boleto.`);
            }
          } catch (err: any) {
            console.error("Erro ao dividir PDF:", err);
            toast.warning("Não foi possível dividir o PDF por parcela. Boletos não anexados.");
          }
        } else if (boletoPdfExistingUrl) {
          pendingParcelas.forEach((p, idx) => {
            if (p.boleto_url) boletoPaths[idx] = p.boleto_url;
          });
        }

        // UPDATE cirúrgico das abertas existentes (por ID, nunca as pagas); INSERT só das novas.
        const totalParcelasFinal = parcelas.length;
        const toInsert: any[] = [];
        for (let i = 0; i < pendingParcelas.length; i++) {
          const p = pendingParcelas[i];
          if (isEditing && p.id) {
            const { error: upErr } = await supabase.from("expense_installments" as any)
              .update({ valor: Number(p.valor) || 0, data_vencimento: p.data_vencimento, numero_parcela: p.numero, total_parcelas: totalParcelasFinal, boleto_url: boletoPaths[i] ?? p.boleto_url ?? null } as any)
              .eq("id", p.id).eq("expense_id", expenseId).neq("status", "pago");
            if (upErr) toast.error(`Parcela ${p.numero}: ${upErr.message}`);
          } else {
            toInsert.push({ expense_id: expenseId, numero_parcela: p.numero, total_parcelas: totalParcelasFinal, valor: Number(p.valor) || 0, data_vencimento: p.data_vencimento, status: "pendente", boleto_url: boletoPaths[i] });
          }
        }
        if (toInsert.length > 0) await supabase.from("expense_installments" as any).insert(toInsert);
        // Keep paid parcelas total_parcelas in sync with the current configuration
        if (paidParcelas.length > 0) {
          await supabase.from("expense_installments" as any)
            .update({ total_parcelas: totalParcelasFinal } as any)
            .in("id", paidParcelas.map(p => p.id!));
        }
      } else {
        // If parcelas disabled, only delete pending ones
        if (isEditing) {
          await supabase.from("expense_installments" as any).delete().eq("expense_id", expenseId).neq("status", "pago");
        } else {
          await supabase.from("expense_installments" as any).delete().eq("expense_id", expenseId);
        }
      }
    }

    if (expenseId && removerManutencoes) {
      const { error: delErr } = await supabase.from("maintenances").delete().eq("expense_id", expenseId);
      if (delErr) toast.warning("Despesa salva, mas o registro no histórico de manutenções não foi removido: " + delErr.message);
    }

    // Peças destinadas ao estoque ficam fora da manutenção do veículo
    const operationalItems = composition === "misto" ? itensNota : composition === "pecas" ? itensNota.filter(i => !i.estoque) : itensManutencao;
    if (expenseId && isMaintenanceType && operationalItems.length > 0) {
      await supabase.from("expense_maintenance_items" as any).delete().eq("expense_id", expenseId);
      await supabase.from("expense_maintenance_items" as any).insert(operationalItems.map(item => ({
        expense_id: expenseId, tipo: composition === "servico" ? "servico" : "peca", descricao: item.descricao,
        quantidade: item.quantidade, valor_unitario: item.valor_unitario, valor_total: item.valor_total,
      })));
    }

    // Auto-create/update maintenance record
    if (expenseId && isMaintenanceType && mainVeiculoId) {
      // Aggregate total: parts (NFe) + services (NFSe)
      const custoTotal = composition === "pecas" ? Math.round((combinedTotal - valorEstoqueItens) * 100) / 100 : combinedTotal;
      // Use NFSe date as maintenance date when available, otherwise use emission date
      const dataManutencao = hasNfse && nfseDataEmissao ? nfseDataEmissao : dataEmissao;
      // Build description combining parts and services
      const partsDesc = operationalItems.length > 0
        ? operationalItems.map(i => i.descricao).join(", ")
        : descricao.trim();
      const servicesDesc = hasNfse && nfseItens.length > 0
        ? nfseItens.map(i => i.descricao).join(", ")
        : "";
      const fullDesc = servicesDesc
        ? `Peças: ${partsDesc} | Serviço: ${servicesDesc}`
        : descricaoServico.trim() || partsDesc;

      const maintenancePayload: any = {
        veiculo_id: mainVeiculoId,
        expense_id: expenseId,
        data_manutencao: dataManutencao,
        odometro: Number(kmAtual) || 0,
        tipo_manutencao: tipoManutencao,
        descricao: fullDesc || descricao.trim() || "Manutenção",
        custo_total: custoTotal,
        fornecedor: hasNfse ? (nfseFornecedorNome.trim() || null) : (favorecidoNome.trim() || fornecedorMecanica.trim() || null),
        status: "realizada",
        proxima_manutencao_km: proximaManutencaoKm ? Number(proximaManutencaoKm) : null,
        data_proxima_manutencao: dataProximaManutencao || null,
        created_by: user?.id,
      };

      const rateioMaint = rateioAtivo ? rateioRows.filter(r => r.veiculo_id && Number(r.valor_rateado) > 0) : [];
      const baseRateio = rateioMaint.reduce((acc, r) => acc + Number(r.valor_rateado), 0);
      const { data: existingList } = await supabase
        .from("maintenances" as any)
        .select("id")
        .eq("expense_id", expenseId);
      const existingMaint = rateioMaint.length === 0 && (existingList as any[] || []).length === 1 ? (existingList as any[])[0] : null;

      if (rateioMaint.length > 0 || (existingList as any[] || []).length > 1) {
        // Rateio: um registro de manutenção por veículo, com custo proporcional
        await supabase.from("maintenances" as any).delete().eq("expense_id", expenseId);
        const rows = rateioMaint.length > 0
          ? rateioMaint.map(r => ({ ...maintenancePayload, veiculo_id: r.veiculo_id,
              odometro: r.veiculo_id === mainVeiculoId ? maintenancePayload.odometro : 0,
              custo_total: Math.round((custoTotal * Number(r.valor_rateado) / (baseRateio || 1)) * 100) / 100 }))
          : [maintenancePayload];
        const { error: mErr } = await supabase.from("maintenances" as any).insert(rows);
        if (mErr) { console.error("[maintenance rateio]", mErr); toast.warning("Despesa salva, mas falhou ao registrar o histórico de manutenções: " + mErr.message); }
      } else if (existingMaint) {
        const { error: mErr } = await supabase.from("maintenances" as any).update(maintenancePayload).eq("id", (existingMaint as any).id);
        if (mErr) { console.error("[maintenance update]", mErr); toast.warning("Despesa salva, mas falhou ao atualizar histórico de manutenção: " + mErr.message); }
      } else {
        const { error: mErr } = await supabase.from("maintenances" as any).insert(maintenancePayload);
        if (mErr) { console.error("[maintenance insert]", mErr); toast.warning("Despesa salva, mas falhou ao registrar no histórico de manutenções: " + mErr.message); }
      }
    }

    // Create second expense for NFSe/Ordem de Serviço if enabled
    if (hasNfse && nfseValorTotal > 0) {
      const nfseDescStr = nfseItens.map(i => i.descricao).join(", ");
      const nfsePayload: any = {
        empresa_id: empresaSelecionada || empresaId || null,
        descricao: nfseDescStr || `NFSe ${nfseNumero} - Serviço`,
        tipo_despesa: isMaintenanceType ? "manutencao" : (selectedAccount?.tipo_operacional || "outros"),
        plano_contas_id: planoContasId || null,
        centro_custo: centroCusto,
        valor_total: nfseValorTotal,
        data_emissao: nfseDataEmissao || dataEmissao,
        data_vencimento: nfseDataVencimento || null,
        forma_pagamento: nfseFormaPagamento || null,
        favorecido_nome: nfseFornecedorNome.trim() || fornecedorMecanica.trim() || null,
        favorecido_id: nfseFornecedorId || null,
        documento_fiscal_numero: nfseNumero.trim() || null,
        origem: "manual",
        observacoes: nfseObservacoes.trim() || (isMaintenanceType ? `Vinculado à manutenção - ${descricaoServico.trim() || descricao.trim()}` : `NFSe ${nfseNumero} - ${descricao.trim()}`),
        veiculo_id: isMaintenanceType ? (mainVeiculoId || null) : null,
        tipo_manutencao: isMaintenanceType ? tipoManutencao : null,
        km_atual: isMaintenanceType && kmAtual ? Number(kmAtual) : null,
        fornecedor_mecanica: isMaintenanceType ? (fornecedorMecanica.trim() || null) : null,
        created_by: user?.id,
      };

      const serviceQuery = linkedNfseId
        ? supabase.from("expenses").update(nfsePayload).eq("id", linkedNfseId)
        : supabase.from("expenses").insert(nfsePayload);
      const { data: nfseData, error: nfseError } = await serviceQuery.select("id").single();
      if (nfseError) {
        console.error("Erro ao criar despesa NFSe:", nfseError);
        if (expenseId && !expense) setAutoSavedId(expenseId);
        setSaving(false); toast.error("As peças foram salvas, mas o serviço não foi salvo. Confira os dados e tente novamente."); return;
      } else if (nfseData) {
        setLinkedNfseId(nfseData.id);
        await supabase.from("expense_maintenance_items").delete().eq("expense_id", nfseData.id);
        await supabase.from("expense_maintenance_items").insert(nfseItens.map(item => ({ ...item, expense_id: nfseData.id, tipo: "servico" })));
        // Link NFSe expense to maintenance record
        if (expenseId) {
          await supabase.from("maintenances" as any).update({ nfse_expense_id: nfseData.id }).eq("expense_id", expenseId);
        }
        // Save NFSe installments if any
        if (nfseUseParcelas && nfseParcelas.length > 0) {
          if (linkedNfseId) await supabase.from("expense_installments").delete().eq("expense_id", linkedNfseId).neq("status", "pago");
          let nfseBoletoPaths: (string | null)[] = nfseParcelas.map(() => null);
          if (nfseBoletoPdfFile) {
            try {
              const pageBlobs = await splitPdfPages(nfseBoletoPdfFile);
              const ts = Date.now();
              for (let i = 0; i < nfseParcelas.length; i++) {
                if (i < pageBlobs.length) {
                  const path = `boletos/${nfseData.id}/${ts}_parcela_${i + 1}.pdf`;
                  const { error: upErr } = await supabase.storage
                    .from("payment-receipts")
                    .upload(path, pageBlobs[i], { upsert: true, contentType: "application/pdf" });
                  if (!upErr) nfseBoletoPaths[i] = path;
                }
              }
              if (pageBlobs.length < nfseParcelas.length) {
                toast.info(`PDF tem ${pageBlobs.length} página(s) para ${nfseParcelas.length} parcelas NFSe. Parcelas excedentes ficaram sem boleto.`);
              }
            } catch (err: any) {
              console.error("Erro ao dividir PDF NFSe:", err);
              toast.warning("Não foi possível dividir o PDF por parcela NFSe.");
            }
          }
          await supabase.from("expense_installments" as any).insert(nfseParcelas.map((p, i) => ({
            expense_id: nfseData.id,
            numero_parcela: p.numero,
            total_parcelas: nfseParcelas.length,
            valor: Number(p.valor) || 0,
            data_vencimento: p.data_vencimento,
            status: "pendente",
            boleto_url: nfseBoletoPaths[i],
          })));
        }
      }
    }

    setSaving(false);
    if (opts?.keepOpen) {
      if (expenseId && !expense) setAutoSavedId(expenseId);
      return expenseId;
    }
    toast.success(expense || autoSavedId ? "Despesa atualizada" : hasNfse ? "Peças e serviço salvos com sucesso" : "Despesa criada");
    onOpenChange(false);
    onSaved(expenseId);
    return expenseId;
  };

  // Emissão de cheque: salva a conta a pagar antes e, ao concluir o cheque,
  // grava o número/vencimento e fecha o formulário já salvo.
  const handleGerarCheque = async () => {
    if (!Number(valorTotal)) return toast.error("Informe o valor da despesa antes de emitir o cheque");
    const id = await handleSave({ keepOpen: true });
    if (!id) return;
    setCheckExpenseId(id);
    setCheckDialogOpen(true);
  };

  const chequeHistoricoParcela = (numero: number, total: number) => `${descricao} - Parcela ${numero}/${total}`;

  // Cheque por parcela: salva a despesa (mantém aberta) e emite um cheque com o valor/vencimento da parcela
  const handleGerarChequeParcela = async (numero: number) => {
    const p = parcelas.find(x => x.numero === numero);
    if (!p || !(Number(p.valor) > 0)) return toast.error("Informe o valor da parcela antes de emitir o cheque");
    const id = await handleSave({ keepOpen: true });
    if (!id) return;
    const { data: inst } = await supabase.from("expense_installments" as any)
      .select("id, data_vencimento, valor").eq("expense_id", id).eq("numero_parcela", numero).maybeSingle();
    setCheckExpenseId(id);
    setCheckParcela({
      id: (inst as any)?.id ?? null, numero, total: parcelas.length,
      valor: Number((inst as any)?.valor ?? p.valor) || 0,
      data: (inst as any)?.data_vencimento || p.data_vencimento,
    });
    setCheckDialogOpen(true);
  };

  // Carrega os cheques já emitidos por parcela (edição)
  useEffect(() => {
    const id = expense?.id || autoSavedId;
    if (!open || !id || formaPagamento !== "cheque") return;
    (supabase.from("cheques" as any) as any).select("numero_cheque, historico").eq("expense_id", id).neq("status", "cancelado")
      .then(({ data }: any) => {
        const map: Record<number, string> = {};
        ((data as any[]) || []).forEach(c => {
          const m = /Parcela (\d+)\/\d+$/.exec(c.historico || "");
          if (m) map[Number(m[1])] = c.numero_cheque || "s/ nº";
        });
        setChequesParcela(map);
      });
  }, [open, expense?.id, autoSavedId, formaPagamento]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleChequeSaved = async (n: string, info?: { predatado: boolean; dataVencimento: string | null }) => {
    if (checkParcela) {
      const { numero } = checkParcela;
      setChequesParcela(prev => ({ ...prev, [numero]: n || "s/ nº" }));
      if (info?.predatado && info.dataVencimento) {
        setParcelas(prev => prev.map(p => p.numero === numero ? { ...p, data_vencimento: info.dataVencimento! } : p));
      }
      return;
    }
    setNumeroCheque(n);
    if (info?.predatado && info.dataVencimento) setDataVencimento(info.dataVencimento);
    const id = checkExpenseId;
    if (!id) return;
    const upd: any = { numero_cheque: n || null };
    if (info?.predatado && info.dataVencimento) upd.data_vencimento = info.dataVencimento;
    const { error } = await supabase.from("expenses").update(upd).eq("id", id);
    if (error) return toast.error("Cheque salvo, mas não foi possível atualizar a conta: " + error.message);
    toast.success("Conta a pagar salva com o cheque");
    setAutoSavedId(null);
    setCheckExpenseId(null);
    onOpenChange(false);
    onSaved(id);
  };

  const isCategoryWithVehicle = selectedAccount?.tipo_operacional === "combustivel";
  const showFuelFields = isCategoryCombustivel;

  const formaLabel = (v: string) => FORMA_PAGAMENTO_OPTIONS.find(o => o.value === v)?.label || v;

  return (
    <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isEditing ? "Editar" : "Nova"} Despesa
            {isEditing && documentoImportado && (
              <Badge variant="secondary" className="text-[10px]"><FileText className="h-3 w-3 mr-1" />XML</Badge>
            )}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {planoContasId && composition !== "geral" && (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              {composition === "servico" ? <Wrench className="h-3.5 w-3.5" /> : <Package className="h-3.5 w-3.5" />}
              Conta marcada como manutenção: <strong className="text-foreground">{composition === "servico" ? "Serviço" : composition === "pecas" ? "Peças" : "Peças e serviço"}</strong>
            </div>
          )}
          {/* Input mode selector */}
          <div className="flex gap-2">
            <Button
              variant={inputMode === "manual" ? "default" : "outline"}
              size="sm"
              className="flex-1 gap-1.5"
              onClick={() => setInputMode("manual")}
            >
              <FileText className="h-3.5 w-3.5" /> Manual
            </Button>
            <Button
              variant={inputMode === "xml" ? "default" : "outline"}
              size="sm"
              className="flex-1 gap-1.5"
              onClick={() => setInputMode("xml")}
            >
              <Upload className="h-3.5 w-3.5" /> Importar XML
            </Button>
          </div>

          {inputMode === "xml" && (
            <div className="border-2 border-dashed rounded-lg p-4 text-center space-y-1.5">
              <Upload className="h-6 w-6 mx-auto text-muted-foreground" />
              <p className="text-xs text-muted-foreground">XML da NF-e de peças (várias notas do mesmo fornecedor, de uma vez ou uma por vez)</p>
              <input ref={fileInputRef} type="file" accept=".xml" multiple onChange={handleXmlImport} className="hidden" />
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Button variant="outline" size="sm" onClick={() => { appendXmlRef.current = false; fileInputRef.current?.click(); }}>{isEditing || notasImportadas.length ? "Reimportar XML" : "Selecionar XML"}</Button>
                {notasImportadas.length > 0 && (
                  <Button variant="default" size="sm" className="gap-1" onClick={() => { appendXmlRef.current = true; fileInputRef.current?.click(); }}>
                    <Plus className="h-3.5 w-3.5" /> Adicionar próxima nota
                  </Button>
                )}
                {documentoImportado && <Badge variant="default">Importado ✓</Badge>}
              </div>
              {notasImportadas.length > 0 && (
                <p className="text-[11px] text-muted-foreground">
                  {notasImportadas.length} nota(s): {notasImportadas.map(n => `NF ${n.numero_nota}`).join(", ")}
                </p>
              )}
            </div>
          )}

          {/* ═══ 1. Identificação ═══ */}
          {/* ── Conta Contábil (Plano de Contas) ── */}
          <div className="space-y-1.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label className="text-xs flex items-center gap-1">
                  <FolderTree className="h-3 w-3 text-primary" /> Conta Contábil *
                </Label>
                <PlanoContasCombobox
                  selectedNameOnly
                  value={planoContasId}
                  onChange={(id) => {
                    setPlanoContasId(id);
                    const acc = chartAccounts.find(c => c.id === id);
                    if (acc?.centro_custo_default) setCentroCusto(acc.centro_custo_default);
                    if (!linkedNfseId) {
                      const mode = compositionFromAccount(acc, itensNota.length > 0);
                      if (mode !== composition) selectComposition(mode, acc);
                    }
                  }}
                  options={allowedChartAccounts}
                  optionFilter={(account) => !expenseAccountVehicleError(account, expenseVehicles, [...chartAccounts, account])}
                  onCreated={(option) => {
                    const created: ChartAccount = {
                      ...option,
                      tipo: option.tipo || "despesa",
                      conta_pai_id: option.conta_pai_id ?? null,
                    };
                    setChartAccounts(previous => previous.some(account => account.id === created.id)
                      ? previous
                      : [...previous, created]);
                  }}
                />
                <p className={`mt-1.5 text-[11px] leading-relaxed ${accountVehicleError ? "text-destructive" : "text-muted-foreground"}`}>
                  {accountVehicleError || accountVehicleHint || "Ao escolher uma placa, a lista de contas será filtrada pela categoria do veículo."}
                </p>

              </div>
              <EmpresaSelect value={empresaSelecionada} onChange={setEmpresaSelecionada} />
              <div className="sm:col-span-2">
                <Label className="text-xs">Descrição *</Label>
                <Input value={descricao} onChange={e => setDescricao(maskSentence(e.target.value))} placeholder="Ex: Troca de óleo..." className="h-9" />
              </div>
            </div>

            {/* Hierarchical path display */}
            {selectedAccount && (
              <div className="flex items-start gap-2 rounded-md bg-muted/60 px-3 py-2">
                <FolderTree className="h-3.5 w-3.5 text-muted-foreground mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <p className="text-[10px] text-muted-foreground font-medium">Hierarquia</p>
                  <p className="text-xs text-foreground truncate" title={getChartPath(planoContasId)}>
                    {getChartPath(planoContasId) || "—"}
                  </p>
                  <p className="text-[10px] text-muted-foreground font-mono">{getChartCode(planoContasId)}</p>
                </div>
              </div>
            )}
          </div>

          {/* ── Favorecido + CNPJ ── */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-xs">Favorecido</Label>
              <PersonSearchInput
                categories={["fornecedor", "cliente", "proprietario", "motorista", "colaborador", "banco"]}
                searchContacts={informalSupplier}
                placeholder="Buscar pessoa..."
                selectedName={favorecidoNome || undefined}
                onSelect={p => { setFavorecidoNome(p.full_name); setFavorecidoId(p.id); setFavorecidoCategory(p.category || null); if (p.cnpj || (p as any).cpf) setFornecedorCnpj(maskDocument(p.cnpj || (p as any).cpf)); }}
                onClear={() => { setFavorecidoNome(""); setFavorecidoId(null); setFavorecidoCategory(null); }}
                endAction={
                  <button
                    type="button"
                    onClick={() => setShowCreateFornecedor(true)}
                    className="text-muted-foreground hover:text-primary transition-colors"
                    title="Cadastrar fornecedor"
                  >
                    <UserPlus className="h-4 w-4" />
                  </button>
                }
              />
            </div>
            <div>
              <Label className="text-xs">CPF/CNPJ Fornecedor</Label>
              <Input value={fornecedorCnpj} onChange={e => setFornecedorCnpj(maskDocument(e.target.value))} placeholder="CPF ou CNPJ" className="h-9" />
            </div>
          </div>

          <div className="space-y-2 border-t border-border pt-3">
            <div className="flex items-center gap-2">
              <Switch id="expense-reimbursement" checked={isReembolso} disabled={reembolsoLocked} onCheckedChange={(checked) => { setIsReembolso(checked); if (!checked) { setReembolsoColaboradorId(null); setReembolsoColaboradorNome(""); } }} />
              <Label htmlFor="expense-reimbursement" className="text-xs">Pago pelo colaborador (Reembolso)</Label>
            </div>
            {isReembolso && <div>
              <Label className="text-xs">Motorista / Colaborador do reembolso *</Label>
              {reembolsoLocked ? <Input value={reembolsoColaboradorNome} disabled className="h-9" /> : <PersonSearchInput categories={["motorista", "colaborador"]} placeholder="Buscar motorista ou colaborador..." selectedName={reembolsoColaboradorNome || undefined} onSelect={p => { setReembolsoColaboradorId(p.id); setReembolsoColaboradorNome(p.full_name); }} onClear={() => { setReembolsoColaboradorId(null); setReembolsoColaboradorNome(""); }} />}
              {expense?.reembolso_folha_item_id && <p className="text-xs text-muted-foreground mt-1">Reembolso reservado na folha</p>}
            </div>}
          </div>

          {/* Fuel suggestion */}
          {showFuelSuggestion && unfueledRecords.length > 0 && (
            <Card className="border-primary/30 bg-primary/5">
              <CardContent className="p-3">
                <div className="flex items-center gap-2 mb-2">
                  <Fuel className="h-4 w-4 text-primary" />
                  <span className="text-xs font-medium">Abastecimentos não faturados</span>
                </div>
                <p className="text-[10px] text-muted-foreground mb-2">
                  Existem {unfueledRecords.length} abastecimentos pendentes. Use o módulo de Abastecimentos para gerar contas a pagar em lote.
                </p>
                <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => {
                  window.location.href = "/admin/fuelings";
                }}>
                  Ir para Abastecimentos
                </Button>
              </CardContent>
            </Card>
          )}

          {/* ═══ 2. Composição do valor ═══ */}
          {composition === "pecas" && !isMaintenanceType && (!rateioAtivo ? <div>
            <Label className="text-xs">Veículo de destino *</Label>
            <Select value={veiculoId || ""} onValueChange={(id) => { setVeiculoId(id); setVeiculoPlaca(fleetVehicles.find(v => v.id === id)?.plate || ""); }}>
              <SelectTrigger className="h-9"><SelectValue placeholder="Selecione o veículo" /></SelectTrigger>
              <SelectContent><VehicleSelectGroups vehicles={fleetVehicles} render={v => <SelectItem key={v.id} value={v.id}>{v.plate} — {v.brand} {v.model}</SelectItem>} /></SelectContent>
            </Select>
          
            <Button type="button" variant="outline" size="sm" className="h-7 mt-1.5 text-[11px] gap-1"
              onClick={() => setRateioPerguntaAberta(true)}>
              <Split className="h-3 w-3" /> Ratear entre múltiplos veículos
            </Button>
          </div> : (
            <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 space-y-2">
              <VehicleRateioEditor rows={rateioRows} onChange={setRateioRows} vehicles={fleetVehicles} valorTotal={valorRateavel} readOnly={rateioPorItem} />
              <p className="text-[10px] text-muted-foreground">
                {rateioPorItem ? "Rateio por item: o valor de cada veículo vem dos itens escolhidos para ele na lista de peças." + avisoEstoqueRateio : "Rateio por valor: informe quanto cada veículo paga do total."}
              </p>
              <Button type="button" variant="ghost" size="sm" className="h-7 text-[11px]" onClick={cancelarRateio}>
                Cancelar rateio e usar um único veículo
              </Button>
            </div>
          ))}
          {/* Manual item entry (non-maintenance) */}
          {composition !== "servico" && (
            <div className={`rounded-lg border p-3 transition-colors ${manualItemsEnabled ? "border-primary/50 bg-primary/5" : "border-border"}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileText className={`h-4 w-4 ${manualItemsEnabled ? "text-primary" : "text-muted-foreground"}`} />
                  <div>
                    <Label className="text-xs font-medium" htmlFor="manual-items-toggle">{usesParts ? "Peças — NF-e / Recibo / Notinha" : "Itens da despesa"}</Label>
                  </div>
                </div>
                {!usesParts && <Switch id="manual-items-toggle" checked={manualItemsEnabled} onCheckedChange={setManualItemsEnabled} />}
              </div>

              {(manualItemsEnabled || usesParts) && (
                <div className="mt-3 space-y-2">
                  <div className="flex flex-col sm:flex-row gap-1.5" onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          if (!newItemDesc.trim()) return toast.error("Informe a descrição do item");
                          if (!newItemValor || Number(newItemValor) <= 0) return toast.error("Informe o valor");
                          const qtd = Number(newItemQtd) || 1;
                          const vu = Number(newItemValor);
                          setItensNota(prev => [...prev, { descricao: newItemDesc.trim(), quantidade: qtd, valor_unitario: vu, valor_total: qtd * vu, ncm: "", cfop: "", unidade: "UN", estoque: !!stockEntry }]);
                          setNewItemDesc(""); setNewItemQtd("1"); setNewItemValor("");
                        }
                      }}>
                        <Input className="flex-1 h-9 min-w-0" value={newItemDesc} onChange={e => setNewItemDesc(maskSentence(e.target.value))} placeholder={usesParts ? "Descrição da peça" : "Descrição do item"} />
                        <div className="flex gap-1.5">
                          <Input className="w-[60px] h-9" type="number" value={newItemQtd} onChange={e => setNewItemQtd(e.target.value)} placeholder="Qtd" />
                          <Input className="w-[90px] h-9" value={newItemValor ? maskCurrency(String(Math.round(parseFloat(newItemValor) * 100))) : ""} onChange={e => setNewItemValor(unmaskCurrency(e.target.value))} placeholder="Valor" />
                          <Button type="button" variant="outline" size="icon" className="h-9 w-9 shrink-0" aria-label="Adicionar peça" onClick={() => {
                            if (!newItemDesc.trim()) return toast.error("Informe a descrição do item");
                            if (!newItemValor || Number(newItemValor) <= 0) return toast.error("Informe o valor");
                            const qtd = Number(newItemQtd) || 1;
                            const vu = Number(newItemValor);
                            setItensNota(prev => [...prev, { descricao: newItemDesc.trim(), quantidade: qtd, valor_unitario: vu, valor_total: qtd * vu, ncm: "", cfop: "", unidade: "UN", estoque: !!stockEntry }]);
                            setNewItemDesc(""); setNewItemQtd("1"); setNewItemValor("");
                          }}><Plus className="h-4 w-4" /></Button>
                        </div>
                  </div>

                  {/* Items da Nota */}
                  {itensNota.length > 0 && (
                    <div>
                      <Label className="text-xs mb-1 block">Itens da Nota ({itensNota.length})</Label>
                      <div className="border rounded-md overflow-x-auto max-h-[200px] overflow-y-auto">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead className="text-[10px]">Descrição</TableHead>
                              <TableHead className="text-[10px] text-right">Qtd</TableHead>
                              <TableHead className="text-[10px] text-right">Vl. Unit.</TableHead>
                              <TableHead className="text-[10px] text-right">Total</TableHead>
                              {rateioPorItem && <TableHead className="text-[10px] w-[120px]">Veículo</TableHead>}
                              <TableHead className="text-[10px] w-[56px] text-center">Estoque</TableHead>
                              <TableHead className="text-[10px] w-[32px]"></TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {itensNota.map((item, idx) => (
                              <TableRow key={idx}>
                                <TableCell className="text-[11px] max-w-[260px]">
                                  <div className="truncate" title={item.descricao}>{item.descricao}</div>
                                  {item.estoque && (
                                    <Select value={item.stock_item_id || "__novo"}
                                      onValueChange={(v) => setItensNota(prev => prev.map((it, i) => i === idx ? { ...it, stock_item_id: v === "__novo" ? null : v } : it))}>
                                      <SelectTrigger className="h-6 mt-0.5 text-[10px]" aria-label="Peça do cadastro">
                                        <SelectValue />
                                      </SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="__novo" className="text-xs">+ Cadastrar como nova peça</SelectItem>
                                        {catalog.map(c => <SelectItem key={c.id} value={c.id} className="text-xs">{c.codigo ? `${c.codigo} — ` : ""}{c.descricao}</SelectItem>)}
                                      </SelectContent>
                                    </Select>
                                  )}
                                </TableCell>
                                <TableCell className="text-[11px] text-right">{item.quantidade}</TableCell>
                                <TableCell className="text-[11px] text-right font-mono">{formatCurrency(item.valor_unitario)}</TableCell>
                                <TableCell className="text-[11px] text-right font-mono">{formatCurrency(item.valor_total)}</TableCell>
                                {rateioPorItem && (
                                  <TableCell>
                                    {item.estoque ? (
                                      <span className="text-[10px] italic text-muted-foreground">No estoque</span>
                                    ) : (
                                      <Select value={item.veiculo_id || "__none__"}
                                        onValueChange={(v) => setItensNota(prev => prev.map((it, i) => i === idx ? { ...it, veiculo_id: v === "__none__" ? null : v } : it))}>
                                        <SelectTrigger className="h-6 text-[10px]" aria-label="Veículo do item"><SelectValue /></SelectTrigger>
                                        <SelectContent>
                                          <SelectItem value="__none__" className="text-xs">— Veículo —</SelectItem>
                                          <VehicleSelectGroups vehicles={fleetVehicles} render={v => <SelectItem key={v.id} value={v.id} className="text-xs">{v.plate}</SelectItem>} />
                                        </SelectContent>
                                      </Select>
                                    )}
                                  </TableCell>
                                )}
                                <TableCell className="text-center">
                                  <Button type="button" variant={item.estoque ? "default" : "outline"} size="icon" className="h-6 w-6"
                                    aria-label={item.estoque ? "Item vai para o estoque" : "Enviar item para o estoque"} aria-pressed={!!item.estoque}
                                    title={item.estoque ? "Vai para o estoque — clique para desmarcar" : "Marcar para entrar no estoque"}
                                    onClick={() => setItensNota(prev => prev.map((it, i) => {
                                      if (i !== idx) return it;
                                      const next = !it.estoque;
                                      // Item de estoque não pertence a nenhum veículo
                                      return { ...it, estoque: next, stock_item_id: undefined, veiculo_id: next ? null : it.veiculo_id };
                                    }))}>
                                    <Package className="h-3.5 w-3.5" />
                                  </Button>
                                </TableCell>
                                <TableCell>
                                  <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => removeItem(idx)}>
                                    <Trash2 className="h-3 w-3 text-destructive" />
                                  </Button>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ── Valor, Emissão, Vencimento ── */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <Label className="text-xs">{composition === "misto" ? "Valor das peças (R$)" : composition === "servico" ? "Valor do serviço (R$)" : "Valor (R$)"} *{autoSumActive && <span className="ml-1 text-[10px] text-muted-foreground font-normal">(soma dos itens)</span>}</Label>
              <Input value={valorTotal ? maskCurrency(String(Math.round(parseFloat(valorTotal) * 100))) : ""} onChange={e => setValorTotal(unmaskCurrency(e.target.value))} placeholder="0,00" className="h-9" readOnly={autoSumActive} disabled={autoSumActive} title={autoSumActive ? "Calculado automaticamente pela soma dos itens acima" : undefined} />
            </div>
            <div>
              <Label className="text-xs">Emissão</Label>
              <Input type="date" value={dataEmissao} onChange={e => setDataEmissao(e.target.value)} className="h-9" />
            </div>
            <div>
              <Label className="text-xs">Vencimento</Label>
              <Input type="date" value={dataVencimento} onChange={e => setDataVencimento(e.target.value)} className="h-9" />
            </div>
          </div>

          {/* ── Manutenção ── */}
          {isMaintenanceType && (
            <div className="space-y-4 p-3 rounded-lg border border-primary/20 bg-primary/5">
              <div className="flex items-center gap-2">
                <Wrench className="h-4 w-4 text-primary" />
                <span className="text-xs font-semibold text-foreground">Dados da Manutenção</span>
              </div>
              <MaintenanceFields
                veiculoId={veiculoId} onVeiculoIdChange={(id) => { setVeiculoId(id); setVeiculoPlaca(fleetVehicles.find(v => v.id === id)?.plate || ""); }}
                kmAtual={kmAtual} onKmAtualChange={setKmAtual}
                tipoManutencao={tipoManutencao} onTipoManutencaoChange={setTipoManutencao}
                descricaoServico={descricaoServico} onDescricaoServicoChange={setDescricaoServico}
                tipoServico={tipoServico} onTipoServicoChange={setTipoServico}
                tempoParado={tempoParado} onTempoParadoChange={setTempoParado}
                proximaManutencaoKm={proximaManutencaoKm} onProximaManutencaoKmChange={setProximaManutencaoKm}
                dataProximaManutencao={dataProximaManutencao} onDataProximaManutencaoChange={setDataProximaManutencao}
                itensManutencao={itensManutencao} onItensManutencaoChange={(items) => {
                  if (items.length === 0 && composition === "servico") setValorTotal("");
                  setItensManutencao(items);
                }}
                onTotalChange={() => {}}
                hideItems={composition !== "servico"}
                serviceItems
                expenseId={expense?.id || autoSavedId}
                referenceDate={dataEmissao}
                hasNfse={false}
              />
              {!rateioAtivo ? (
                <Button
                  type="button" variant="outline" size="sm" className="h-7 text-[11px] gap-1"
                  onClick={() => setRateioPerguntaAberta(true)}
                >
                  <Split className="h-3 w-3" /> Ratear entre múltiplos veículos
                </Button>
              ) : (
                <div className="rounded-lg border border-primary/20 bg-background p-3 space-y-2">
                  <p className="text-[11px] text-muted-foreground">
                    {rateioPorItem
                      ? "Rateio por item: o valor de cada veículo vem dos itens escolhidos para ele na lista de peças." + avisoEstoqueRateio
                      : "O custo é dividido entre os veículos; o primeiro da lista fica como veículo principal (KM e histórico)."}
                  </p>
                  <VehicleRateioEditor
                    rows={rateioRows}
                    onChange={setRateioRows}
                    vehicles={fleetVehicles}
                    valorTotal={valorRateavel}
                    readOnly={rateioPorItem}
                  />
                  <Button type="button" variant="ghost" size="sm" className="h-7 text-[11px]" onClick={cancelarRateio}>
                    Cancelar rateio e usar um único veículo
                  </Button>
                </div>
              )}
              {composition === "servico" && <div>
                <Label className="text-xs">Nº NFSe / Ordem de Serviço</Label>
                <Input value={docFiscal} onChange={e => setDocFiscal(e.target.value)} placeholder="Número da NFSe ou OS" className="h-9" />
              </div>}
            </div>
          )}

          {/* NFSe / Ordem de Serviço expanded content */}
          {hasNfse && (
            <div className="rounded-lg border p-3 transition-colors mt-0 border-primary/20 bg-primary/5">
              <div className="space-y-4">
                <h3 className="text-xs font-semibold">Mão de obra — NFSe / Ordem de Serviço</h3>
                <div>
                  <Label className="text-xs">Nº NFSe / OS</Label>
                  <Input value={nfseNumero} onChange={e => setNfseNumero(e.target.value)} placeholder="Número do documento" className="h-9" />
                </div>

                    {/* Itens de serviço da NFSe */}
                    <div>
                      <Label className="text-xs mb-1 block">Serviços ({nfseItens.length})</Label>
                      <div className="flex flex-col sm:flex-row gap-1.5 mb-2" onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          if (!nfseNewDesc.trim()) return toast.error("Informe a descrição do serviço");
                          if (!nfseNewValor || Number(nfseNewValor) <= 0) return toast.error("Informe o valor");
                          const qtd = Number(nfseNewQtd) || 1;
                          const vu = Number(nfseNewValor);
                          setNfseItens(prev => [...prev, { descricao: nfseNewDesc.trim(), quantidade: qtd, valor_unitario: vu, valor_total: qtd * vu }]);
                          setNfseNewDesc(""); setNfseNewQtd("1"); setNfseNewValor("");
                        }
                      }}>
                        <Input className="flex-1 h-9 min-w-0" value={nfseNewDesc} onChange={e => setNfseNewDesc(maskSentence(e.target.value))} placeholder="Descrição do serviço" />
                        <div className="flex gap-1.5">
                          <Input className="w-[60px] h-9" type="number" value={nfseNewQtd} onChange={e => setNfseNewQtd(e.target.value)} placeholder="Qtd" />
                          <Input className="w-[90px] h-9" value={nfseNewValor ? maskCurrency(String(Math.round(parseFloat(nfseNewValor) * 100))) : ""} onChange={e => setNfseNewValor(unmaskCurrency(e.target.value))} placeholder="Valor" />
                          <Button type="button" variant="outline" size="icon" className="h-9 w-9 shrink-0" aria-label="Adicionar mão de obra" onClick={() => {
                            if (!nfseNewDesc.trim()) return toast.error("Informe a descrição do serviço");
                            if (!nfseNewValor || Number(nfseNewValor) <= 0) return toast.error("Informe o valor");
                            const qtd = Number(nfseNewQtd) || 1;
                            const vu = Number(nfseNewValor);
                            setNfseItens(prev => [...prev, { descricao: nfseNewDesc.trim(), quantidade: qtd, valor_unitario: vu, valor_total: qtd * vu }]);
                            setNfseNewDesc(""); setNfseNewQtd("1"); setNfseNewValor("");
                          }}><Plus className="h-4 w-4" /></Button>
                        </div>
                      </div>
                      {nfseItens.length > 0 && (
                        <div className="border rounded-md overflow-x-auto max-h-[160px] overflow-y-auto">
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead className="text-[10px]">Descrição</TableHead>
                                <TableHead className="text-[10px] text-right">Qtd</TableHead>
                                <TableHead className="text-[10px] text-right">Vl. Unit.</TableHead>
                                <TableHead className="text-[10px] text-right">Total</TableHead>
                                <TableHead className="text-[10px] w-[32px]"></TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {nfseItens.map((item, idx) => (
                                <TableRow key={idx}>
                                  <TableCell className="text-[11px] truncate">{item.descricao}</TableCell>
                                  <TableCell className="text-[11px] text-right">{item.quantidade}</TableCell>
                                  <TableCell className="text-[11px] text-right font-mono">{formatCurrency(item.valor_unitario)}</TableCell>
                                  <TableCell className="text-[11px] text-right font-mono">{formatCurrency(item.valor_total)}</TableCell>
                                  <TableCell>
                                    <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => setNfseItens(prev => prev.filter((_, i) => i !== idx))}>
                                      <Trash2 className="h-3 w-3 text-destructive" />
                                    </Button>
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                      )}

                      {nfseItens.length > 0 && (
                        <div className="text-right mt-1">
                          <span className="text-xs font-semibold text-foreground">
                            Total NFSe: {formatCurrency(nfseValorTotal)}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-xs">Prestador / Oficina</Label>
                        <PersonSearchInput
                          categories={["fornecedor"]}
                          searchContacts={informalSupplier}
                          placeholder="Buscar prestador..."
                          selectedName={nfseFornecedorNome || undefined}
                          onSelect={p => { setNfseFornecedorNome(p.razao_social || p.nome_fantasia || p.full_name); setNfseFornecedorId(p.id); }}
                          onClear={() => { setNfseFornecedorNome(""); setNfseFornecedorId(null); }}
                          endAction={
                            <button
                              type="button"
                              onClick={() => setShowCreateFornecedor(true)}
                              className="text-muted-foreground hover:text-primary transition-colors"
                              title="Cadastrar fornecedor"
                            >
                              <UserPlus className="h-4 w-4" />
                            </button>
                          }
                        />
                      </div>
                      <div>
                        <Label className="text-xs">Forma de Pagamento</Label>
                        <Select value={nfseFormaPagamento} onValueChange={setNfseFormaPagamento}>
                          <SelectTrigger className="h-9"><SelectValue placeholder="Selecione..." /></SelectTrigger>
                          <SelectContent>
                            {FORMA_PAGAMENTO_OPTIONS.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-xs">Emissão NFSe</Label>
                        <Input type="date" value={nfseDataEmissao} onChange={e => setNfseDataEmissao(e.target.value)} className="h-9" />
                      </div>
                      <div>
                        <Label className="text-xs">Vencimento NFSe</Label>
                        <Input type="date" value={nfseDataVencimento} onChange={e => setNfseDataVencimento(e.target.value)} className="h-9" />
                      </div>
                    </div>

                    {/* NFSe Parcelas */}
                    <div className={`rounded-lg border p-2.5 transition-colors ${nfseUseParcelas ? "border-orange-500/40 bg-orange-500/5" : "border-border"}`}>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <CalendarDays className={`h-3.5 w-3.5 ${nfseUseParcelas ? "text-orange-600" : "text-muted-foreground"}`} />
                          <Label className="text-[11px] font-medium cursor-pointer" htmlFor="nfse-parcelas">Parcelamento NFSe</Label>
                        </div>
                        <Switch id="nfse-parcelas" checked={nfseUseParcelas} onCheckedChange={(checked) => {
                          setNfseUseParcelas(checked);
                          if (checked && nfseParcelas.length === 0) {
                            const val = nfseValorTotal;
                            setNfseParcelas([{ numero: 1, valor: String(val.toFixed(2)), data_vencimento: nfseDataVencimento || "" }]);
                          }
                        }} />
                      </div>

                      {nfseUseParcelas && (
                        <div className="mt-2 space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] text-muted-foreground font-medium">
                              {nfseParcelas.length} parcela(s) — Total: {formatCurrency(nfseParcelas.reduce((s, p) => s + (Number(p.valor) || 0), 0))}
                            </span>
                            <div className="flex gap-1">
                              <Button type="button" variant="outline" size="sm" className="h-6 text-[10px] px-2" onClick={() => {
                                const val = nfseValorTotal;
                                const newCount = nfseParcelas.length + 1;
                                const parcelaVal = (val / newCount).toFixed(2);
                                const base = new Date((nfseDataVencimento || nfseDataEmissao || getLocalDateISO()) + "T12:00:00");
                                const newP: NfseParcela[] = [];
                                for (let i = 0; i < newCount; i++) {
                                  const d = addMonthsPreserveDay(base, i);
                                  newP.push({ numero: i + 1, valor: parcelaVal, data_vencimento: getLocalDateISO(d) });
                                }
                                const diff = val - newP.reduce((s, p) => s + Number(p.valor), 0);
                                if (Math.abs(diff) > 0.001) {
                                  newP[newP.length - 1].valor = (Number(newP[newP.length - 1].valor) + diff).toFixed(2);
                                }
                                setNfseParcelas(newP);
                              }}>
                                <Plus className="h-3 w-3 mr-0.5" /> Parcela
                              </Button>
                              {nfseParcelas.length > 1 && (
                                <Button type="button" variant="ghost" size="sm" className="h-6 text-[10px] px-2 text-destructive" onClick={() => {
                                  const val = nfseValorTotal;
                                  const newCount = nfseParcelas.length - 1;
                                  const parcelaVal = (val / newCount).toFixed(2);
                                  const base = new Date((nfseDataVencimento || nfseDataEmissao || getLocalDateISO()) + "T12:00:00");
                                  const newP: NfseParcela[] = [];
                                  for (let i = 0; i < newCount; i++) {
                                    const d = addMonthsPreserveDay(base, i);
                                    newP.push({ numero: i + 1, valor: parcelaVal, data_vencimento: getLocalDateISO(d) });
                                  }
                                  const diff = val - newP.reduce((s, p) => s + Number(p.valor), 0);
                                  if (Math.abs(diff) > 0.001) {
                                    newP[newP.length - 1].valor = (Number(newP[newP.length - 1].valor) + diff).toFixed(2);
                                  }
                                  setNfseParcelas(newP);
                                }}>
                                  <Minus className="h-3 w-3 mr-0.5" /> Parcela
                                </Button>
                              )}
                            </div>
                          </div>

                          <div className="border rounded-md overflow-hidden">
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead className="text-[10px] w-[50px]">Nº</TableHead>
                                  <TableHead className="text-[10px]">Vencimento</TableHead>
                                  <TableHead className="text-[10px] text-right">Valor (R$)</TableHead>
                                  <TableHead className="text-[10px] w-[32px]"></TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {nfseParcelas.map((p, idx) => (
                                  <TableRow key={idx}>
                                    <TableCell className="text-[11px] font-mono">{p.numero}</TableCell>
                                    <TableCell>
                                      <Input type="date" value={p.data_vencimento}
                                        onChange={e => setNfseParcelas(prev => prev.map((pp, i) => i === idx ? { ...pp, data_vencimento: e.target.value } : pp))}
                                        className="h-7 text-[11px]"
                                      />
                                    </TableCell>
                                    <TableCell>
                                      <Input value={p.valor ? maskCurrency(String(Math.round(parseFloat(p.valor) * 100))) : ""}
                                        onChange={e => {
                                          const newVal = unmaskCurrency(e.target.value);
                                          setNfseParcelas(prev => {
                                            const updated = [...prev];
                                            updated[idx] = { ...updated[idx], valor: newVal };
                                            const total = nfseValorTotal;
                                            const editedSum = updated.slice(0, idx + 1).reduce((s, pp2) => s + (Number(pp2.valor) || 0), 0);
                                            const remaining = total - editedSum;
                                            const afterCount = updated.length - idx - 1;
                                            if (afterCount > 0 && remaining >= 0) {
                                              const each = Math.floor(remaining / afterCount * 100) / 100;
                                              for (let j = idx + 1; j < updated.length; j++) {
                                                updated[j] = { ...updated[j], valor: each.toFixed(2) };
                                              }
                                              const diff2 = remaining - each * afterCount;
                                              if (Math.abs(diff2) > 0.001) {
                                                updated[updated.length - 1] = { ...updated[updated.length - 1], valor: (each + diff2).toFixed(2) };
                                              }
                                            }
                                            return updated;
                                          });
                                        }}
                                        className="h-7 text-[11px] text-right font-mono"
                                      />
                                    </TableCell>
                                    <TableCell>
                                      {nfseParcelas.length > 1 && (
                                        <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() =>
                                          setNfseParcelas(prev => prev.filter((_, i) => i !== idx).map((pp, i) => ({ ...pp, numero: i + 1 })))
                                        }>
                                          <Trash2 className="h-3 w-3 text-destructive" />
                                        </Button>
                                      )}
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>

                          {Math.abs(nfseParcelas.reduce((s, p) => s + (Number(p.valor) || 0), 0) - nfseValorTotal) > 0.01 && (
                            <p className="text-[10px] text-destructive font-medium">
                              ⚠ Soma das parcelas difere do valor da NFSe
                            </p>
                          )}

                          {/* NFSe Boleto attachment */}
                          <div className="mt-3 space-y-1.5">
                            <div className="flex items-center gap-2">
                              <Paperclip className="h-3.5 w-3.5 text-muted-foreground" />
                              <span className="text-[10px] text-muted-foreground font-medium">
                                Anexar boletos (PDF único, 1 boleto por página na ordem das parcelas)
                              </span>
                            </div>
                            <input
                              ref={nfseBoletoInputRef}
                              type="file"
                              accept=".pdf"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) setNfseBoletoPdfFile(file);
                                if (nfseBoletoInputRef.current) nfseBoletoInputRef.current.value = "";
                              }}
                            />
                            {nfseBoletoPdfFile ? (
                              <div className="flex items-center gap-2 rounded-md bg-muted/60 px-3 py-2">
                                <FileText className="h-4 w-4 text-primary shrink-0" />
                                <span className="text-xs truncate flex-1">{nfseBoletoPdfFile.name}</span>
                                <Button variant="ghost" size="icon" className="h-5 w-5 shrink-0" onClick={() => setNfseBoletoPdfFile(null)}>
                                  <Trash2 className="h-3 w-3 text-destructive" />
                                </Button>
                              </div>
                            ) : (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-7 text-[10px] gap-1"
                                onClick={() => nfseBoletoInputRef.current?.click()}
                              >
                                <Paperclip className="h-3 w-3" /> Selecionar PDF dos boletos
                              </Button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>

                    <div>
                      <Label className="text-xs">Observações NFSe</Label>
                      <Input value={nfseObservacoes} onChange={e => setNfseObservacoes(maskSentence(e.target.value))} placeholder="Observações adicionais..." className="h-9" />
                    </div>
              </div>
            </div>
          )}

          {composition === "misto" && <div className="flex flex-wrap justify-between gap-2 border-y py-3 text-xs">
            <span>Peças: {formatCurrency(Number(valorTotal) || 0)}</span>
            <span>Serviços: {formatCurrency(nfseValorTotal)}</span>
            <strong>Total do atendimento: {formatCurrency(combinedTotal)}</strong>
          </div>}
          {/* ═══ 3. Financeiro e total ═══ */}
          {/* ── Parcelas / Duplicatas ── */}
          <div className={`rounded-lg border p-3 transition-colors ${useParcelas ? "border-primary/50 bg-primary/5" : "border-border"}`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CalendarDays className={`h-4 w-4 ${useParcelas ? "text-primary" : "text-muted-foreground"}`} />
                <div>
                  <Label className="text-xs font-medium cursor-pointer" htmlFor="use-parcelas">Parcelamento</Label>
                  <p className="text-[10px] text-muted-foreground">Definir parcelas com vencimentos individuais</p>
                </div>
              </div>
              <Switch id="use-parcelas" checked={useParcelas} onCheckedChange={(checked) => {
                setUseParcelas(checked);
                if (checked && parcelas.length === 0) {
                  const val = Number(valorTotal) || 0;
                  setParcelas([{ numero: 1, valor: String(val.toFixed(2)), data_vencimento: dataVencimento || "" }]);
                }
              }} />
            </div>

            {useParcelas && (
              <div className="mt-3 space-y-1.5">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="text-[10px] text-muted-foreground font-medium">
                    {parcelas.length} parcela(s) — Total: {formatCurrency(parcelas.reduce((s, p) => s + (Number(p.valor) || 0), 0))}
                  </span>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1">
                      <Label className="text-[10px] text-muted-foreground whitespace-nowrap">Intervalo:</Label>
                      <select
                        value={intervaloTipo}
                        onChange={(e) => {
                          const tipo = e.target.value as "meses" | "dias";
                          setIntervaloTipo(tipo);
                          const defaultVal = tipo === "meses" ? 1 : 30;
                          setIntervaloDias(defaultVal);
                          if (parcelas.length > 1) {
                            const base = new Date((dataVencimento || dataEmissao || getLocalDateISO()) + "T12:00:00");
                            setParcelas(prev => prev.map((p, i) => {
                              const d = tipo === "meses" ? addMonthsPreserveDay(base, defaultVal * i) : (() => { const dd = new Date(base); dd.setDate(dd.getDate() + defaultVal * i); return dd; })();
                              return p.status === "pago" ? p : { ...p, data_vencimento: getLocalDateISO(d) };
                            }));
                          }
                        }}
                        className="h-6 text-[10px] px-1 border rounded bg-background text-foreground"
                      >
                        <option value="meses">Mensal</option>
                        <option value="dias">Dias</option>
                      </select>
                      {intervaloTipo === "dias" && (
                        <Input
                          type="number"
                          min={1}
                          max={365}
                          value={intervaloDias}
                          onChange={(e) => {
                            const v = Math.max(1, Math.min(365, Number(e.target.value) || 30));
                            setIntervaloDias(v);
                            if (parcelas.length > 1) {
                              const base = new Date((dataVencimento || dataEmissao || getLocalDateISO()) + "T12:00:00");
                              setParcelas(prev => prev.map((p, i) => {
                                const d = new Date(base);
                                d.setDate(d.getDate() + v * i);
                                return p.status === "pago" ? p : { ...p, data_vencimento: getLocalDateISO(d) };
                              }));
                            }
                          }}
                          className="h-6 w-16 text-[10px] px-1.5 text-center"
                        />
                      )}
                      {intervaloTipo === "meses" && intervaloDias !== 1 && (
                        <Input
                          type="number"
                          min={1}
                          max={12}
                          value={intervaloDias}
                          onChange={(e) => {
                            const v = Math.max(1, Math.min(12, Number(e.target.value) || 1));
                            setIntervaloDias(v);
                            if (parcelas.length > 1) {
                              const base = new Date((dataVencimento || dataEmissao || getLocalDateISO()) + "T12:00:00");
                              setParcelas(prev => prev.map((p, i) => {
                                const d = addMonthsPreserveDay(base, v * i);
                                return p.status === "pago" ? p : { ...p, data_vencimento: getLocalDateISO(d) };
                              }));
                            }
                          }}
                          className="h-6 w-16 text-[10px] px-1.5 text-center"
                        />
                      )}
                    </div>
                    <div className="flex gap-1">
                      <Button type="button" variant="outline" size="sm" className="h-6 text-[10px] px-2" onClick={() => rebuildParcelas(parcelas.length + 1)}>
                        <Plus className="h-3 w-3 mr-0.5" /> Parcela
                      </Button>
                      {parcelas.length > 1 && parcelas.filter(pp => pp.status !== "pago").length > 1 && (
                        <Button type="button" variant="ghost" size="sm" className="h-6 text-[10px] px-2 text-destructive" onClick={() => rebuildParcelas(parcelas.length - 1)}>
                          <Minus className="h-3 w-3 mr-0.5" /> Parcela
                        </Button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="border rounded-md overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-[10px] w-[50px]">Nº</TableHead>
                        <TableHead className="text-[10px]">Vencimento</TableHead>
                        <TableHead className="text-[10px] text-right">Valor (R$)</TableHead>
                        <TableHead className="text-[10px] w-[60px]"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {parcelas.map((p, idx) => {
                        const isPaid = p.status === "pago";
                        return (
                        <TableRow key={p.id || `n-${idx}`} className={isPaid ? "bg-muted/50 text-muted-foreground" : ""} title={isPaid ? "Parcela paga — bloqueada para edição" : undefined}>
                          <TableCell className="text-[11px] font-mono">
                            {p.numero}
                            {isPaid && <Badge variant="default" className="ml-1 text-[8px] px-1 py-0">Pago</Badge>}
                          </TableCell>
                          <TableCell>
                            <Input
                              type="date"
                              value={p.data_vencimento}
                              onChange={e => setParcelas(prev => prev.map((pp, i) => i === idx ? { ...pp, data_vencimento: e.target.value } : pp))}
                              className={`h-7 text-[11px] ${isPaid ? "bg-muted cursor-not-allowed" : ""}`}
                              disabled={isPaid}
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              value={p.valor ? maskCurrency(String(Math.round(parseFloat(p.valor) * 100))) : ""}
                              onChange={e => {
                                const newVal = unmaskCurrency(e.target.value);
                                setParcelas(prev => {
                                  const updated = [...prev];
                                  updated[idx] = { ...updated[idx], valor: newVal };
                                  const total = Number(valorTotal) || 0;
                                  // Parcelas pagas nunca são recalculadas: só as abertas após a editada absorvem a diferença.
                                  const afterIdx = updated.map((pp2, j) => j).filter(j => j > idx && updated[j].status !== "pago");
                                  const fixedSum = updated.reduce((s, pp2, j) => afterIdx.includes(j) ? s : s + (Number(pp2.valor) || 0), 0);
                                  const remaining = Math.round((total - fixedSum) * 100) / 100;
                                  if (afterIdx.length > 0 && remaining >= 0) {
                                    const each = Math.floor(remaining / afterIdx.length * 100) / 100;
                                    afterIdx.forEach(j => { updated[j] = { ...updated[j], valor: each.toFixed(2) }; });
                                    const diff2 = remaining - each * afterIdx.length;
                                    const last = afterIdx[afterIdx.length - 1];
                                    if (Math.abs(diff2) > 0.001) updated[last] = { ...updated[last], valor: (each + diff2).toFixed(2) };
                                  }
                                  return updated;
                                });
                              }}
                              className={`h-7 text-[11px] text-right font-mono ${isPaid ? "bg-muted cursor-not-allowed" : ""}`}
                              disabled={isPaid}
                            />
                          </TableCell>
                          <TableCell>
                            {!isPaid && parcelas.filter(pp => pp.status !== "pago").length > 1 && (
                              <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() =>
                                setParcelas(prev => prev.filter((_, i) => i !== idx).map((pp, i) => ({ ...pp, numero: i + 1 })))
                              }>
                                <Trash2 className="h-3 w-3 text-destructive" />
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>

                {Math.abs(parcelas.reduce((s, p) => s + (Number(p.valor) || 0), 0) - (Number(valorTotal) || 0)) > 0.01 && (
                  <p className="text-[10px] text-destructive font-medium">
                    ⚠ A soma das parcelas ({formatCurrency(parcelasSum)}) não bate com o valor total ({formatCurrency(Number(valorTotal || 0))}). Ajuste as parcelas abertas para salvar.
                  </p>
                )}

                {/* Boleto PDF upload */}
                <div className="mt-3 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <Paperclip className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="text-[10px] text-muted-foreground font-medium">
                      Anexar boletos (PDF único, 1 boleto por página na ordem das parcelas)
                    </span>
                  </div>
                  <input
                    ref={boletoInputRef}
                    type="file"
                    accept=".pdf"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setBoletoPdfFile(file);
                        setBoletoPdfExistingUrl(null);
                      }
                      if (boletoInputRef.current) boletoInputRef.current.value = "";
                    }}
                  />
                  {boletoPdfFile ? (
                    <div className="flex items-center gap-2 rounded-md bg-muted/60 px-3 py-2">
                      <FileText className="h-4 w-4 text-primary shrink-0" />
                      <span className="text-xs truncate flex-1">{boletoPdfFile.name}</span>
                      <Button variant="ghost" size="icon" className="h-5 w-5 shrink-0" onClick={() => setBoletoPdfFile(null)}>
                        <Trash2 className="h-3 w-3 text-destructive" />
                      </Button>
                    </div>
                  ) : boletoPdfExistingUrl ? (
                    <div className="flex items-center gap-2 rounded-md bg-muted/60 px-3 py-2">
                      <FileText className="h-4 w-4 text-primary shrink-0" />
                      <span className="text-xs truncate flex-1">
                        Boletos anexados ({parcelas.filter(p => p.boleto_url).length} parcela{parcelas.filter(p => p.boleto_url).length !== 1 ? "s" : ""})
                      </span>
                      <Button variant="ghost" size="icon" className="h-5 w-5 shrink-0" onClick={() => {
                        setBoletoPdfExistingUrl(null);
                        setParcelas(prev => prev.map(p => ({ ...p, boleto_url: null })));
                      }}>
                        <Trash2 className="h-3 w-3 text-destructive" />
                      </Button>
                    </div>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-7 text-[10px] gap-1"
                      onClick={() => boletoInputRef.current?.click()}
                    >
                      <Paperclip className="h-3 w-3" /> Selecionar PDF dos boletos
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>

          {composition === "pecas" && (
            <div className={`rounded-lg border p-3 ${partsServiceLink ? "border-primary/50 bg-primary/5" : "border-border"}`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Wrench className={`h-4 w-4 ${partsServiceLink ? "text-primary" : "text-muted-foreground"}`} />
                  <div>
                    <Label className="text-xs font-medium cursor-pointer" htmlFor="parts-has-service">Possui serviço (manutenção)?</Label>
                    <p className="text-[10px] text-muted-foreground">Grava esta despesa e abre a manutenção para lançar a nota de serviço</p>
                  </div>
                </div>
                <Switch id="parts-has-service" checked={!!partsServiceLink || serviceDialogOpen} disabled={!!partsServiceLink || serviceDialogOpen || saving}
                  onCheckedChange={async (checked) => {
                    if (!checked) return;
                    const id = await handleSave({ keepOpen: true });
                    if (!id) return;
                    setServiceDialogOpen(true);
                  }} />
              </div>
              {partsServiceLink && (
                <p className="mt-2 text-xs">Manutenção lançada{partsServiceLink.doc ? ` (NFSe/OS ${partsServiceLink.doc})` : ""}: <strong>{formatCurrency(partsServiceLink.valor)}</strong></p>
              )}
            </div>
          )}

          {/* ═══ 4. Gerencial e classificação ═══ */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-xs">Centro de Custo</Label>
              <Select value={centroCusto} onValueChange={setCentroCusto}>
                <SelectTrigger className="h-9"><SelectValue placeholder="Selecione..." /></SelectTrigger>
                <SelectContent>
                  {CENTRO_CUSTO_OPTIONS.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Forma de Pagamento</Label>
              <Select value={formaPagamento} onValueChange={setFormaPagamento}>
                <SelectTrigger className="h-9"><SelectValue placeholder="Selecione..." /></SelectTrigger>
                <SelectContent>
                  {FORMA_PAGAMENTO_OPTIONS.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
           </div>

          {formaPagamento === "cheque" && useParcelas && parcelas.length > 0 && (
            <div className="rounded-md border border-border bg-muted/30 p-3 space-y-2">
              <p className="text-xs font-medium">Cheques por parcela</p>
              <div className="space-y-1.5">
                {parcelas.map(p => (
                  <div key={p.numero} className="flex items-center gap-3 text-xs">
                    <span className="w-14 font-medium">{p.numero}/{parcelas.length}</span>
                    <span className="w-24">{p.data_vencimento ? p.data_vencimento.split("-").reverse().join("/") : "—"}</span>
                    <span className="w-28 text-right font-mono">{formatCurrency(Number(p.valor) || 0)}</span>
                    <span className="flex-1 text-muted-foreground">
                      {p.status === "pago" ? "Paga" : chequesParcela[p.numero] ? `Cheque ${chequesParcela[p.numero]}` : "Sem cheque"}
                    </span>
                    <Button type="button" size="sm" variant={chequesParcela[p.numero] ? "outline" : "default"} className="h-7 gap-1"
                      disabled={saving || p.status === "pago"} onClick={() => handleGerarChequeParcela(p.numero)}>
                      <Printer className="h-3.5 w-3.5" /> {chequesParcela[p.numero] ? "Reemitir" : "Gerar cheque"}
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {formaPagamento === "cheque" && !(useParcelas && parcelas.length > 0) && (
            <div className="rounded-md border border-border bg-muted/30 p-3 grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
              <div>
                <Label className="text-xs">Número do Cheque</Label>
                <Input
                  className="h-9"
                  value={numeroCheque}
                  onChange={(e) => setNumeroCheque(e.target.value)}
                  placeholder="Ex: 000123"
                />
              </div>
              <Button
                type="button"
                className="h-9 gap-1.5"
                disabled={saving}
                onClick={handleGerarCheque}
              >
                <Printer className="h-4 w-4" /> Gerar e Imprimir Cheque
              </Button>
            </div>
          )}


          {/* ── Vinculação opcional de veículo (qualquer despesa não-manutenção) ── */}
          {composition === "geral" && (
            <div className="space-y-3">
              {!rateioAtivo ? (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-xs">Veículo (opcional)</Label>
                    <Select
                      value={veiculoId || "__none__"}
                      onValueChange={(v) => {
                        if (v === "__none__") { setVeiculoId(null); setVeiculoPlaca(""); return; }
                        setVeiculoId(v);
                        const found = fleetVehicles.find(x => x.id === v);
                        if (found) setVeiculoPlaca(found.plate);
                      }}
                    >
                      <SelectTrigger className="h-9"><SelectValue placeholder="Sem vínculo" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">Sem vínculo</SelectItem>
                        <VehicleSelectGroups vehicles={fleetVehicles} render={v => (
                          <SelectItem key={v.id} value={v.id}>
                            {v.plate}{v.brand || v.model ? ` - ${[v.brand, v.model].filter(Boolean).join(" ")}` : ""}
                          </SelectItem>
                        )} />
                      </SelectContent>
                    </Select>
                    <Button
                      type="button" variant="outline" size="sm" className="h-7 mt-1.5 text-[11px] gap-1"
                      onClick={() => setRateioPerguntaAberta(true)}
                    >
                      <Split className="h-3 w-3" /> Ratear entre múltiplos veículos
                    </Button>
                  </div>
                  {isCategoryWithVehicle && !veiculoId && (
                    <div>
                      <Label className="text-xs">Placa Veículo</Label>
                      <Input value={veiculoPlaca} onChange={e => setVeiculoPlaca(e.target.value)} placeholder="ABC1D23" className="h-9" />
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 space-y-2">
                  <VehicleRateioEditor
                    rows={rateioRows}
                    onChange={setRateioRows}
                    vehicles={fleetVehicles}
                    valorTotal={valorRateavel}
                    readOnly={rateioPorItem}
                  />
                  <Button type="button" variant="ghost" size="sm" className="h-7 text-[11px]" onClick={cancelarRateio}>
                    Cancelar rateio e usar um único veículo
                  </Button>
                </div>
              )}
            </div>
          )}

          {showFuelFields && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-xs">Litros</Label>
                <Input value={litros ? maskCurrency(String(Math.round(parseFloat(litros) * 100))) : ""} onChange={e => setLitros(unmaskCurrency(e.target.value))} placeholder="0,00" className="h-9" />
              </div>
            </div>
          )}

          {/* ═══ 5. Documental ═══ */}
          {/* ── Doc Fiscal (collapsible) ── */}
          {composition !== "servico" && <>
          <button
            type="button"
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors w-full"
            onClick={() => setShowDocFiscal(!showDocFiscal)}
          >
            {showDocFiscal ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            Documento Fiscal
            {(docFiscal || chaveNfe) && <Badge variant="secondary" className="text-[9px] ml-1">Preenchido</Badge>}
          </button>
          {showDocFiscal && (
            <div className="space-y-4 pl-5 border-l-2 border-muted">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs">Nº Doc. Fiscal</Label>
                  <Input value={docFiscal} onChange={e => setDocFiscal(e.target.value)} placeholder="Número NF/Recibo" className="h-9" />
                </div>
                <div>
                  <Label className="text-xs">Chave NF-e</Label>
                  <Input value={chaveNfe} onChange={e => setChaveNfe(e.target.value.replace(/\D/g, "").slice(0, 44))} placeholder="44 dígitos" maxLength={44} className="h-9" />
                </div>
              </div>

              {isEditing && (
                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-muted-foreground">Origem:</span>{" "}
                    <span>{ORIGEM_MAP[expense?.origem || "manual"] || expense?.origem}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Importado:</span>{" "}
                    <span>{documentoImportado ? "Sim" : "Não"}</span>
                  </div>
                </div>
              )}
            </div>
          )}

          </>}
          {/* ── Observações ── */}
          <div>
            <Label className="text-xs">Observações</Label>
            <Textarea value={observacoes} onChange={e => setObservacoes(maskSentence(e.target.value))} rows={2} className="text-sm" />
          </div>

          {/* ── Histórico (editing only, collapsible) ── */}
          {isEditing && (
            <>
              <button
                type="button"
                className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors w-full"
                onClick={() => setShowHistory(!showHistory)}
              >
                {showHistory ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                Histórico
                {paymentHistory.length > 0 && (
                  <Badge variant="secondary" className="text-[9px] ml-1">{paymentHistory.length} pgto(s)</Badge>
                )}
              </button>
              {showHistory && (
                <div className="space-y-4 pl-5 border-l-2 border-muted">
                  {/* Payment summary */}
                  <Card className="bg-muted/50">
                    <CardContent className="p-3 grid grid-cols-1 sm:grid-cols-3 gap-2 text-center">
                      <div>
                        <p className="text-[10px] text-muted-foreground">Total</p>
                        <p className="text-sm font-bold font-mono">{formatCurrency(Number(expense?.valor_total || 0))}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-muted-foreground">Pago</p>
                        <p className="text-sm font-bold font-mono text-emerald-600">{formatCurrency(Number(expense?.valor_pago || 0))}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-muted-foreground">Restante</p>
                        <p className="text-sm font-bold font-mono text-destructive">
                          {formatCurrency((Number(expense?.valor_total || 0) - Number(expense?.valor_pago || 0)))}
                        </p>
                      </div>
                    </CardContent>
                  </Card>

                  {Number(expense?.valor_pago || 0) > 0 && Number(expense?.valor_total || 0) - Number(expense?.valor_pago || 0) > 0.009 && (
                    <div className="flex justify-end">
                      <Button type="button" variant="outline" size="sm" onClick={lancarDescontoSaldo}>
                        Lançar saldo como desconto e baixar
                      </Button>
                    </div>
                  )}

                  {/* Audit */}
                  <div className="grid grid-cols-2 gap-4 text-xs">
                    <div>
                      <span className="text-muted-foreground">Criado em:</span>{" "}
                      {expense?.created_at ? format(new Date(expense.created_at), "dd/MM/yyyy HH:mm") : "—"}
                    </div>
                    <div>
                      <span className="text-muted-foreground">Atualizado em:</span>{" "}
                      {expense?.updated_at ? format(new Date(expense.updated_at), "dd/MM/yyyy HH:mm") : "—"}
                    </div>
                  </div>

                  {/* Payment history */}
                  {paymentHistory.length === 0 ? (
                    <p className="text-xs text-muted-foreground text-center py-3">Nenhum pagamento registrado</p>
                  ) : (
                    <div className="border rounded-md overflow-x-auto max-h-[200px] overflow-y-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="text-[10px]">Data</TableHead>
                            <TableHead className="text-[10px]">Valor</TableHead>
                            <TableHead className="text-[10px]">Forma</TableHead>
                            <TableHead className="text-[10px]">Obs</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {paymentHistory.map(p => (
                            <TableRow key={p.id}>
                              <TableCell className="text-[11px]" title={`Lançado em ${format(new Date(p.created_at), "dd/MM/yy HH:mm")}`}>{p.data_pagamento ? formatDateBR(p.data_pagamento) : format(new Date(p.created_at), "dd/MM/yy")}</TableCell>
                              <TableCell className="text-[11px] font-mono">{Number((p as any).desconto || 0) > 0 ? `Desc. ${formatCurrency(Number((p as any).desconto))}` : formatCurrency(Number(p.valor))}</TableCell>
                              <TableCell className="text-[11px]">{formaLabel(p.forma_pagamento)}</TableCell>
                              <TableCell className="text-[11px] truncate">{p.observacoes || "—"}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* ── Save ── */}
          <div className="pt-2 border-t">
            <Button onClick={() => handleSave()} className="w-full" disabled={saving || parcelasMismatch} title={parcelasMismatch ? "A soma das parcelas não bate com o valor total" : undefined}>
              {saving ? "Salvando..." : "Salvar"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>

    <PersonCreateDialog
      open={showCreateFornecedor}
      onOpenChange={setShowCreateFornecedor}
      onCreated={async (uid, name) => {
        if (name) setFavorecidoNome(name);
        if (!uid) return;
        const { data: p } = await supabase.from("profiles").select("id, full_name, category, cnpj").eq("user_id", uid).maybeSingle();
        if (!p) return;
        setFavorecidoId(p.id);
        setFavorecidoNome(p.full_name || name || "");
        setFavorecidoCategory(p.category || null);
        if (p.cnpj) setFornecedorCnpj(maskDocument(p.cnpj));
      }}
      defaultCategory="fornecedor"
      simplified={informalSupplier}
    />

    <CheckIssueDialog
      open={checkDialogOpen}
      onOpenChange={(v) => { setCheckDialogOpen(v); if (!v) setCheckParcela(null); }}
      data={checkParcela ? {
        expenseId: checkExpenseId || expense?.id || null,
        valor: checkParcela.valor,
        nominal: (isReembolso ? reembolsoColaboradorNome : favorecidoNome) || descricao,
        data: checkParcela.data,
        historico: chequeHistoricoParcela(checkParcela.numero, checkParcela.total),
        numeroCheque: "",
        planoContasId: planoContasId || null,
        favorecidoId: isReembolso ? reembolsoColaboradorId : favorecidoId || null,
        installment: { id: checkParcela.id, numero: checkParcela.numero, total: checkParcela.total },
      } : {
        expenseId: checkExpenseId || expense?.id || null,
        valor: Number(valorTotal) || 0,
        nominal: (isReembolso ? reembolsoColaboradorNome : favorecidoNome) || descricao,
        data: dataVencimento || dataEmissao,
        historico: descricao,
        numeroCheque: numeroCheque,
      }}
      onSaved={handleChequeSaved}
    />
    {ConfirmDialog}
    <DuplicateExpenseDialog matches={dupMatches} onContinue={() => resolveDuplicate(true)} onCancel={() => resolveDuplicate(false)} />
    <RateioModeDialog
      open={rateioPerguntaAberta}
      onOpenChange={setRateioPerguntaAberta}
      onPick={abrirRateio}
      composition={composition}
      totalItens={itensNota.length}
    />
    {serviceDialogOpen && (
      <ExpenseFormDialog
        open={serviceDialogOpen}
        onOpenChange={setServiceDialogOpen}
        empresaId={empresaSelecionada || empresaId}
        chartAccounts={externalChartAccounts}
        initialValues={{
          descricao: "", dataEmissao, dataVencimento,
          favorecidoId, favorecidoNome,
          planoContasCodigo: maintenanceServiceAccountCode(expenseVehicles[0]), veiculoId,
        }}
        onSaved={async (serviceId) => {
          if (!serviceId) return;
          const { data } = await supabase.from("expenses").select("id, valor_total, documento_fiscal_numero").eq("id", serviceId).maybeSingle();
          if (data) setPartsServiceLink({ id: data.id, valor: Number(data.valor_total) || 0, doc: data.documento_fiscal_numero });
          toast.success("Manutenção lançada. Conclua agora a despesa das peças.");
        }}
      />
    )}
  </>

  );
}

