import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Package, PackagePlus, PackageMinus, Boxes, AlertTriangle, BadgeDollarSign, Search, Trash2, History, Printer } from "lucide-react";
import { AdminLayout } from "@/components/AdminLayout";
import { PageTitle } from "@/components/PageTitle";
import { SummaryCard } from "@/components/SummaryCard";
import { GlobalToolbar } from "@/components/ui/global-toolbar";
import { DataGrid, DataGridColumn } from "@/components/ui/data-grid";
import { SearchFilterCard, FilterField } from "@/components/ui/search-filter-card";
import { printStockReport } from "@/lib/stock/printStockReport";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { rowToneClass, StatusLegend } from "@/components/ui/status-row";
import { ExpenseFormDialog } from "@/components/financial/ExpenseFormDialog";
import { StockMovementDialog, type StockItemOption } from "@/components/stock/StockMovementDialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { fetchAllRows } from "@/lib/fetchAllRows";
import { computeStockBalances, signedQty } from "@/lib/stock/stockBalance";
import { movimentoOrigem } from "@/lib/stock/movOrigem";
import { formatCurrency } from "@/lib/masks";
import { formatDateBR } from "@/lib/date";
import { toast } from "@/lib/notice";
import { useConfirmDialog } from "@/hooks/useConfirmDialog";

interface ItemRow { id: string; descricao: string; codigo: string | null; unidade: string; estoque_minimo: number; saldo: number; custoMedio: number; valorEstoque: number; ultima: string | null; }
interface MovRow {
  id: string; stock_item_id: string; tipo: "entrada" | "saida" | "ajuste"; quantidade: number; valor_unitario: number; data: string; created_at: string;
  expense_id: string | null; veiculo_id: string | null; km: number | null; observacoes: string | null;
  vehicles?: { plate: string } | null; profiles?: { full_name: string | null } | null;
}

const TIPO_LABEL = { entrada: "Entrada", saida: "Saída", ajuste: "Ajuste" } as const;

