import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/lib/notice";
import { format } from "date-fns";
import { formatCurrency, maskCurrency, unmaskCurrency } from "@/lib/masks";
import { getLocalDateISO, formatDateBR } from "@/lib/date";
import { listCardInvoices, payPayableWithCard, type CardInvoiceOption } from "@/services/creditCardPayableLink";


const FORMA_PAGAMENTO_OPTIONS = [
  { value: "pix", label: "PIX" },
  { value: "ted", label: "TED" },
  { value: "boleto", label: "Boleto" },
  { value: "cartao_credito", label: "Cartão de Crédito" },
  { value: "cartao_debito", label: "Cartão de Débito" },
  { value: "transferencia", label: "Transferência" },
  { value: "dinheiro", label: "Dinheiro" },
  { value: "cheque", label: "Cheque" },
];

interface PaymentRecord {
  id: string;
  valor: number;
  forma_pagamento: string;
  data_pagamento: string;
  observacoes: string | null;
  created_at: string;
}

/** Optional: when paying a specific installment */
export interface InstallmentContext {
  installmentId: string;
  numeroParcela: number;
  totalParcelas: number;
  valorParcela: number;
  /** Valor já pago anteriormente nesta parcela (pagamentos parciais) */
  valorPagoParcela?: number;
  dataVencimentoParcela: string;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  expenseId: string;
  valorTotal: number;
  valorPago: number;
  planoContasId?: string | null;
  empresaId?: string | null;
  unidadeId?: string | null;
  descricao?: string | null;
  contaBancariaIdPreset?: string | null;
  favorecidoNome?: string | null;
  dataVencimento?: string | null;
  /** When set, the dialog operates on a single installment */
  installment?: InstallmentContext | null;
  onSaved: () => void;
}

