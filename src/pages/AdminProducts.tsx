import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Pencil, Search, Power } from "lucide-react";
import { AdminLayout } from "@/components/AdminLayout";
import { PageTitle } from "@/components/PageTitle";
import { GlobalToolbar } from "@/components/ui/global-toolbar";
import { DataGrid, DataGridColumn } from "@/components/ui/data-grid";
import { SearchFilterCard, FilterField } from "@/components/ui/search-filter-card";
import { rowToneClass, StatusLegend } from "@/components/ui/status-row";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/lib/notice";
import { stockKey } from "@/lib/stock/catalogMatch";
import { ProductFormDialog, type Product } from "@/components/stock/ProductFormDialog";

export default function AdminProducts() {
  const { user, loading: authLoading } = useAuth() as any;
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [editing, setEditing] = useState<Product | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const q = useQuery({
    queryKey: ["stock_items_catalog"], enabled: !!user && !authLoading,
    queryFn: async () => {
      const { data, error } = await supabase.from("stock_items").select("id, descricao, codigo, categoria, unidade, estoque_minimo, apelidos, ativo").order("descricao");
      if (error) throw error;
      return (data || []).map((d: any) => ({ ...d, estoque_minimo: Number(d.estoque_minimo) || 0, apelidos: d.apelidos || [] })) as Product[];
    },
  });
  const rows = q.data || [];
  const k = stockKey(search);
  const filtered = rows.filter((r) => !k || stockKey([r.descricao, r.codigo, ...r.apelidos].join(" ")).includes(k));
  const sel = selected.size === 1 ? rows.find((r) => r.id === [...selected][0]) || null : null;
  const refresh = () => { qc.invalidateQueries({ queryKey: ["stock_items_catalog"] }); qc.invalidateQueries({ queryKey: ["stock_items"] }); };

  const toggleActive = async () => {
    if (!sel) return;
    const { error } = await supabase.from("stock_items").update({ ativo: !sel.ativo } as any).eq("id", sel.id);
    if (error) return void toast.error(error.message);
    toast.success(sel.ativo ? "Cadastro inativado" : "Cadastro reativado"); refresh();
  };

  const cols: DataGridColumn<Product>[] = [
    { key: "codigo", header: "Código", cell: (r) => r.codigo || "—", sortValue: (r) => r.codigo || "", width: "120px" },
    { key: "descricao", header: "Descrição", cell: (r) => r.descricao, sortValue: (r) => r.descricao },
    { key: "categoria", header: "Categoria", cell: (r) => r.categoria, sortValue: (r) => r.categoria, width: "140px" },
    { key: "unidade", header: "Un.", cell: (r) => r.unidade, width: "60px" },
    { key: "minimo", header: "Mínimo", cell: (r) => (r.estoque_minimo ? r.estoque_minimo.toLocaleString("pt-BR") : "—"), align: "right", width: "90px" },
    { key: "apelidos", header: "Outros nomes", cell: (r) => <span className="truncate block" title={r.apelidos.join(", ")}>{r.apelidos.join(", ") || "—"}</span> },
  ];

  return (
    <AdminLayout>
      <div className="p-4 md:p-6 space-y-4">
        <PageTitle>Peças e Produtos</PageTitle>
        <SearchFilterCard>
          <FilterField label="Busca" className="min-w-[210px] flex-1">
            <div className="relative w-full">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input placeholder="Descrição, código ou outro nome" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-8 h-8 text-xs" />
            </div>
          </FilterField>
        </SearchFilterCard>
        <GlobalToolbar
          actions={[
            { key: "new", label: "Nova peça / produto", icon: Plus, mode: "always", onClick: () => { setEditing(null); setFormOpen(true); } },
            { key: "edit", label: "Editar", icon: Pencil, mode: "single", disabled: !sel, onClick: () => { setEditing(sel); setFormOpen(true); } },
            { key: "active", label: sel?.ativo === false ? "Reativar" : "Inativar", icon: Power, mode: "single", disabled: !sel, onClick: toggleActive },
          ]}
          selectedCount={selected.size}
        />
        <DataGrid rows={filtered} columns={cols} rowId={(r) => r.id} selected={selected} onSelectedChange={setSelected} singleSelection
          loading={q.isLoading} emptyMessage={q.error ? "Não foi possível carregar o cadastro" : "Nenhuma peça cadastrada"}
          rowClassName={(r) => rowToneClass(r.ativo ? "neutral" : "cancelled" as any)} />
        <StatusLegend className="px-1" items={[{ tone: "cancelled" as any, label: "Inativo" }]} />
      </div>
      <ProductFormDialog open={formOpen} onOpenChange={setFormOpen} product={editing} onSaved={refresh} />
    </AdminLayout>
  );
}
