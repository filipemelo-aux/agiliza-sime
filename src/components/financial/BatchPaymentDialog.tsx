import { supplierKey } from "@/lib/supplierKey";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/lib/notice";

import { formatCurrency, maskCurrency, unmaskCurrency } from "@/lib/masks";
import { getLocalDateISO, formatDateBR } from "@/lib/date";

const FORMA_PAGAMENTO_OPTIONS = [
  { value: "pix", label: "PIX" },
  { value: "ted", label: "TED" },
  { value: "boleto", label: "Boleto" },
  { value: "transferencia", label: "Transferência" },
  { value: "dinheiro", label: "Dinheiro" },
  { value: "cheque", label: "Cheque" },
];

interface BatchItem {
  id: string;
  descricao: string;
  valor: number;
  tipo: "expense" | "installment";
  expenseId: string;
  installmentId?: string;
  numeroParcela?: number;
  totalParcelas?: number;
  dataVencimento?: string | null;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: BatchItem[];
  onSaved: () => void;
  /** When true, all payments are consolidated into a single cash flow movement (one bank entry). */
  consolidated?: boolean;
}

export function BatchPaymentDialog({ open, onOpenChange, items, onSaved, consolidated = false }: Props) {
  const { user } = useAuth();
  const [formaPagamento, setFormaPagamento] = useState("pix");
  const [observacoes, setObservacoes] = useState("");
  const [dataPagamento, setDataPagamento] = useState<string>(getLocalDateISO());
  const [saving, setSaving] = useState(false);
  const [creating, setCreating] = useState(false);
  // Per-item amount edits, keyed by item.id (string of cents)
  const [valores, setValores] = useState<Record<string, string>>({});
  const [modos, setModos] = useState<Record<string, "parcial" | "desconto">>({});
  const [totalAgrupado, setTotalAgrupado] = useState<string>("");
  // Metadata of source expenses (for "Criar Conta a Pagar" flow)
  const [expensesMeta, setExpensesMeta] = useState<Record<string, any>>({});
  const [novoFavorecidoId, setNovoFavorecidoId] = useState<string>("");
  const [novaDataVencimento, setNovaDataVencimento] = useState<string>(getLocalDateISO());

  useEffect(() => {
    if (open) {
      const init: Record<string, string> = {};
      items.forEach(it => { init[it.id] = String(it.valor); });
      setValores(init);
      setTotalAgrupado(String(Math.round(items.reduce((s, i) => s + i.valor, 0) * 100) / 100));
      setObservacoes("");
      setFormaPagamento("pix");
      setDataPagamento(getLocalDateISO());
      setNovaDataVencimento(getLocalDateISO());
      setNovoFavorecidoId("");
      setExpensesMeta({});

      // Load expense metadata for consolidated/create flow
      if (consolidated && items.length > 0) {
        const expenseIds = Array.from(new Set(items.map(i => i.expenseId)));
        supabase
          .from("expenses")
          .select("id, favorecido_id, favorecido_nome, empresa_id, plano_contas_id, centro_custo, tipo_despesa")
          .in("id", expenseIds)
          .then(({ data }) => {
            const map: Record<string, any> = {};
            ((data as any[]) || []).forEach(e => { map[e.id] = e; });
            setExpensesMeta(map);
            // Auto-pick favorecido if all the same
            const favs = Array.from(new Set(((data as any[]) || []).map(e => e.favorecido_id).filter(Boolean)));
            if (favs.length === 1) setNovoFavorecidoId(favs[0] as string);
          });
      }
    }
  }, [open, items, consolidated]);

  // Distinct favorecidos derived from loaded metadata
  const favorecidosDistintos = (() => {
    const seen = new Map<string, string>();
    Object.values(expensesMeta).forEach((e: any) => {
      if (e?.favorecido_id) seen.set(e.favorecido_id, e.favorecido_nome || "—");
    });
    return Array.from(seen.entries()).map(([id, nome]) => ({ id, nome }));
  })();
  const hasInstallments = items.some(i => i.tipo === "installment");
  // Agrupado: somente contas do mesmo fornecedor (por cadastro ou, sem cadastro, pelo nome)
  const mixedSuppliers = consolidated && (() => {
    const keys = new Set(Object.values(expensesMeta).map((e: any) => supplierKey(e)));
    return keys.size > 1;
  })();

  const somaOriginal = items.reduce((s, i) => s + i.valor, 0);
  const totalAgrupadoNum = (() => { const n = Number(totalAgrupado); return isNaN(n) ? 0 : n; })();
  // Agrupado com parcelas: distribui o total informado da mais antiga para a mais nova
  const distribuido: Record<string, number> = (() => {
    const out: Record<string, number> = {};
    let rest = Math.round(totalAgrupadoNum * 100) / 100;
    const sorted = [...items].sort((a, b) => (a.dataVencimento || "").localeCompare(b.dataVencimento || ""));
    sorted.forEach((it, idx) => {
      const isLast = idx === sorted.length - 1;
      const v = isLast ? rest : Math.min(rest, it.valor);
      out[it.id] = Math.max(0, Math.round(v * 100) / 100);
      rest = Math.round((rest - out[it.id]) * 100) / 100;
    });
    return out;
  })();

  const getValor = (id: string, fallback: number) => {
    if (consolidated) return distribuido[id] ?? 0;
    const v = valores[id];
    const n = v !== undefined ? Number(v) : fallback;
    return isNaN(n) ? 0 : n;
  };

  const totalGeral = items.reduce((s, i) => s + getValor(i.id, i.valor), 0);

  const handleConfirm = async () => {
    if (items.length === 0) return;
    if (!formaPagamento) return toast.error("Selecione a forma de pagamento");
    if (!dataPagamento) return toast.error("Informe a data do pagamento");
    if (mixedSuppliers) return toast.error("Pagamento agrupado só é permitido para contas do mesmo fornecedor.");

    // Validate all values
    if (consolidated) {
      if (!(totalAgrupadoNum > 0)) return toast.error("Informe o valor total a pagar");
    } else {
      for (const it of items) {
        const v = getValor(it.id, it.valor);
        if (v === 0 || isNaN(v)) return toast.error(`Valor inválido para: ${it.descricao}`);
      }
    }

    const pendenteEscolha = !consolidated && items.some(it => { const v = getValor(it.id, it.valor); return v > 0 && v + 0.005 < it.valor && !modos[it.id]; });
    if (pendenteEscolha) return toast.warning("Informe, nas contas com valor menor, se é pagamento parcial ou desconto do fornecedor");
    setSaving(true);
    const todayISO = dataPagamento;
    const insertedIds: string[] = [];

    try {
      // Group items by expenseId to recalc once per expense
      const touchedExpenses = new Set<string>();
      // Shared lote_id so individual payments + consolidated movement are linked
      const loteId = consolidated ? (crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`) : null;
      let totalConsolidado = 0;

      for (const item of items) {
        const valorPago = getValor(item.id, item.valor);
        if (consolidated && valorPago <= 0.004) continue;
        const saldoItem = item.valor; // valor original do item (parcela ou saldo da despesa)
        const juros = Math.max(0, Math.round((valorPago - saldoItem) * 100) / 100);
        const desconto = !consolidated && modos[item.id] === "desconto" && valorPago + 0.005 < saldoItem
          ? Math.round((saldoItem - valorPago) * 100) / 100 : 0;
        const obsBase = observacoes.trim();
        const obsFinal = juros > 0
          ? `${obsBase ? obsBase + ' | ' : ''}Juros por atraso: R$ ${juros.toFixed(2).replace('.', ',')}`
          : desconto > 0
            ? `${obsBase ? obsBase + ' | ' : ''}Desconto do fornecedor: R$ ${desconto.toFixed(2).replace('.', ',')}`
            : (obsBase || null);

        // Insert payment record
        const { data: payRow, error: payErr } = await supabase.from("expense_payments" as any).insert({
          expense_id: item.expenseId,
          valor: valorPago,
          forma_pagamento: formaPagamento,
          data_pagamento: todayISO,
          observacoes: obsFinal,
          created_by: user?.id,
          juros,
          desconto,
          lote_id: loteId,
          skip_cashflow: consolidated,
          installment_id: item.tipo === "installment" ? (item.installmentId ?? null) : null,
        } as any).select("id").single();
        if (payErr) throw payErr;
        if (!(payRow as any)?.id) throw new Error(`O pagamento de ${item.descricao} não foi gravado.`);
        insertedIds.push((payRow as any).id);

        totalConsolidado += valorPago;

        if (item.tipo === "installment" && item.installmentId) {
          // Marca parcela como paga somente se cobriu o valor da parcela (com tolerância)
          if (valorPago + desconto + 0.005 >= saldoItem) {
            const { data: upd, error: e } = await supabase
              .from("expense_installments")
              .update({ status: "pago" } as any)
              .eq("id", item.installmentId)
              .select("id");
            if (e) throw e;
            if (!upd?.length) throw new Error(`A parcela de ${item.descricao} não foi atualizada.`);
          }
        }

        touchedExpenses.add(item.expenseId);
      }

      // Create consolidated bank movement (single entry for the whole batch)
      if (consolidated && loteId && Math.abs(totalConsolidado) > 0.005) {
        const tipo = totalConsolidado < 0 ? "entrada" : "saida";
        // Fetch favorecidos to enrich description
        const expenseIds = Array.from(touchedExpenses);
        const { data: expRows } = await supabase
          .from("expenses")
          .select("favorecido_nome")
          .in("id", expenseIds);
        const favorecidos = Array.from(new Set(((expRows as any[]) || []).map(e => e.favorecido_nome).filter(Boolean))) as string[];
        const favorecidosTxt = favorecidos.length === 0
          ? ""
          : favorecidos.length === 1
            ? ` — ${favorecidos[0]}`
            : ` — ${favorecidos.length} favorecidos: ${favorecidos.join(", ")}`;
        const descricao = `Pagamento agrupado de ${items.length} conta(s)${favorecidosTxt} — ${formatCurrency(Math.abs(totalConsolidado))}`;
        const { error: movErr } = await supabase.from("movimentacoes_bancarias").insert({
          tipo,
          origem: "pagamento_agrupado",
          origem_id: loteId,
          valor: Math.abs(totalConsolidado),
          data_movimentacao: todayISO,
          descricao,
          lote_id: loteId,
        } as any);
        if (movErr) throw movErr;
      }

      // Valor pago e status são recalculados pelos gatilhos do banco a partir dos pagamentos.
      // Aqui só registramos forma/data e conferimos que o banco realmente gravou.
      for (const expenseId of touchedExpenses) {
        await supabase.from("expenses").update({
          forma_pagamento: formaPagamento,
          data_pagamento: todayISO,
        } as any).eq("id", expenseId);
      }
      const { data: check, error: checkErr } = await supabase
        .from("expense_payments" as any)
        .select("id")
        .in("id", insertedIds);
      if (checkErr) throw checkErr;
      if (((check as any[]) || []).length !== insertedIds.length) {
        throw new Error("O banco não confirmou todos os pagamentos. Atualize a tela e confira antes de repetir.");
      }

      toast.success(items.length === 1 ? "Pagamento registrado" : `${items.length} pagamento(s) processado(s)`);
      setSaving(false);
      onOpenChange(false);
      onSaved();
    } catch (err: any) {
      toast.error(err.message || "Erro ao processar pagamentos");
      setSaving(false);
    }
  };

  const handleCreatePayable = async () => {
    if (items.length === 0) return;
    if (mixedSuppliers) return toast.error("Pagamento agrupado só é permitido para contas do mesmo fornecedor.");
    if (!formaPagamento) return toast.error("Selecione a forma de pagamento");
    if (!dataPagamento) return toast.error("Informe a data do pagamento");
    if (favorecidosDistintos.length === 0) return toast.error("Carregando dados do fornecedor, aguarde...");
    const favId = novoFavorecidoId || favorecidosDistintos[0]?.id;
    if (!(totalAgrupadoNum > 0)) return toast.error("Informe o valor total a pagar");

    setCreating(true);
    try {
      const { data: reimbursementCheck, error: reimbursementError } = await supabase.from("expenses").select("is_reembolso,reembolso_folha_item_id").in("id", items.map(i => i.expenseId));
      if (reimbursementError) throw reimbursementError;
      if (reimbursementCheck?.some(e => e.is_reembolso)) throw new Error("Pague os reembolsos separadamente para preservar as despesas originais.");
      const total = Math.round(somaOriginal * 100) / 100;
      const template = expensesMeta[items[0].expenseId];
      if (!template) throw new Error("Metadados da conta original não carregados");

      const favorecidoNome = favorecidosDistintos.find(f => f.id === favId)?.nome || null;
      const expenseIds = Array.from(new Set(items.map(i => i.expenseId)));

      const descricaoBase = `Pagamento agrupado de ${items.length} conta(s)`;
      const obsLista = items.map((it, i) => `${i + 1}. ${it.descricao} — ${formatCurrency(it.valor)}`).join("\n");
      const obsFinal = [observacoes.trim(), `Contas agrupadas:\n${obsLista}`].filter(Boolean).join("\n\n");

      const { data: novaExpense, error: insErr } = await supabase.from("expenses").insert({
        empresa_id: template.empresa_id,
        descricao: descricaoBase + (favorecidoNome ? ` - ${favorecidoNome}` : ""),
        plano_contas_id: template.plano_contas_id,
        centro_custo: template.centro_custo,
        tipo_despesa: template.tipo_despesa,
        valor_total: total,
        data_emissao: dataPagamento,
        data_vencimento: dataPagamento,
        data_competencia: dataPagamento,
        status: "pendente",
        favorecido_id: favId,
        favorecido_nome: favorecidoNome,
        observacoes: obsFinal,
        created_by: user?.id,
        origem: "manual",
      } as any).select("id").single();
      if (insErr) throw insErr;

      const grupoId = (novaExpense as any).id as string;
      const groupRows = items.map(it => ({
        grupo_expense_id: grupoId,
        original_expense_id: it.expenseId,
        valor: it.valor,
      }));
      const { error: grpErr } = await supabase.from("expense_group_items" as any).insert(groupRows);
      if (grpErr) throw grpErr;

      const { error: delErr } = await supabase
        .from("expenses")
        .update({ deleted_at: new Date().toISOString() } as any)
        .in("id", expenseIds);
      if (delErr) throw delErr;

      // Pagamento do valor definido pelo usuário na nova conta agrupada
      const valorPago = Math.round(totalAgrupadoNum * 100) / 100;
      const juros = Math.max(0, Math.round((valorPago - total) * 100) / 100);
      const { data: payRow, error: payErr } = await supabase.from("expense_payments" as any).insert({
        expense_id: grupoId,
        valor: valorPago,
        forma_pagamento: formaPagamento,
        data_pagamento: dataPagamento,
        observacoes: observacoes.trim() || null,
        created_by: user?.id,
        juros,
      } as any).select("id").single();
      if (payErr) throw new Error(`Conta agrupada criada, mas o pagamento falhou: ${payErr.message}`);
      if (!(payRow as any)?.id) throw new Error("Conta agrupada criada, mas o pagamento não foi gravado.");
      await supabase.from("expenses").update({ forma_pagamento: formaPagamento, data_pagamento: dataPagamento } as any).eq("id", grupoId);

      toast.success(valorPago + 0.005 < total
        ? `Conta agrupada criada e paga parcialmente (saldo ${formatCurrency(total - valorPago)})`
        : `Conta agrupada criada e paga (${items.length} contas)`);
      setCreating(false);
      onOpenChange(false);
      onSaved();
    } catch (err: any) {
      toast.error(err.message || "Erro ao criar pagamento agrupado");
      setCreating(false);
      onSaved();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {consolidated ? `Pagamento Agrupado — ${items.length} conta(s)` : items.length === 1 ? "Pagar conta" : `Pagamento em Lote — ${items.length} conta(s)`}
          </DialogTitle>
          {consolidated && (
            <p className="text-xs text-muted-foreground mt-1">
              {hasInstallments
                ? "Pagamento agrupado: o valor informado é distribuído entre as parcelas, da mais antiga para a mais nova, com uma única saída no caixa."
                : "Pagamento agrupado: as contas abaixo viram uma única conta a pagar do fornecedor, e o valor informado é pago nela."}
            </p>
          )}
          {mixedSuppliers && (
            <p className="text-xs font-medium text-destructive mt-1">
              As contas selecionadas são de fornecedores diferentes. O pagamento agrupado só é permitido para o mesmo fornecedor — use "Pagar separadamente".
            </p>
          )}
        </DialogHeader>
        <div className="space-y-4">
          {/* Editable items list */}
          <div className="rounded-md border border-border bg-muted/30 p-3 space-y-2 max-h-[280px] overflow-y-auto">
            {items.map((item, idx) => {
              const valorPago = getValor(item.id, item.valor);
              const diff = Math.round((valorPago - item.valor) * 100) / 100;
              return (
                <div key={item.id} className="flex items-center gap-2 text-xs">
                  <span className="text-muted-foreground truncate flex-1 min-w-0">
                    {idx + 1}.
                    {item.dataVencimento ? <span className="ml-1 font-mono text-foreground">{formatDateBR(item.dataVencimento)}</span> : null}
                    <span className="ml-1">— {item.descricao}</span>
                    {item.numeroParcela ? ` (P${item.numeroParcela}/${item.totalParcelas})` : ""}
                  </span>
                  <span className="text-muted-foreground font-mono whitespace-nowrap">
                    {formatCurrency(item.valor)}
                  </span>
                  {!consolidated && <Input
                    className="h-7 w-32 text-xs font-mono"
                    value={(() => {
                      const raw = valores[item.id];
                      if (raw === undefined || raw === "") return "";
                      const num = parseFloat(raw);
                      if (isNaN(num)) return "";
                      const isNeg = num < 0;
                      const masked = maskCurrency(String(Math.round(Math.abs(num) * 100)));
                      return isNeg ? `-${masked}` : masked;
                    })()}
                    onChange={e => {
                      const txt = e.target.value;
                      const isNeg = txt.trim().startsWith("-");
                      const unmasked = unmaskCurrency(txt);
                      const next = unmasked === "" ? "" : (isNeg ? `-${unmasked}` : unmasked);
                      setValores(v => ({ ...v, [item.id]: next }));
                      setModos(m => { const n = { ...m }; delete n[item.id]; return n; });
                    }}
                  />}
                  {!consolidated && diff < -0.005 && valorPago > 0 && (
                    <div className="flex gap-1">
                      <Button type="button" size="sm" className="h-7 px-2 text-[10px]" variant={modos[item.id] === "parcial" ? "default" : "outline"} onClick={() => setModos(m => ({ ...m, [item.id]: "parcial" }))}>Parcial</Button>
                      <Button type="button" size="sm" className="h-7 px-2 text-[10px]" variant={modos[item.id] === "desconto" ? "default" : "outline"} onClick={() => setModos(m => ({ ...m, [item.id]: "desconto" }))}>Desconto</Button>
                    </div>
                  )}
                  {!consolidated && diff < -0.005 && modos[item.id] === "parcial" && (
                    <span className="text-[10px] font-bold whitespace-nowrap text-orange-600">{formatCurrency(-diff)} em aberto</span>
                  )}
                  {!consolidated && diff > 0.005 && (
                    <span className={`text-[10px] font-bold whitespace-nowrap ${diff > 0 ? "text-yellow-600" : "text-orange-600"}`}>
                      {`+${formatCurrency(diff)} juros`}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {consolidated ? (
            <div className="rounded-md bg-primary/5 p-3 space-y-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Soma das contas</span>
                <span className="font-mono">{formatCurrency(somaOriginal)}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <Label className="text-sm font-medium">Valor total a pagar agora</Label>
                <Input
                  className="h-9 w-40 text-right font-mono font-bold"
                  value={totalAgrupado === "" ? "" : maskCurrency(String(Math.round(Number(totalAgrupado) * 100)))}
                  onChange={e => setTotalAgrupado(unmaskCurrency(e.target.value))}
                />
              </div>
              {totalAgrupadoNum + 0.005 < somaOriginal && totalAgrupadoNum > 0 && (
                <p className="text-[11px] text-orange-600">
                  Pagamento parcial — ficará um saldo de {formatCurrency(somaOriginal - totalAgrupadoNum)} na conta agrupada.
                </p>
              )}
            </div>
          ) : (
            <div className="flex items-center justify-between rounded-md bg-primary/5 p-3">
              <span className="text-sm font-medium text-muted-foreground">Total a pagar</span>
              <span className="text-lg font-bold text-primary">{formatCurrency(totalGeral)}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>Data do Pagamento</Label>
              <Input type="date" value={dataPagamento} onChange={e => setDataPagamento(e.target.value)} />
            </div>
            <div>
              <Label>Forma de Pagamento</Label>
              <Select value={formaPagamento} onValueChange={setFormaPagamento}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {FORMA_PAGAMENTO_OPTIONS.map(o => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <Label>Observações</Label>
            <Input value={observacoes} onChange={e => setObservacoes(e.target.value)} placeholder="Opcional" />
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            {consolidated ? (
              <Button
                onClick={hasInstallments ? handleConfirm : handleCreatePayable}
                className="sm:flex-1"
                disabled={creating || saving || mixedSuppliers}
              >
                {creating || saving
                  ? "Processando..."
                  : hasInstallments ? "Confirmar pagamento agrupado" : "Criar conta agrupada e pagar"}
              </Button>
            ) : (
              <Button onClick={handleConfirm} className="sm:flex-1" disabled={saving || creating || mixedSuppliers}>
                {saving ? "Processando..." : "Confirmar Pagamento"}
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export type { BatchItem };
