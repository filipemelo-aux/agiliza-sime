import { useEffect, useMemo, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Card, CardContent } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { Loader2, FileSignature, Printer, Building2, Truck, User, Coins } from "lucide-react";
import { maskCurrency, unmaskCurrency, maskName, formatCurrency } from "@/lib/masks";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CheckIssueDialog } from "@/components/financial/CheckIssueDialog";
import { freightChequeBeneficiaries } from "@/lib/freightChequeBeneficiary";
import { PersonSearchInput } from "./PersonSearchInput";
import { CteDescontoFields, emptyDesconto, calcDescontoTotal, type DescontoState } from "./CteDescontoFields";
import type { Cte } from "@/pages/FreightCte";
import { buildFullContractHtml, openPrintWindow } from "./freightContractPrint";
import { getLocalDateISO, normalizeDateInput } from "@/lib/date";
import {
  buildFreightPaymentParts,
  roundFreightMoney,
  validateFreightPayment,
  type FreightPaymentMode,
} from "@/lib/freightContractPayment";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  cte: Cte | null;
  onSaved?: () => void;
  /** Quando informado, abre em modo edição do contrato existente */
  contractId?: string | null;
}

interface ContractForm {
  contratado_id: string | null;
  contratado_nome: string;
  contratado_documento: string;
  contratado_tipo: "PF" | "PJ";
  motorista_id: string | null;
  motorista_nome: string;
  motorista_cpf: string;
  vehicle_id: string | null;
  placa_veiculo: string;
  veiculo_modelo: string;
  municipio_origem: string;
  uf_origem: string;
  municipio_destino: string;
  uf_destino: string;
  natureza_carga: string;
  peso_kg: string;
  valor_tonelada: string;
  tipo_pagamento: FreightPaymentMode;
  valor_adiantamento: string;
  forma_pagamento: string;
  numero_cheque: string;
  saldo_forma_pagamento: string;
  data_vencimento_saldo: string;
  observacoes: string;
}

const FORMA_PAGAMENTO_OPTIONS = [
  { value: "pix", label: "PIX" },
  { value: "boleto", label: "Boleto" },
  { value: "transferencia", label: "Transferência" },
  { value: "dinheiro", label: "Dinheiro" },
  { value: "cheque", label: "Cheque" },
];

const empty: ContractForm = {
  contratado_id: null,
  contratado_nome: "",
  contratado_documento: "",
  contratado_tipo: "PF",
  motorista_id: null,
  motorista_nome: "",
  motorista_cpf: "",
  vehicle_id: null,
  placa_veiculo: "",
  veiculo_modelo: "",
  municipio_origem: "",
  uf_origem: "",
  municipio_destino: "",
  uf_destino: "",
  natureza_carga: "",
  peso_kg: "",
  valor_tonelada: "",
  tipo_pagamento: "total",
  valor_adiantamento: "",
  forma_pagamento: "",
  numero_cheque: "",
  saldo_forma_pagamento: "pix",
  data_vencimento_saldo: "",
  observacoes: "",
};

