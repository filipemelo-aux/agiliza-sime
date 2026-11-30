import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Trash2 } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/lib/notice";
import { maskSentence } from "@/lib/masks";
import { stockKey } from "@/lib/stock/catalogMatch";

export interface Product { id: string; descricao: string; codigo: string | null; categoria: string; unidade: string; estoque_minimo: number; apelidos: string[]; ativo: boolean; }
export const CATEGORIAS = ["Peça", "Produto", "Pneu", "Lubrificante", "Ferramenta", "Material de consumo"];

interface Props { open: boolean; onOpenChange: (o: boolean) => void; product: Product | null; onSaved: (id: string) => void; }

export function ProductFormDialog({ open, onOpenChange, product, onSaved }: Props) {
  const [descricao, setDescricao] = useState("");
  const [codigo, setCodigo] = useState("");
  const [categoria, setCategoria] = useState("");
  const [unidade, setUnidade] = useState("UN");
  const [minimo, setMinimo] = useState("");
  const [apelidos, setApelidos] = useState<string[]>([""]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setDescricao(product?.descricao || ""); setCodigo(product?.codigo || ""); setCategoria(product?.categoria || "");
    setUnidade(product?.unidade || "UN"); setMinimo(product?.estoque_minimo ? String(product.estoque_minimo) : "");
    setApelidos(product?.apelidos?.length ? [...product.apelidos] : [""]);
  }, [open, product]);

  const save = async () => {
    const desc = descricao.trim();
    if (!desc) return void toast.error("Informe a descrição");
    if (!categoria) return void toast.error("Selecione a categoria");
    setSaving(true);
    const payload: any = {
      descricao: desc, chave: stockKey(desc), categoria,
      unidade: unidade.trim().toUpperCase() || "UN", estoque_minimo: Number(minimo.replace(",", ".")) || 0,
      apelidos: [...new Set(apelidos.map((a) => a.trim()).filter(Boolean))],
    };
    const res = product
      ? await supabase.from("stock_items").update(payload).eq("id", product.id).select("id").single()
      : await supabase.from("stock_items").insert(payload).select("id").single();
    setSaving(false);
    if (res.error) {
      const dup = res.error.code === "23505";
      return void toast.error(dup ? (res.error.message.includes("codigo") ? "Já existe uma peça com este código" : "Já existe uma peça com esta descrição") : res.error.message);
    }
    toast.success(product ? "Cadastro atualizado" : "Peça cadastrada");
    onSaved(res.data.id); onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>{product ? "Editar peça / produto" : "Nova peça / produto"}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div>
            <Label className="text-xs">Descrição *</Label>
            <Input className="h-9" value={descricao} onChange={(e) => setDescricao(maskSentence(e.target.value))} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className="text-xs">Código de referência</Label>
              <Input className="h-9 bg-muted" readOnly value={codigo} placeholder="Gerado pela categoria ao salvar" aria-label="Código de referência" />
            </div>
            <div>
              <Label className="text-xs">Categoria *</Label>
              <Select value={categoria} onValueChange={setCategoria}>
                <SelectTrigger className="h-9" aria-label="Categoria"><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>{CATEGORIAS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className="text-xs">Unidade</Label>
              <Input className="h-9" value={unidade} onChange={(e) => setUnidade(e.target.value)} />
            </div>
            <div>
              <Label className="text-xs">Estoque mínimo</Label>
              <Input className="h-9" type="number" min="0" step="any" value={minimo} onChange={(e) => setMinimo(e.target.value)} />
            </div>
          </div>
          <div>
            <Label className="text-xs">Outros nomes</Label>
            <div className="space-y-1.5">
              {apelidos.map((a, i) => (
                <div key={i} className="flex gap-1.5">
                  <Input className="h-8 text-xs" value={a} aria-label={`Outro nome ${i + 1}`} placeholder="Como o fornecedor escreve esta peça na nota"
                    onChange={(e) => setApelidos((p) => p.map((x, j) => (j === i ? e.target.value : x)))} />
                  {i === apelidos.length - 1 ? (
                    <Button type="button" variant="outline" size="icon" className="h-8 w-8 shrink-0" aria-label="Adicionar outro nome" title="Adicionar outro nome"
                      onClick={() => setApelidos((p) => [...p, ""])}><Plus className="h-3.5 w-3.5" /></Button>
                  ) : (
                    <Button type="button" variant="ghost" size="icon" className="h-8 w-8 shrink-0" aria-label="Remover outro nome" title="Remover"
                      onClick={() => setApelidos((p) => p.filter((_, j) => j !== i))}><Trash2 className="h-3.5 w-3.5 text-destructive" /></Button>
                  )}
                </div>
              ))}
            </div>
            <p className="text-[10px] text-muted-foreground mt-1">Ao lançar uma conta a pagar, notas com qualquer um desses nomes entram nesta peça. Nomes novos vinculados nas contas são aprendidos aqui.</p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button onClick={save} disabled={saving}>{saving ? "Salvando..." : "Salvar"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