export default function AdminStock() {
  const { user, loading: authLoading } = useAuth() as any;
  const qc = useQueryClient();
  const { confirm, ConfirmDialog } = useConfirmDialog();
  const [movOpen, setMovOpen] = useState(false);
  const [movSearch, setMovSearch] = useState("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [movSelected, setMovSelected] = useState<Set<string>>(new Set());
  const [askPayable, setAskPayable] = useState(false);
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [movMode, setMovMode] = useState<"entrada" | "saida" | null>(null);

  const enabled = !!user && !authLoading;
  const itemsQ = useQuery({
    queryKey: ["stock_items"], enabled,
    queryFn: async () => {
      const { data, error } = await supabase.from("stock_items").select("id, descricao, codigo, unidade, estoque_minimo").eq("ativo", true).order("descricao");
      if (error) throw error; return data || [];
    },
  });
  const movsQ = useQuery({
    queryKey: ["stock_movements"], enabled,
    queryFn: async () => {
      const { data } = await fetchAllRows<MovRow>((from, to) => supabase.from("stock_movements")
        .select("id, stock_item_id, tipo, quantidade, valor_unitario, data, created_at, expense_id, veiculo_id, km, observacoes, vehicles(plate), profiles:fornecedor_id(full_name)")
        .order("data", { ascending: false }).order("created_at", { ascending: false }).range(from, to) as any);
      return data || [];
    },
  });
  const vehiclesQ = useQuery({
    queryKey: ["stock_vehicles"], enabled,
    queryFn: async () => {
      const { data, error } = await supabase.from("vehicles").select("id, plate, brand, model, unit_category, vehicle_type").eq("is_active", true).eq("fleet_type", "propria").order("plate");
      if (error) throw error; return data || [];
    },
  });

  const movs = movsQ.data || [];
  const rows: ItemRow[] = useMemo(() => {
    const bal = computeStockBalances(movs as any);
    const last = new Map<string, string>();
    for (const m of movs) if (!last.has(m.stock_item_id)) last.set(m.stock_item_id, m.data);
    return (itemsQ.data || []).map((i: any) => ({
      ...i, estoque_minimo: Number(i.estoque_minimo) || 0,
      ...(bal.get(i.id) || { saldo: 0, custoMedio: 0, valorEstoque: 0 }),
      ultima: last.get(i.id) || null,
    }));
  }, [itemsQ.data, movs]);

  const term = search.trim().toLowerCase();
  const itemName = useMemo(() => new Map(rows.map((r) => [r.id, r.descricao])), [rows]);
  const filteredRows = rows.filter((r) => !term || r.descricao.toLowerCase().includes(term) || (r.codigo || "").toLowerCase().includes(term));
  const mterm = movSearch.trim().toLowerCase();
  const filteredMovs = movs.filter((m) => !mterm || (itemName.get(m.stock_item_id) || "").toLowerCase().includes(mterm) || (m.vehicles?.plate || "").toLowerCase().includes(term));

  const totais = useMemo(() => ({
    itens: rows.filter((r) => r.saldo > 0).length,
    valor: rows.reduce((s, r) => s + r.valorEstoque, 0),
    baixo: rows.filter((r) => r.estoque_minimo > 0 && r.saldo < r.estoque_minimo).length,
  }), [rows]);

  const options: StockItemOption[] = rows.map((r) => ({ id: r.id, descricao: r.descricao, codigo: r.codigo, unidade: r.unidade, saldo: r.saldo }));
  const refresh = () => { qc.invalidateQueries({ queryKey: ["stock_items"] }); qc.invalidateQueries({ queryKey: ["stock_movements"] }); };
  const singleItem = selected.size === 1 ? [...selected][0] : null;
  const selMov = movSelected.size === 1 ? movs.find((m) => m.id === [...movSelected][0]) : null;

  const deleteMov = async () => {
    if (!selMov) return;
    if (selMov.expense_id) return void toast.error("Esta entrada veio de uma conta a pagar. Edite ou exclua a conta para alterá-la.");
    if (!(await confirm({ title: "Excluir movimentação", description: "A movimentação será removida e o saldo recalculado.", confirmLabel: "Excluir", variant: "destructive" }))) return;
    const { error } = await supabase.from("stock_movements").delete().eq("id", selMov.id);
    if (error) return void toast.error(error.message);
    toast.success("Movimentação excluída"); setMovSelected(new Set()); refresh();
  };

  const num = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 3 });
  const itemCols: DataGridColumn<ItemRow>[] = [
    { key: "codigo", header: "Código", cell: (r) => r.codigo || "—", sortValue: (r) => r.codigo || "", width: "110px" },
    { key: "descricao", header: "Peça", cell: (r) => r.descricao, sortValue: (r) => r.descricao },
    { key: "unidade", header: "Un.", cell: (r) => r.unidade, width: "60px" },
    { key: "saldo", header: "Saldo", cell: (r) => num(r.saldo), sortValue: (r) => r.saldo, align: "right", width: "90px" },
    { key: "minimo", header: "Mínimo", cell: (r) => (r.estoque_minimo ? num(r.estoque_minimo) : "—"), align: "right", width: "90px" },
    { key: "custo", header: "Custo médio", cell: (r) => formatCurrency(r.custoMedio), sortValue: (r) => r.custoMedio, align: "right", width: "120px" },
    { key: "valor", header: "Valor em estoque", cell: (r) => formatCurrency(r.valorEstoque), sortValue: (r) => r.valorEstoque, align: "right", width: "140px" },
    { key: "ultima", header: "Última mov.", cell: (r) => (r.ultima ? formatDateBR(r.ultima) : "—"), sortValue: (r) => r.ultima, width: "110px" },
  ];
  // Cada coluna na largura do próprio texto: nenhuma linha quebra.
  const NOWRAP = "whitespace-nowrap";
  const movCols: DataGridColumn<MovRow>[] = [
    { key: "data", header: "Data", cell: (m) => formatDateBR(m.data), sortValue: (m) => m.data + m.created_at, width: "100px", className: NOWRAP },
    { key: "tipo", header: "Tipo", cell: (m) => TIPO_LABEL[m.tipo], sortValue: (m) => m.tipo, width: "76px", className: NOWRAP },
    { key: "item", header: "Peça", cell: (m) => itemName.get(m.stock_item_id) || "—", sortValue: (m) => itemName.get(m.stock_item_id) || "", width: "420px", className: NOWRAP },
    { key: "qtd", header: "Qtd", cell: (m) => num(signedQty(m)), align: "right", width: "64px", className: NOWRAP },
    { key: "vu", header: "Custo unit.", cell: (m) => (m.valor_unitario ? formatCurrency(m.valor_unitario) : "—"), align: "right", width: "134px", className: NOWRAP },
    { key: "placa", header: "Placa", cell: (m) => m.vehicles?.plate || "—", sortValue: (m) => m.vehicles?.plate || "", width: "84px", className: NOWRAP },
    { key: "km", header: "KM", cell: (m) => (m.km ? num(Number(m.km)) : "—"), align: "right", width: "60px", className: NOWRAP },
    { key: "origem", header: "Origem / observação", cell: (m) => movimentoOrigem({ expense_id: m.expense_id, fornecedor: m.profiles?.full_name, observacoes: m.observacoes }), width: "500px", className: NOWRAP },
  ];
  const MOV_MIN_WIDTH = 32 + 100 + 76 + 420 + 64 + 134 + 84 + 60 + 500;

  return (
    <AdminLayout>
      <div className="p-4 md:p-6 space-y-4">
        <PageTitle>Estoque</PageTitle>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <SummaryCard icon={Boxes} label="Peças com saldo" value={totais.itens} />
          <SummaryCard icon={BadgeDollarSign} label="Valor em estoque" value={formatCurrency(totais.valor)} valueColor="primary" />
          <SummaryCard icon={AlertTriangle} label="Abaixo do mínimo" value={totais.baixo} />
        </div>

        <SearchFilterCard>
          <FilterField label="Busca" className="min-w-[210px] flex-1">
            <div className="relative w-full">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input placeholder="Peça ou código" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-8 h-8 text-xs" />
            </div>
          </FilterField>
        </SearchFilterCard>

        <GlobalToolbar
          actions={[
            { key: "new", label: "Nova entrada no estoque", icon: PackagePlus, mode: "always", disabled: selected.size > 0, onClick: () => setAskPayable(true) },
            { key: "out", label: "Saída / aplicação em veículo", icon: PackageMinus, mode: "always", onClick: () => setMovMode("saida") },
            { key: "movs", label: "Movimentações", icon: History, mode: "always", disabled: selected.size > 0, onClick: () => { setMovSelected(new Set()); setMovOpen(true); } },
            { key: "print", label: "Imprimir relatório do estoque", icon: Printer, mode: "always", disabled: selected.size > 0 || filteredRows.length === 0, onClick: () => printStockReport(filteredRows, search.trim() || undefined) },
          ]}
          selectedCount={selected.size}
        />

        <DataGrid rows={filteredRows} columns={itemCols} rowId={(r) => r.id} selected={selected} onSelectedChange={setSelected} singleSelection
          loading={itemsQ.isLoading || movsQ.isLoading} emptyMessage={itemsQ.error ? "Não foi possível carregar o estoque" : "Nenhuma peça no estoque"}
          rowClassName={(r) => rowToneClass(r.estoque_minimo > 0 && r.saldo < r.estoque_minimo ? "pending" : r.saldo < 0 ? "overdue" : "neutral")} />
        <StatusLegend className="px-1 mt-2" items={[{ tone: "pending", label: "Abaixo do mínimo" }, { tone: "overdue", label: "Saldo negativo" }]} />
      </div>

      <Dialog open={askPayable} onOpenChange={setAskPayable}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Nova entrada no estoque</DialogTitle>
            <DialogDescription>Esta entrada deve gerar uma conta a pagar?</DialogDescription>
          </DialogHeader>
          <p className="text-xs text-muted-foreground">
            Compras de fornecedor (NF-e, recibo, notinha) geram conta a pagar e as peças entram marcadas para o estoque.
            Saldo inicial, ajuste de inventário ou devolução entram só no estoque, sem dívida no financeiro.
          </p>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => { setAskPayable(false); setMovMode("entrada"); }}>Não, só estoque</Button>
            <Button onClick={() => { setAskPayable(false); setExpenseOpen(true); }}>Sim, gerar conta a pagar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={movOpen} onOpenChange={setMovOpen}>
        <DialogContent className="max-w-[min(1500px,96vw)]">
          <DialogHeader>
            <DialogTitle>Movimentações do estoque</DialogTitle>
            <DialogDescription>Entradas, saídas e ajustes de todas as peças.</DialogDescription>
          </DialogHeader>
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input placeholder="Buscar por peça ou placa" value={movSearch} onChange={(e) => setMovSearch(e.target.value)} className="pl-8 h-8 text-xs" />
            </div>
            <Button variant="outline" disabled={!selMov} onClick={deleteMov} className="text-destructive"><Trash2 className="h-4 w-4 mr-1" />Excluir</Button>
          </div>
          <DataGrid rows={filteredMovs} columns={movCols} rowId={(m) => m.id} selected={movSelected} onSelectedChange={setMovSelected} singleSelection
            loading={movsQ.isLoading} emptyMessage={movsQ.error ? "Não foi possível carregar as movimentações" : "Nenhuma movimentação"}
            minWidth={MOV_MIN_WIDTH} tableClassName="data-grid-table--exact" tableLayout="fixed" maxHeight="62vh" />
        </DialogContent>
      </Dialog>

      {expenseOpen && (
        <ExpenseFormDialog open={expenseOpen} onOpenChange={setExpenseOpen} empresaId="" chartAccounts={[]} stockEntry
          initialValues={{ planoContasCodigo: "2.1.1.03.01" }} onSaved={() => refresh()} />
      )}

      <StockMovementDialog open={!!movMode} onOpenChange={(o) => !o && setMovMode(null)} mode={movMode || "entrada"}
        items={options} vehicles={(vehiclesQ.data as any) || []} initialItemId={movMode === "saida" ? singleItem : null} onSaved={refresh} />
      {ConfirmDialog}
    </AdminLayout>
  );
}