export function PaymentDischargeDialog({
  open, onOpenChange, expenseId, valorTotal, valorPago,
  descricao, favorecidoNome, dataVencimento, installment, onSaved,
}: Props) {
  const { user } = useAuth();

  // Determine the effective amount for this payment context
  const isInstallmentMode = !!installment;
  const effectiveTotal = isInstallmentMode ? installment!.valorParcela : valorTotal;
  const effectivePago = isInstallmentMode ? Number(installment!.valorPagoParcela || 0) : valorPago;
  const saldoRestante = effectiveTotal - effectivePago;
  const effectiveVencimento = isInstallmentMode ? installment!.dataVencimentoParcela : dataVencimento;

  const [reembolsoNome, setReembolsoNome] = useState<string | null>(null);
  const [reservedReembolso, setReservedReembolso] = useState(false);
  useEffect(() => {
    if (!open) return;
    setReembolsoNome(null); setReservedReembolso(false);
    supabase.from("expenses").select("is_reembolso,reembolso_colaborador_nome,reembolso_folha_item_id").eq("id", expenseId).single().then(({ data }) => { if (data) { setReembolsoNome(data.is_reembolso ? data.reembolso_colaborador_nome : null); setReservedReembolso(!!data.reembolso_folha_item_id); } });
  }, [open, expenseId]);
  const [valor, setValor] = useState(String(saldoRestante));
  const [formaPagamento, setFormaPagamento] = useState("");
  const [observacoes, setObservacoes] = useState("");
  const [saving, setSaving] = useState(false);
  const [history, setHistory] = useState<PaymentRecord[]>([]);
  const [dataPagamento, setDataPagamento] = useState<string>(getLocalDateISO());
  const [cardInvoices, setCardInvoices] = useState<CardInvoiceOption[]>([]);
  const [cardInvoiceId, setCardInvoiceId] = useState<string>("");

  const isCard = formaPagamento === "cartao_credito";

  useEffect(() => {
    if (open && expenseId) {
      const restante = isInstallmentMode
        ? Math.max(installment!.valorParcela - Number(installment!.valorPagoParcela || 0), 0)
        : (valorTotal - valorPago);
      setValor(String(restante));
      setObservacoes("");
      setFormaPagamento("");
      setDataPagamento(getLocalDateISO());
      setCardInvoiceId("");
      loadHistory();
    }
  }, [open, expenseId, installment?.installmentId]);

  // Carrega faturas de cartão apenas quando a forma "Cartão de Crédito" é escolhida.
  useEffect(() => {
    if (!open || !isCard) return;
    (async () => {
      try {
        const list = await listCardInvoices();
        setCardInvoices(list);
        // Sugere a fatura cujo mês de referência corresponde à data do pagamento.
        const ym = (dataPagamento || "").slice(0, 7);
        const suggested =
          list.find((i) => i.status !== "paga" && (i.due_date || "").slice(0, 7) === ym) ||
          list.find((i) => i.status === "aberta");
        setCardInvoiceId((prev) => prev || suggested?.id || "");
      } catch (e: any) {
        toast.error(e.message || "Erro ao carregar faturas de cartão");
      }
    })();
  }, [open, isCard]);

  const loadHistory = async () => {
    const { data } = await supabase
      .from("expense_payments" as any)
      .select("*")
      .eq("expense_id", expenseId)
      .order("created_at", { ascending: false });
    setHistory((data as any) || []);
  };


  const [modoMenor, setModoMenor] = useState<"" | "parcial" | "desconto">("");
  const valorMenor = !isCard && Number(valor) > 0 && Number(valor) + 0.005 < saldoRestante;

  const handleConfirm = async () => {
    const modo = valorMenor ? modoMenor : undefined;
    if (reservedReembolso) return toast.warning("Reembolso reservado na folha. Efetue o pagamento pelo RH.");
    if (reembolsoNome && isCard) return toast.warning("Reembolso deve ser pago ao colaborador, não lançado como compra no cartão.");
    const valorNum = Number(valor);
    if (!valorNum || valorNum <= 0) return toast.error("Informe o valor");
    if (!formaPagamento) return toast.error("Selecione a forma de pagamento");
    if (!dataPagamento) return toast.error("Informe a data do pagamento");

    // ---- CARTÃO DE CRÉDITO: troca de credor, sem saída de caixa ----
    if (isCard) {
      if (!cardInvoiceId) return toast.error("Selecione a fatura do cartão que receberá o lançamento");
      setSaving(true);
      try {
        const { data: exp } = await supabase
          .from("expenses")
          .select("descricao, favorecido_id, favorecido_nome, plano_contas_id, centro_custo")
          .eq("id", expenseId)
          .maybeSingle();
        const e: any = exp || {};
        const parcelaSufixo = isInstallmentMode
          ? ` (parcela ${installment!.numeroParcela}/${installment!.totalParcelas})`
          : "";
        await payPayableWithCard({
          invoiceId: cardInvoiceId,
          expenseId,
          installmentId: isInstallmentMode ? installment!.installmentId : null,
          valor: valorNum,
          dataPagamento,
          descricao: `${e.descricao || descricao || "Conta a pagar"}${parcelaSufixo}`,
          favorecidoId: e.favorecido_id || null,
          favorecidoNome: e.favorecido_nome || favorecidoNome || null,
          planoContasId: e.plano_contas_id || null,
          centroCusto: e.centro_custo || null,
          userId: user?.id,
          observacoes: observacoes.trim() || null,
        });
        toast.success("Conta quitada no cartão de crédito — lançamento criado na fatura (sem impacto no caixa).");
        setSaving(false);
        onOpenChange(false);
        onSaved();
      } catch (err: any) {
        toast.error(err.message || "Erro ao lançar no cartão");
        setSaving(false);
      }
      return;
    }



    // Valor abaixo do saldo: perguntar se é pagamento parcial ou desconto do fornecedor
    if (valorMenor && !modo) return toast.warning("Informe se é pagamento parcial ou desconto do fornecedor");
    const desconto = modo === "desconto" ? Math.round((saldoRestante - valorNum) * 100) / 100 : 0;

    // Calculate interest: any amount above the remaining balance is interest
    const juros = Math.max(0, Math.round((valorNum - saldoRestante) * 100) / 100);
    const valorPrincipal = Math.round((valorNum - juros + desconto) * 100) / 100;

    setSaving(true);
    const dataPagISO = dataPagamento;

    // Insert payment record with interest
    const { error: payErr } = await supabase.from("expense_payments" as any).insert({
      expense_id: expenseId,
      valor: valorNum,
      forma_pagamento: formaPagamento,
      data_pagamento: dataPagISO,
      observacoes: juros > 0
        ? `${observacoes.trim() ? observacoes.trim() + ' | ' : ''}Juros por atraso: R$ ${juros.toFixed(2).replace('.', ',')}`
        : desconto > 0
          ? `${observacoes.trim() ? observacoes.trim() + ' | ' : ''}Desconto do fornecedor: R$ ${desconto.toFixed(2).replace('.', ',')}`
          : (observacoes.trim() || null),
      created_by: user?.id,
      juros: juros,
      desconto: desconto,
      installment_id: isInstallmentMode ? installment!.installmentId : null,
    } as any);
    if (payErr) { toast.error(payErr.message); setSaving(false); return; }

    if (isInstallmentMode) {
      // ---- INSTALLMENT MODE: quita a parcela só se o principal cobrir o saldo dela ----
      const quitou = valorPrincipal + 0.005 >= saldoRestante;
      if (quitou) {
        const { error: instErr } = await supabase
          .from("expense_installments")
          .update({ status: "pago" } as any)
          .eq("id", installment!.installmentId);
        if (instErr) { toast.error(instErr.message); setSaving(false); return; }
      }

      // Valor pago e situação da conta são recalculados pelo banco a partir dos pagamentos.
      const { error } = await supabase.from("expenses").update({
        forma_pagamento: formaPagamento,
        data_pagamento: dataPagISO,
      } as any).eq("id", expenseId);

      if (error) { toast.error(error.message); setSaving(false); return; }
      toast.success(quitou
        ? `Parcela ${installment!.numeroParcela}/${installment!.totalParcelas} quitada`
        : `Pagamento parcial registrado na parcela ${installment!.numeroParcela}/${installment!.totalParcelas}`);
    } else {
      // ---- REGULAR MODE: update expense directly ----
      // Valor pago e situação são recalculados pelo banco a partir dos pagamentos
      // (somar aqui duplicava o valor quando o saldo exibido já estava atualizado).
      const novoStatus = valorPago + valorPrincipal + 0.005 >= valorTotal ? "pago" : "parcial";

      const { error } = await supabase.from("expenses").update({
        forma_pagamento: formaPagamento,
        data_pagamento: dataPagISO,
      } as any).eq("id", expenseId);

      if (error) { toast.error(error.message); setSaving(false); return; }
      toast.success(novoStatus === "pago" ? "Despesa quitada" : "Pagamento parcial registrado");
    }

    setSaving(false);
    onOpenChange(false);
    onSaved();
  };

  const formaLabel = (v: string) => FORMA_PAGAMENTO_OPTIONS.find(o => o.value === v)?.label || v;

  const titleText = isInstallmentMode
    ? `Pagamento — Parcela ${installment!.numeroParcela}/${installment!.totalParcelas}`
    : "Baixa de Pagamento";

  return (
    <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{titleText}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {reservedReembolso && <p className="text-xs text-destructive">Reembolso reservado na folha. Efetue o pagamento pelo RH.</p>}
          {/* Resumo */}
          <div className="rounded-md border border-border bg-muted/30 p-3 space-y-1.5">
            {(favorecidoNome || descricao) && (
              <p className="text-sm font-medium text-foreground">{reembolsoNome || favorecidoNome || descricao}</p>
            )}
            {effectiveVencimento && (
              <p className="text-xs text-muted-foreground">Vencimento: {formatDateBR(effectiveVencimento)}</p>
            )}
            <div className="flex items-center gap-4 text-sm flex-wrap">
              {isInstallmentMode ? (
                <>
                  <span className="text-muted-foreground">Valor da parcela: <strong className="text-foreground">{formatCurrency(effectiveTotal)}</strong></span>
                  {effectivePago > 0 && <span className="text-muted-foreground">Pago: <strong className="text-foreground">{formatCurrency(effectivePago)}</strong></span>}
                  {effectivePago > 0 && <span className="text-muted-foreground">Restante: <strong className="text-primary font-bold">{formatCurrency(saldoRestante)}</strong></span>}
                  <span className="text-muted-foreground text-xs">(Total da conta: {formatCurrency(valorTotal)})</span>
                </>
              ) : (
                <>
                  <span className="text-muted-foreground">Total: <strong className="text-foreground">{formatCurrency(valorTotal)}</strong></span>
                  {valorPago > 0 && <span className="text-muted-foreground">Pago: <strong className="text-foreground">{formatCurrency(valorPago)}</strong></span>}
                  <span className="text-muted-foreground">Restante: <strong className="text-primary font-bold">{formatCurrency(saldoRestante)}</strong></span>
                </>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <Label>Valor (R$)</Label>
              <Input value={valor ? maskCurrency(String(Math.round(parseFloat(valor) * 100))) : ""} onChange={e => { setValor(unmaskCurrency(e.target.value)); setModoMenor(""); }} />
            </div>
            <div>
              <Label>Data do Pagamento</Label>
              <Input type="date" value={dataPagamento} onChange={e => setDataPagamento(e.target.value)} />
            </div>
            <div>
              <Label>Forma de Pagamento</Label>
              <Select value={formaPagamento} onValueChange={setFormaPagamento}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  {FORMA_PAGAMENTO_OPTIONS.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          {valorMenor && (
            <div className="rounded-md border border-warning/50 bg-warning/10 p-3 space-y-2">
              <p className="text-xs">
                Valor {formatCurrency(saldoRestante - Number(valor))} menor que o saldo de {formatCurrency(saldoRestante)}. É pagamento parcial ou o fornecedor deu desconto?
              </p>
              <div className="grid grid-cols-2 gap-2">
                <Button type="button" size="sm" variant={modoMenor === "parcial" ? "default" : "outline"} onClick={() => setModoMenor("parcial")}>Pagamento parcial</Button>
                <Button type="button" size="sm" variant={modoMenor === "desconto" ? "default" : "outline"} onClick={() => setModoMenor("desconto")}>Desconto (quitar)</Button>
              </div>
              {modoMenor === "parcial" && (
                <p className="text-xs font-semibold text-orange-600">Ficará em aberto: {formatCurrency(saldoRestante - Number(valor))}</p>
              )}
            </div>
          )}
          </div>

          {isCard && (
            <div className="rounded-md border border-primary/40 bg-primary/5 p-3 space-y-2">
              <Label className="text-xs">Fatura do cartão que receberá o lançamento</Label>
              <Select value={cardInvoiceId} onValueChange={setCardInvoiceId}>
                <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="Selecione a fatura" /></SelectTrigger>
                <SelectContent>
                  {cardInvoices.map(i => (
                    <SelectItem key={i.id} value={i.id} className="text-xs">
                      {i.card_name} — {i.reference_label || formatDateBR(i.due_date)} · venc. {formatDateBR(i.due_date)}
                      {i.status !== "aberta" ? ` (${i.status})` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-[11px] text-muted-foreground leading-tight">
                A conta será quitada sem saída de caixa e a obrigação passará para a fatura do cartão.
              </p>
            </div>
          )}

          <div>
            <Label>Observações</Label>
            <Input value={observacoes} onChange={e => setObservacoes(e.target.value)} placeholder="Opcional" />
          </div>

          {/* Interest indicator */}
          {Number(valor) > saldoRestante + 0.009 && (
            <div className="rounded-md border border-yellow-400 bg-yellow-50 dark:bg-yellow-950/30 p-3 space-y-1">
              <p className="text-sm font-medium text-yellow-700 dark:text-yellow-400">⚠️ Juros por atraso detectado</p>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Valor principal:</span>
                <span className="font-mono">{formatCurrency(saldoRestante)}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Juros:</span>
                <span className="font-mono text-yellow-700 dark:text-yellow-400 font-bold">
                  {formatCurrency(Math.round((Number(valor) - saldoRestante) * 100) / 100)}
                </span>
              </div>
            </div>
          )}

          <Button onClick={() => handleConfirm()} className="w-full" disabled={saving || (valorMenor && !modoMenor)}>
            {saving ? "Salvando..." : "Confirmar Pagamento"}
          </Button>

          {/* Payment history */}
          {history.length > 0 && (
            <div>
              <p className="text-sm font-medium mb-2">Histórico de Pagamentos</p>
              <div className="overflow-x-auto max-h-[200px] overflow-y-auto border rounded">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Data</TableHead>
                      <TableHead>Valor</TableHead>
                      <TableHead>Forma</TableHead>
                      <TableHead>Obs</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {history.map(p => (
                      <TableRow key={p.id}>
                        <TableCell className="text-xs">{formatDateBR(p.data_pagamento)}</TableCell>
                        <TableCell className="text-xs font-mono">{formatCurrency(Number(p.valor))}</TableCell>
                        <TableCell className="text-xs">{formaLabel(p.forma_pagamento)}</TableCell>
                        <TableCell className="text-xs max-w-[100px] truncate">{p.observacoes || "—"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
    </>
  );
}