// Tenta extrair "Cidade" de strings tipo "Rua X, 123 - Bairro - Cidade/UF" ou "...; Cidade - UF"
function extractCityFromAddress(addr?: string | null): string {
  if (!addr) return "";
  // Procura padrão "Cidade/UF" ou "Cidade - UF"
  const m = addr.match(/([A-Za-zÀ-ÿ\s.'-]+?)\s*[\/\-]\s*([A-Z]{2})\b/);
  if (m) return m[1].trim();
  return "";
}

function resolveContractLocation(city?: string | null, address?: string | null, _actorName?: string | null): string {
  // Não usa o nome do ator como fallback — evita preencher município com razão social.
  return (city || extractCityFromAddress(address) || "").trim();
}

export function FreightContractDialog({ open, onOpenChange, cte, onSaved, contractId }: Props) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [form, setForm] = useState<ContractForm>(empty);
  const [desconto, setDesconto] = useState<DescontoState>(emptyDesconto);
  const [saving, setSaving] = useState(false);
  const [savedContract, setSavedContract] = useState<{ id: string; numero: number } | null>(null);
  const [checkDialogOpen, setCheckDialogOpen] = useState(false);
  const [checkExpenseId, setCheckExpenseId] = useState<string | null>(null);
  const [modoValor, setModoValor] = useState<"tonelada" | "total">("tonelada");
  const [valorTotalManual, setValorTotalManual] = useState("");
  const [primaryPaymentLocked, setPrimaryPaymentLocked] = useState(false);
  const [balancePaymentLocked, setBalancePaymentLocked] = useState(false);
  const isEdit = !!contractId;

  // Pré-preenche a partir do CT-e (e busca veículo/proprietário) ou carrega contrato existente em modo edição
  useEffect(() => {
    if (!open || !cte) return;
    setSavedContract(null);
    setDesconto(emptyDesconto);
    setModoValor("tonelada");
    setValorTotalManual("");
    setPrimaryPaymentLocked(false);
    setBalancePaymentLocked(false);

    const initEdit = async () => {
      const { data: c } = await supabase
        .from("freight_contracts")
        .select("*")
        .eq("id", contractId!)
        .maybeSingle();
      if (!c) return;
      const rawObs = (c as any).observacoes || "";
      const { desconto: parsedDesc, cleanObs } = parseObservacoesDesconto(rawObs);
      setDesconto(parsedDesc);
      setForm({
        contratado_id: (c as any).contratado_id ?? null,
        contratado_nome: (c as any).contratado_nome || "",
        contratado_documento: (c as any).contratado_documento || "",
        contratado_tipo: ((c as any).contratado_tipo as "PF" | "PJ") || "PF",
        motorista_id: (c as any).motorista_id ?? null,
        motorista_nome: (c as any).motorista_nome || "",
        motorista_cpf: (c as any).motorista_cpf || "",
        vehicle_id: (c as any).vehicle_id ?? null,
        placa_veiculo: (c as any).placa_veiculo || "",
        veiculo_modelo: (c as any).veiculo_modelo || "",
        municipio_origem: (c as any).municipio_origem || "",
        uf_origem: (c as any).uf_origem || "",
        municipio_destino: (c as any).municipio_destino || "",
        uf_destino: (c as any).uf_destino || "",
        natureza_carga: (c as any).natureza_carga || "",
        peso_kg: (c as any).peso_kg ? String((c as any).peso_kg) : "",
        valor_tonelada: (c as any).valor_tonelada
          ? maskCurrency(String(Math.round(Number((c as any).valor_tonelada) * 100)))
          : "",
        tipo_pagamento: ((c as any).tipo_pagamento as FreightPaymentMode) || "total",
        valor_adiantamento: Number((c as any).valor_adiantamento || 0) > 0
          ? maskCurrency(String(Math.round(Number((c as any).valor_adiantamento) * 100)))
          : "",
        forma_pagamento: (c as any).forma_pagamento || "",
        numero_cheque: (c as any).numero_cheque || "",
        saldo_forma_pagamento: (c as any).saldo_forma_pagamento || "pix",
        data_vencimento_saldo: (c as any).data_vencimento_saldo || "",
        observacoes: cleanObs,
      });

      const expenseIds = [(c as any).expense_id, (c as any).saldo_expense_id].filter(Boolean);
      if (expenseIds.length > 0) {
        const { data: payables } = await supabase
          .from("expenses")
          .select("id, status")
          .in("id", expenseIds);
        const primary = (payables || []).find((p) => p.id === (c as any).expense_id);
        const balance = (payables || []).find((p) => p.id === (c as any).saldo_expense_id);
        setPrimaryPaymentLocked(primary?.status === "pago" || primary?.status === "parcial");
        setBalancePaymentLocked(balance?.status === "pago" || balance?.status === "parcial");
      }
    };

    if (isEdit) {
      initEdit();
      return;
    }

    const init = async () => {
      const { data: freshCte } = await supabase.from("ctes").select("*").eq("id", cte.id).maybeSingle();
      const linkedCte = { ...cte, ...((freshCte as any) || {}) } as Cte;
      const cAny = linkedCte as any;
      const placa = (linkedCte.placa_veiculo || "").toUpperCase();
      let vehicle: any = null;
      let owner: any = null;
      let driver: any = null;

      if (placa) {
        const { data: v } = await supabase
          .from("vehicles")
          .select("id, plate, brand, model, owner_id, driver_id")
          .eq("plate", placa)
          .maybeSingle();
        vehicle = v;
        if (vehicle?.owner_id) {
          // O cadastro atual usa profiles.id; o fallback mantém vínculos antigos por auth.users.id.
          const { data: p } = await supabase
            .from("profiles")
            .select("id, user_id, full_name, razao_social, cnpj, person_type, category, is_owner")
            .or(`id.eq.${vehicle.owner_id},user_id.eq.${vehicle.owner_id}`)
            .limit(1)
            .maybeSingle();
          owner = p;
        }
      }

      // Buscar dados do motorista (profile + documentos: CPF)
      // Fallback: se cte.motorista_id estiver vazio, tenta pelo driver_id do veículo
      let driverCpf = "";
      let motoristaProfileId: string | null = linkedCte.motorista_id || null;
      if (!motoristaProfileId && vehicle?.driver_id) {
        const { data: dp } = await supabase
          .from("profiles")
          .select("id")
          .eq("user_id", vehicle.driver_id)
          .maybeSingle();
        motoristaProfileId = dp?.id || null;
      }
      if (motoristaProfileId) {
        const { data: d } = await supabase
          .from("profiles")
          .select("id, user_id, full_name, cnpj")
          .eq("id", motoristaProfileId)
          .maybeSingle();
        driver = d;

        if (d?.user_id) {
          const { data: ddoc } = await supabase
            .from("driver_documents")
            .select("cpf")
            .eq("user_id", d.user_id)
            .maybeSingle();
          driverCpf = (ddoc as any)?.cpf || "";
        }
        // Fallback: usar campo cnpj do profile como documento (CPF/CNPJ)
        if (!driverCpf && (d as any)?.cnpj) {
          driverCpf = (d as any).cnpj;
        }
      }

      // Se não há owner via veículo, mas o motorista é proprietário (is_owner), usa-o
      if (!owner && linkedCte.motorista_id) {
        const { data: dOwner } = await supabase
          .from("profiles")
          .select("id, user_id, full_name, razao_social, cnpj, person_type, is_owner")
          .eq("id", linkedCte.motorista_id)
          .maybeSingle();
        if (dOwner?.is_owner) owner = dOwner;
      }

      // Buscar CPF do proprietário (driver_documents.user_id = profiles.user_id)
      let ownerCpf = "";
      if (owner?.user_id) {
        const { data: ownerDoc } = await supabase
          .from("driver_documents")
          .select("cpf")
          .eq("user_id", owner.user_id)
          .maybeSingle();
        ownerCpf = (ownerDoc as any)?.cpf || "";
      }

      const ownerCnpj = owner?.cnpj || "";
      const ptype = (owner?.person_type || "").toString().toLowerCase();
      const isPJ = ptype
        ? (ptype === "pj" || ptype === "cnpj" || ptype === "juridica")
        : !!ownerCnpj && ownerCnpj.replace(/\D/g, "").length === 14;

      // Helper: busca cidade/UF no cadastro de profiles pelo nome do ator
      const lookupActorCity = async (name?: string | null): Promise<{ city: string; uf: string }> => {
        if (!name?.trim()) return { city: "", uf: "" };
        const { data } = await supabase
          .from("profiles")
          .select("address_city, address_state")
          .or(`full_name.ilike.${name.trim()},razao_social.ilike.${name.trim()}`)
          .limit(1)
          .maybeSingle();
          return { city: (data as any)?.address_city || "", uf: (data as any)?.address_state || "" };
      };

      // Origem: trecho oficial do CT-e → endereço/cadastro do expedidor → remetente
      let origemMunicipio =
        resolveContractLocation(linkedCte.municipio_origem_nome, null, null) ||
        resolveContractLocation(cAny.expedidor_municipio_nome, cAny.expedidor_endereco, null) ||
        resolveContractLocation(cAny.remetente_municipio_nome, linkedCte.remetente_endereco, null);
      let origemUf = linkedCte.uf_origem || cAny.expedidor_uf || linkedCte.remetente_uf || "";
      if (!origemMunicipio) {
        const fromExp = await lookupActorCity(cAny.expedidor_nome);
        const fromRem = fromExp.city ? fromExp : await lookupActorCity(linkedCte.remetente_nome);
        origemMunicipio = fromRem.city;
        if (!origemUf) origemUf = fromRem.uf;
      }

      // Destino: trecho oficial do CT-e → endereço/cadastro do recebedor → destinatário
      let destinoMunicipio =
        resolveContractLocation(linkedCte.municipio_destino_nome, null, null) ||
        resolveContractLocation(cAny.recebedor_municipio_nome, cAny.recebedor_endereco, null) ||
        resolveContractLocation(cAny.destinatario_municipio_nome, linkedCte.destinatario_endereco, null);
      let destinoUf = linkedCte.uf_destino || cAny.recebedor_uf || linkedCte.destinatario_uf || "";
      if (!destinoMunicipio) {
        const fromRec = await lookupActorCity(cAny.recebedor_nome);
        const fromDest = fromRec.city ? fromRec : await lookupActorCity(linkedCte.destinatario_nome);
        destinoMunicipio = fromDest.city;
        if (!destinoUf) destinoUf = fromDest.uf;
      }

      setForm({
        contratado_id: owner?.id ?? null,
        contratado_nome: owner ? owner.razao_social || owner.full_name || "" : "",
        contratado_documento: isPJ ? ownerCnpj : (ownerCpf || ownerCnpj),
        contratado_tipo: isPJ ? "PJ" : "PF",
        motorista_id: driver?.id ?? motoristaProfileId,
        motorista_nome: driver?.full_name || cAny.motorista_nome || "",
        motorista_cpf: driverCpf || cAny.motorista_cpf || "",
        vehicle_id: vehicle?.id ?? null,
        placa_veiculo: placa,
        veiculo_modelo: vehicle ? `${vehicle.brand || ""} ${vehicle.model || ""}`.trim() : "",
        municipio_origem: origemMunicipio,
        uf_origem: origemUf,
        municipio_destino: destinoMunicipio,
        uf_destino: destinoUf,
        natureza_carga: cAny.produto_predominante || linkedCte.natureza_operacao || "",
        peso_kg: linkedCte.peso_bruto ? String(linkedCte.peso_bruto) : "",
        // Valor por tonelada deixado em branco propositalmente para o usuário
        // negociar o frete terceiro sem herdar o valor do CT-e.
        valor_tonelada: "",
        tipo_pagamento: "total",
        valor_adiantamento: "",
        forma_pagamento: "",
        numero_cheque: "",
        saldo_forma_pagamento: "pix",
        data_vencimento_saldo: normalizeDateInput(linkedCte.data_emissao) || getLocalDateISO(),
        observacoes: "",
      });
    };
    init();
  }, [open, cte, contractId, isEdit]);

  const pesoTon = (Number(form.peso_kg) || 0) / 1000;
  const valorTonInput = Number(unmaskCurrency(form.valor_tonelada)) || 0;
  const valorBruto = useMemo(
    () =>
      modoValor === "total"
        ? +(Number(unmaskCurrency(valorTotalManual)) || 0).toFixed(2)
        : +(pesoTon * valorTonInput).toFixed(2),
    [modoValor, valorTotalManual, pesoTon, valorTonInput]
  );
  const valorTon = useMemo(
    () => (modoValor === "total" ? (pesoTon > 0 ? +(valorBruto / pesoTon).toFixed(4) : 0) : valorTonInput),
    [modoValor, pesoTon, valorBruto, valorTonInput]
  );
  const descontoTotal = useMemo(() => calcDescontoTotal(desconto), [desconto]);
  const valorTotal = useMemo(() => +(valorBruto - descontoTotal).toFixed(2), [valorBruto, descontoTotal]);
  const isSplitPayment = form.tipo_pagamento === "adiantamento_saldo";
  const valorAdiantamento = roundFreightMoney(Number(unmaskCurrency(form.valor_adiantamento)) || 0);
  const paymentParts = useMemo(
    () => buildFreightPaymentParts(form.tipo_pagamento, valorTotal, valorAdiantamento),
    [form.tipo_pagamento, valorTotal, valorAdiantamento],
  );
  const valorSaldo = paymentParts.find((part) => part.kind === "saldo")?.amount || 0;

  const handleSave = async () => {
    if (!cte) return;
    if (!form.contratado_id) {
      toast({
        title: "Contratado obrigatório",
        description: "Selecione o proprietário do veículo (ou marque o motorista como proprietário no cadastro).",
        variant: "destructive",
      });
      return;
    }
    if (valorBruto <= 0) {
      toast({
        title: "Valor inválido",
        description: modoValor === "total" ? "Informe o valor total do contrato." : "Informe peso e valor por tonelada.",
        variant: "destructive",
      });
      return;
    }
    const paymentError = validateFreightPayment(
      form.tipo_pagamento,
      valorTotal,
      valorAdiantamento,
      form.forma_pagamento,
    );
    if (paymentError) {
      toast({ title: "Pagamento inválido", description: paymentError, variant: "destructive" });
      return;
    }

    setSaving(true);
    try {
      const obs = buildObservacoesComDesconto(form.observacoes, desconto, descontoTotal, valorBruto) || null;
      const paymentPayload = {
        _tipo_pagamento: form.tipo_pagamento,
        _valor_adiantamento: isSplitPayment ? valorAdiantamento : 0,
        _forma_pagamento: form.forma_pagamento || null,
        _numero_cheque: form.forma_pagamento === "cheque" ? (form.numero_cheque.trim() || null) : null,
        _saldo_forma_pagamento: isSplitPayment ? (form.saldo_forma_pagamento || "pix") : "pix",
        _data_vencimento_saldo: isSplitPayment ? (form.data_vencimento_saldo || null) : null,
      };
      let resultId: string;

      if (isEdit && contractId) {
        const { error } = await supabase.rpc("update_freight_contract_with_payables", {
          _contract_id: contractId,
          _contratado_id: form.contratado_id,
          _contratado_nome: maskName(form.contratado_nome),
          _contratado_documento: form.contratado_documento || null,
          _contratado_tipo: form.contratado_tipo,
          _motorista_id: form.motorista_id,
          _motorista_nome: form.motorista_nome ? maskName(form.motorista_nome) : null,
          _motorista_cpf: form.motorista_cpf || null,
          _vehicle_id: form.vehicle_id,
          _placa_veiculo: form.placa_veiculo || null,
          _veiculo_modelo: form.veiculo_modelo || null,
          _municipio_origem: form.municipio_origem || null,
          _uf_origem: form.uf_origem || null,
          _municipio_destino: form.municipio_destino || null,
          _uf_destino: form.uf_destino || null,
          _natureza_carga: form.natureza_carga || null,
          _peso_kg: Number(form.peso_kg) || 0,
          _valor_tonelada: valorTon,
          _valor_total: valorTotal,
          _observacoes: obs,
          _user_id: user?.id ?? null,
          ...paymentPayload,
        });
        if (error) throw error;
        resultId = contractId;
      } else {
        const { data, error } = await supabase.rpc("create_freight_contract_with_payables", {
          _cte_id: cte.id,
          _establishment_id: cte.establishment_id || null,
          _contratado_id: form.contratado_id,
          _contratado_nome: maskName(form.contratado_nome),
          _contratado_documento: form.contratado_documento || null,
          _contratado_tipo: form.contratado_tipo,
          _motorista_id: form.motorista_id,
          _motorista_nome: form.motorista_nome ? maskName(form.motorista_nome) : null,
          _motorista_cpf: form.motorista_cpf || null,
          _vehicle_id: form.vehicle_id,
          _placa_veiculo: form.placa_veiculo || null,
          _veiculo_modelo: form.veiculo_modelo || null,
          _municipio_origem: form.municipio_origem || null,
          _uf_origem: form.uf_origem || null,
          _municipio_destino: form.municipio_destino || null,
          _uf_destino: form.uf_destino || null,
          _natureza_carga: form.natureza_carga || null,
          _peso_kg: Number(form.peso_kg) || 0,
          _valor_tonelada: valorTon,
          _valor_total: valorTotal,
          _observacoes: obs,
          _user_id: user?.id ?? null,
          ...paymentPayload,
        });
        if (error) throw error;
        resultId = data as string;
      }

      const { data: created, error: createdError } = await supabase
        .from("freight_contracts")
        .select("id, numero, expense_id, saldo_expense_id")
        .eq("id", resultId)
        .single();
      if (createdError) throw createdError;

      if (created?.expense_id) setCheckExpenseId(created.expense_id);

      setSavedContract({ id: created!.id, numero: created!.numero });
      toast({
        title: isEdit ? "Contrato atualizado" : "Contrato gerado",
        description: valorTotal > 0
          ? `Contrato Nº ${created!.numero} ${isEdit ? "atualizado" : "criado"} e ${isSplitPayment ? "contas do adiantamento e do saldo sincronizadas" : "conta a pagar sincronizada"}.`
          : `Contrato Nº ${created!.numero} ${isEdit ? "atualizado" : "criado"} sem conta a pagar (descontos zeraram o valor).`,
      });
      onSaved?.();
    } catch (err: any) {
      toast({ title: isEdit ? "Erro ao atualizar contrato" : "Erro ao gerar contrato", description: err.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handlePrint = async () => {
    if (!savedContract || !cte) return;
    const html = await buildFullContractHtml({
      numero: savedContract.numero,
      data_contrato: new Date().toISOString().slice(0, 10),
      contratado_id: form.contratado_id,
      contratado_nome: form.contratado_nome,
      contratado_documento: form.contratado_documento,
      contratado_tipo: form.contratado_tipo,
      motorista_id: form.motorista_id,
      motorista_nome: form.motorista_nome,
      motorista_cpf: form.motorista_cpf,
      vehicle_id: form.vehicle_id,
      placa_veiculo: form.placa_veiculo,
      veiculo_modelo: form.veiculo_modelo,
      municipio_origem: form.municipio_origem,
      uf_origem: form.uf_origem,
      municipio_destino: form.municipio_destino,
      uf_destino: form.uf_destino,
      natureza_carga: form.natureza_carga,
      peso_kg: Number(form.peso_kg) || 0,
      valor_tonelada: valorTon,
      valor_total: valorTotal,
      tipo_pagamento: form.tipo_pagamento,
      valor_adiantamento: isSplitPayment ? valorAdiantamento : 0,
      valor_saldo: isSplitPayment ? valorSaldo : 0,
      forma_pagamento: form.forma_pagamento || null,
      saldo_forma_pagamento: isSplitPayment ? form.saldo_forma_pagamento : null,
      observacoes: buildObservacoesComDesconto(form.observacoes, desconto, descontoTotal, valorBruto),
      cte_id: (cte as any).id,
      establishment_id: (cte as any).establishment_id ?? null,
      cte: { numero: (cte as any).numero, serie: (cte as any).serie, tipo_talao: (cte as any).tipo_talao },
    });
    openPrintWindow(html);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-display flex items-center gap-2">
            <FileSignature className="w-5 h-5" /> {isEdit ? "Editar Contrato de Frete" : "Contrato de Frete"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Edite os dados do contrato. As contas a pagar pendentes serão atualizadas automaticamente."
              : "Escolha frete total ou adiantamento com saldo. As contas a pagar serão geradas no plano \"Frete Terceiros\"."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Contratado */}
          <Card>
            <CardContent className="pt-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Building2 className="w-4 h-4" /> Contratado (Proprietário)
              </div>
              <PersonSearchInput
                categories={["proprietario", "motorista"]}
                placeholder="Buscar proprietário..."
                selectedName={form.contratado_nome}
                onSelect={async (p) => {
                  // Busca dados completos do profile (documento e tipo)
                  const { data: full } = await supabase
                    .from("profiles")
                    .select("id, user_id, full_name, razao_social, cnpj, person_type")
                    .eq("id", p.id)
                    .maybeSingle();
                  let cpfDoc = "";
                  if (full?.user_id) {
                    const { data: doc } = await supabase
                      .from("driver_documents")
                      .select("cpf")
                      .eq("user_id", full.user_id)
                      .maybeSingle();
                    cpfDoc = (doc as any)?.cpf || "";
                  }
                  const cnpj = full?.cnpj || p.cnpj || "";
                  const ptype = (full?.person_type || "").toString().toLowerCase();
                  const isPJ = ptype
                    ? (ptype === "pj" || ptype === "cnpj" || ptype === "juridica")
                    : !!cnpj && cnpj.replace(/\D/g, "").length === 14;
                  setForm((f) => ({
                    ...f,
                    contratado_id: p.id,
                    contratado_nome: full?.razao_social || full?.full_name || p.razao_social || p.full_name,
                    contratado_documento: isPJ ? cnpj : (cpfDoc || cnpj),
                    contratado_tipo: isPJ ? "PJ" : "PF",
                  }));
                }}
                onClear={() =>
                  setForm((f) => ({
                    ...f,
                    contratado_id: null,
                    contratado_nome: "",
                    contratado_documento: "",
                    contratado_tipo: "PF",
                  }))
                }
              />
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <Label className="text-xs">Documento (CPF/CNPJ)</Label>
                  <Input
                    value={form.contratado_documento}
                    readOnly
                    disabled
                    placeholder="Preenchido automaticamente"
                  />
                </div>
                <div>
                  <Label className="text-xs">Tipo</Label>
                  <Input
                    value={form.contratado_tipo}
                    readOnly
                    disabled
                    className="font-semibold text-center"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Motorista e Veículo */}
          <Card>
            <CardContent className="pt-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Truck className="w-4 h-4" /> Motorista e Veículo
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">Motorista</Label>
                  <Input
                    value={form.motorista_nome}
                    onChange={(e) => setForm((f) => ({ ...f, motorista_nome: e.target.value }))}
                  />
                </div>
                <div>
                  <Label className="text-xs">CPF do motorista</Label>
                  <Input
                    value={form.motorista_cpf}
                    onChange={(e) => setForm((f) => ({ ...f, motorista_cpf: e.target.value }))}
                  />
                </div>
                <div>
                  <Label className="text-xs">Placa</Label>
                  <Input
                    value={form.placa_veiculo}
                    onChange={(e) => setForm((f) => ({ ...f, placa_veiculo: e.target.value.toUpperCase() }))}
                  />
                </div>
                <div>
                  <Label className="text-xs">Modelo</Label>
                  <Input
                    value={form.veiculo_modelo}
                    onChange={(e) => setForm((f) => ({ ...f, veiculo_modelo: e.target.value }))}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Origem/Destino e Carga */}
          <Card>
            <CardContent className="pt-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <User className="w-4 h-4" /> Trecho e Carga
              </div>

              <div className="space-y-2">
                <div className="grid grid-cols-4 gap-3">
                  <div className="col-span-3">
                    <Label className="text-xs">Município de origem</Label>
                    <Input
                      value={form.municipio_origem}
                      onChange={(e) => setForm((f) => ({ ...f, municipio_origem: e.target.value }))}
                    />
                  </div>
                  <div>
                    <Label className="text-xs">UF</Label>
                    <Input
                      value={form.uf_origem}
                      onChange={(e) => setForm((f) => ({ ...f, uf_origem: e.target.value.toUpperCase() }))}
                      maxLength={2}
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="grid grid-cols-4 gap-3">
                  <div className="col-span-3">
                    <Label className="text-xs">Município de destino</Label>
                    <Input
                      value={form.municipio_destino}
                      onChange={(e) => setForm((f) => ({ ...f, municipio_destino: e.target.value }))}
                    />
                  </div>
                  <div>
                    <Label className="text-xs">UF</Label>
                    <Input
                      value={form.uf_destino}
                      onChange={(e) => setForm((f) => ({ ...f, uf_destino: e.target.value.toUpperCase() }))}
                      maxLength={2}
                    />
                  </div>
                </div>
              </div>

              <div>
                <Label className="text-xs">Natureza da carga</Label>
                <Input
                  value={form.natureza_carga}
                  onChange={(e) => setForm((f) => ({ ...f, natureza_carga: e.target.value }))}
                />
              </div>
            </CardContent>
          </Card>

          {/* Valores */}
          <Card>
            <CardContent className="pt-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Coins className="w-4 h-4" /> Valores do Contrato
              </div>
              <div className="inline-flex rounded-md border p-0.5 gap-0.5">
                <Button
                  type="button"
                  size="sm"
                  variant={modoValor === "tonelada" ? "default" : "ghost"}
                  className="h-7 text-xs px-3"
                  disabled={balancePaymentLocked}
                  onClick={() => setModoValor("tonelada")}
                >
                  Por tonelada
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={modoValor === "total" ? "default" : "ghost"}
                  className="h-7 text-xs px-3"
                  disabled={balancePaymentLocked}
                  onClick={() => {
                    setModoValor("total");
                    if (!unmaskCurrency(valorTotalManual) || Number(unmaskCurrency(valorTotalManual)) === 0) {
                      const bruto = +(pesoTon * valorTonInput).toFixed(2);
                      if (bruto > 0) setValorTotalManual(maskCurrency(String(Math.round(bruto * 100))));
                    }
                  }}
                >
                  Valor total
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">Peso (kg) *</Label>
                  <Input
                    type="number"
                    value={form.peso_kg}
                    disabled={balancePaymentLocked}
                    onChange={(e) => setForm((f) => ({ ...f, peso_kg: e.target.value }))}
                  />
                  <p className="text-[10px] text-muted-foreground mt-1">
                    {pesoTon.toLocaleString("pt-BR", { maximumFractionDigits: 3 })} t
                  </p>
                </div>
                {modoValor === "tonelada" ? (
                  <div>
                    <Label className="text-xs">Valor por tonelada *</Label>
                    <Input
                      value={form.valor_tonelada}
                      disabled={balancePaymentLocked}
                      onChange={(e) => setForm((f) => ({ ...f, valor_tonelada: maskCurrency(e.target.value) }))}
                      placeholder="R$ 0,00"
                    />
                  </div>
                ) : (
                  <div>
                    <Label className="text-xs">Valor bruto total *</Label>
                    <Input
                      value={valorTotalManual}
                      disabled={balancePaymentLocked}
                      onChange={(e) => setValorTotalManual(maskCurrency(e.target.value))}
                      placeholder="R$ 0,00"
                    />
                    <p className="text-[10px] text-muted-foreground mt-1">
                      {pesoTon > 0 ? `≈ ${formatCurrency(valorTon)}/t` : "Informe o peso para calcular o valor/t"}
                    </p>
                  </div>
                )}
              </div>
              <div className="bg-muted/30 rounded-md px-3 py-2 flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Valor bruto do frete</span>
                <span className="font-semibold text-sm">{formatCurrency(valorBruto)}</span>
              </div>

              <fieldset disabled={balancePaymentLocked} className="contents">
                <CteDescontoFields value={desconto} onChange={setDesconto} />
              </fieldset>

              <div className="bg-primary/5 border border-primary/20 rounded-md px-3 py-2 flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Valor total a pagar (frete terceiro)</span>
                <span className="font-semibold text-base text-primary">{formatCurrency(valorTotal)}</span>
              </div>
              <div>
                <Label className="text-xs">Observações</Label>
                <Textarea
                  rows={2}
                  value={form.observacoes}
                  onChange={(e) => setForm((f) => ({ ...f, observacoes: e.target.value }))}
                />
              </div>
            </CardContent>
          </Card>

          {/* Pagamento ao contratado */}
          <Card>
            <CardContent className="pt-4 space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Coins className="w-4 h-4" /> Pagamento ao Contratado
              </div>

              <div>
                <Label className="text-xs">Modalidade do pagamento</Label>
                <RadioGroup
                  value={form.tipo_pagamento}
                  disabled={primaryPaymentLocked || balancePaymentLocked}
                  onValueChange={(value) => setForm((f) => ({
                    ...f,
                    tipo_pagamento: value as FreightPaymentMode,
                    valor_adiantamento: value === "total" ? "" : f.valor_adiantamento,
                    saldo_forma_pagamento: value === "adiantamento_saldo" ? (f.saldo_forma_pagamento || "pix") : "pix",
                  }))}
                  className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-1"
                >
                  <Label
                    htmlFor="pagamento-total"
                    className={`flex items-center gap-2 rounded-md border px-3 py-2 text-xs font-normal cursor-pointer ${form.tipo_pagamento === "total" ? "border-primary bg-primary/5" : ""}`}
                  >
                    <RadioGroupItem id="pagamento-total" value="total" />
                    Frete total — uma conta a pagar
                  </Label>
                  <Label
                    htmlFor="pagamento-adiantamento"
                    className={`flex items-center gap-2 rounded-md border px-3 py-2 text-xs font-normal cursor-pointer ${form.tipo_pagamento === "adiantamento_saldo" ? "border-primary bg-primary/5" : ""}`}
                  >
                    <RadioGroupItem id="pagamento-adiantamento" value="adiantamento_saldo" />
                    Adiantamento + saldo — duas contas
                  </Label>
                </RadioGroup>
              </div>

              {isSplitPayment && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs">Valor do adiantamento *</Label>
                    <Input
                      value={form.valor_adiantamento}
                      disabled={primaryPaymentLocked || balancePaymentLocked}
                      onChange={(e) => setForm((f) => ({ ...f, valor_adiantamento: maskCurrency(e.target.value) }))}
                      placeholder="R$ 0,00"
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Saldo do frete</Label>
                    <Input value={formatCurrency(valorSaldo)} readOnly disabled className="font-semibold" />
                  </div>
                </div>
              )}

              <div className={isSplitPayment ? "grid grid-cols-1 sm:grid-cols-2 gap-3" : ""}>
                <div>
                  <Label className="text-xs">{isSplitPayment ? "Forma de pagamento do adiantamento *" : "Forma de pagamento"}</Label>
                  <Select
                    value={form.forma_pagamento}
                    disabled={primaryPaymentLocked || balancePaymentLocked}
                    onValueChange={(v) => setForm((f) => ({ ...f, forma_pagamento: v, numero_cheque: v === "cheque" ? f.numero_cheque : "" }))}
                  >
                    <SelectTrigger className="h-9"><SelectValue placeholder="Selecione..." /></SelectTrigger>
                    <SelectContent>
                      {FORMA_PAGAMENTO_OPTIONS.map((o) => (
                        <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {isSplitPayment && (
                  <div>
                    <Label className="text-xs">Forma de pagamento do saldo</Label>
                    <Select
                      value={form.saldo_forma_pagamento}
                      disabled={balancePaymentLocked}
                      onValueChange={(value) => setForm((f) => ({ ...f, saldo_forma_pagamento: value }))}
                    >
                      <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {FORMA_PAGAMENTO_OPTIONS.map((o) => (
                          <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>

              {isSplitPayment && (
                <div>
                  <Label className="text-xs">Vencimento previsto do saldo</Label>
                  <Input
                    type="date"
                    className="h-9"
                    value={form.data_vencimento_saldo}
                    disabled={balancePaymentLocked}
                    onChange={(e) => setForm((f) => ({ ...f, data_vencimento_saldo: e.target.value }))}
                  />
                  <p className="text-[10px] text-muted-foreground mt-1">
                    O saldo será pago após a entrega da mercadoria e a apresentação do comprovante.
                  </p>
                </div>
              )}

              {(primaryPaymentLocked || balancePaymentLocked) && (
                <p className="text-[10px] text-muted-foreground">
                  {primaryPaymentLocked && "O adiantamento ou frete já possui pagamento e seu valor está protegido. "}
                  {balancePaymentLocked && "O saldo já possui pagamento e seus valores estão protegidos."}
                </p>
              )}

              {form.forma_pagamento === "cheque" && (
                <div className="rounded-md border border-border bg-muted/30 p-3 grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
                  <div>
                    <Label className="text-xs">Número do Cheque{isSplitPayment ? " do Adiantamento" : ""}</Label>
                    <Input
                      className="h-9"
                      value={form.numero_cheque}
                      disabled={primaryPaymentLocked || balancePaymentLocked}
                      onChange={(e) => setForm((f) => ({ ...f, numero_cheque: e.target.value }))}
                      placeholder="Ex: 000123"
                    />
                  </div>
                  <Button
                    type="button"
                    className="h-9 gap-1.5"
                    disabled={primaryPaymentLocked || balancePaymentLocked}
                    onClick={() => {
                      if ((isSplitPayment ? valorAdiantamento : valorTotal) <= 0) {
                        toast({ title: "Informe os valores antes de emitir o cheque", variant: "destructive" });
                        return;
                      }
                      setCheckDialogOpen(true);
                    }}
                  >
                    <Printer className="h-4 w-4" /> Gerar e Imprimir Cheque
                  </Button>
                  <p className="sm:col-span-2 text-[10px] text-muted-foreground">
                    Você pode apenas registrar o número do cheque, sem imprimir a folha.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="flex gap-2 sticky bottom-0 bg-background pt-3 pb-2">
            {!savedContract ? (
              <>
                <Button variant="outline" className="flex-1" onClick={() => onOpenChange(false)}>
                  Cancelar
                </Button>
                <Button className="flex-1 gap-2" onClick={handleSave} disabled={saving}>
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {isEdit ? "Salvar Alterações" : isSplitPayment ? "Gerar Contrato e 2 Contas a Pagar" : "Gerar Contrato e Conta a Pagar"}
                </Button>
              </>
            ) : (
              <>
                <Button variant="outline" className="flex-1" onClick={() => onOpenChange(false)}>
                  Fechar
                </Button>
                <Button className="flex-1 gap-2" onClick={handlePrint}>
                  <Printer className="w-4 h-4" />
                  Imprimir Contrato Nº {savedContract.numero}
                </Button>
              </>
            )}
          </div>
        </div>
      </DialogContent>

      <CheckIssueDialog
        open={checkDialogOpen}
        onOpenChange={setCheckDialogOpen}
        data={{
          expenseId: checkExpenseId,
          freightContractId: savedContract?.id || contractId || null,
          empresaId: cte?.establishment_id || null,
          vinculoTipo: "contrato_frete",
          valor: isSplitPayment ? valorAdiantamento : valorTotal,
          nominal: form.motorista_nome?.trim() || form.contratado_nome?.trim() || "",
          favorecidoId: form.motorista_nome?.trim() ? form.motorista_id : form.contratado_id,
          beneficiaryOptions: freightChequeBeneficiaries(
            { id: form.contratado_id, name: form.contratado_nome, document: form.contratado_documento },
            { id: form.motorista_id, name: form.motorista_nome, document: form.motorista_cpf },
          ),
          data: new Date().toISOString().slice(0, 10),
          historico: `Contrato de frete${savedContract ? ` Nº ${savedContract.numero}` : ""}${form.placa_veiculo ? ` - ${form.placa_veiculo}` : ""}`,
          numeroCheque: form.numero_cheque || null,
        }}
        onSaved={(num) => setForm((f) => ({ ...f, numero_cheque: num || f.numero_cheque }))}

      />
    </Dialog>
  );
}

// ----------------- Helpers -----------------
function buildObservacoesComDesconto(
  base: string,
  desconto: DescontoState,
  total: number,
  valorBruto: number,
): string {
  if (desconto.tipo === "nenhum" || total <= 0) return base || "";
  const fmt = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  let linha = "";
  if (desconto.tipo === "diesel") {
    const litros = parseFloat((desconto.litros || "0").replace(",", ".")) || 0;
    const vl = Number(unmaskCurrency(desconto.valorLitro)) || 0;
    linha = `Desconto Diesel: ${litros.toLocaleString("pt-BR")} L × ${fmt(vl)} = ${fmt(total)}`;
  } else {
    linha = `Desconto (${desconto.descricao || "outros"}): ${fmt(total)}`;
  }
  const resumo = `Bruto ${fmt(valorBruto)} − ${linha} → Líquido ${fmt(valorBruto - total)}`;
  return [base, linha, resumo].filter(Boolean).join("\n");
}


/** Reverte texto de observações para o estado do desconto, removendo as linhas/trechos gerados. */
function parseObservacoesDesconto(raw: string): { desconto: DescontoState; cleanObs: string } {
  if (!raw) return { desconto: emptyDesconto, cleanObs: "" };

  const moneyToNum = (s: string): number => {
    const cleaned = s.replace(/[^\d,.\-]/g, "");
    if (!cleaned) return 0;
    // Se tem vírgula → vírgula é decimal (BR), pontos são milhar.
    // Senão → ponto é decimal (formato importado em lote).
    const normalized = cleaned.includes(",")
      ? cleaned.replace(/\./g, "").replace(",", ".")
      : cleaned;
    const n = parseFloat(normalized);
    return Number.isFinite(n) ? n : 0;
  };
  const numToMaskedCurrency = (n: number) => maskCurrency(String(Math.round(n * 100)));
  const numToLitrosStr = (n: number) =>
    n.toLocaleString("pt-BR", { maximumFractionDigits: 4, useGrouping: false });

  // Aceita: "Desconto Diesel: 150 L × R$ 5,00 = R$ 750,00"
  // e também: "Desconto diesel: 288.71L × R$ 7.39 = R$ 2133.57" (sem espaço antes de L, ponto decimal)
  const diesel = /Desconto\s+Diesel\s*:\s*([\d.,]+)\s*L\s*[×x*]\s*(R?\$?\s*[\d.,]+)\s*=\s*(R?\$?\s*[\d.,]+)/i;
  // "Desconto (descricao): R$ 100,00"
  const outros = /Desconto\s*\(([^)]+)\)\s*:\s*(R?\$?\s*[\d.,]+)/i;
  // Linha resumo: "Bruto ... → Líquido ..."
  const resumo = /(Bruto\s+R?\$?|→\s*L[ií]quido)/i;

  let desconto: DescontoState = emptyDesconto;
  const lines = raw.split(/\r?\n/);
  const kept: string[] = [];

  for (let ln of lines) {
    const md = ln.match(diesel);
    if (md) {
      desconto = {
        tipo: "diesel",
        litros: numToLitrosStr(moneyToNum(md[1])),
        valorLitro: numToMaskedCurrency(moneyToNum(md[2])),
        descricao: "",
        valor: "",
      };
      ln = ln.replace(diesel, "").trim().replace(/[.;,\s-]+$/, "");
      if (ln) kept.push(ln);
      continue;
    }
    const mo = ln.match(outros);
    if (mo) {
      desconto = {
        tipo: "outros",
        litros: "",
        valorLitro: "",
        descricao: mo[1].trim(),
        valor: numToMaskedCurrency(moneyToNum(mo[2])),
      };
      ln = ln.replace(outros, "").trim().replace(/[.;,\s-]+$/, "");
      if (ln) kept.push(ln);
      continue;
    }
    if (resumo.test(ln)) continue;
    kept.push(ln);
  }

  return { desconto, cleanObs: kept.join("\n").replace(/\n+$/, "").trim() };
}

