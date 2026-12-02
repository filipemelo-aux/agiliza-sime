import { useEffect, useMemo, useState } from "react";
import { VehicleSelectGroups } from "@/components/fleet/VehicleSelectGroups";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/lib/notice";
import { getLocalDateISO } from "@/lib/date";
import { maskCurrency, unmaskCurrency, maskSentence } from "@/lib/masks";
import { getVehicleLatestKm, describeLatestKm, type LatestKm } from "@/lib/fleet/vehicleLatestKm";
import { matchCatalogItem, stockKey } from "@/lib/stock/catalogMatch";
import { validateStockExit } from "@/lib/stock/stockBalance";

export interface StockItemOption { id: string; descricao: string; codigo?: string | null; unidade: string; saldo: number; }
interface Vehicle { id: string; plate: string; brand: string | null; model: string | null; }

const MOTIVOS = [
  { value: "Saldo inicial", tipo: "entrada" },
  { value: "Ajuste de inventário (sobra)", tipo: "entrada" },
  { value: "Devolução de veículo", tipo: "entrada" },
  { value: "Ajuste de inventário (falta)", tipo: "ajuste" },
];

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  /** entrada = sem conta a pagar; saida = aplicação em veículo */
  mode: "entrada" | "saida";
  items: StockItemOption[];
  vehicles: Vehicle[];
  initialItemId?: string | null;
  onSaved: () => void;
}

export function StockMovementDialog({ open, onOpenChange, mode, items, vehicles, initialItemId, onSaved }: Props) {
  const { user } = useAuth();
  const [itemId, setItemId] = useState<string>("");
  const [novoItem, setNovoItem] = useState("");
  const [qtd, setQtd] = useState("1");
  const [valor, setValor] = useState("");
  const [motivo, setMotivo] = useState(MOTIVOS[0].value);
  const [veiculoId, setVeiculoId] = useState<string>("");
  const [km, setKm] = useState("");
  const [latest, setLatest] = useState<LatestKm | null>(null);
  const [data, setData] = useState(getLocalDateISO());
  const [obs, setObs] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setItemId(initialItemId || ""); setNovoItem(""); setQtd("1"); setValor(""); setMotivo(MOTIVOS[0].value);
    setVeiculoId(""); setKm(""); setLatest(null); setData(getLocalDateISO()); setObs("");
  }, [open, initialItemId]);

  useEffect(() => {
    if (!veiculoId) { setLatest(null); return; }
    let cancel = false;
    getVehicleLatestKm(veiculoId).then((k) => { if (cancel) return; setLatest(k); if (k) setKm(String(k.km)); });
    return () => { cancel = true; };
  }, [veiculoId]);

  const item = useMemo(() => items.find((i) => i.id === itemId) || null, [items, itemId]);
  const isFalta = mode === "entrada" && MOTIVOS.find((m) => m.value === motivo)?.tipo === "ajuste";

  const save = async () => {
    const q = Number(qtd.replace(",", "."));
    if (!(q > 0)) return void toast.error("Informe a quantidade");
    if (mode === "saida" || isFalta) {
      if (!item) return void toast.error("Selecione a peça");
      const err = validateStockExit(q, item.saldo);
      if (err) return void toast.error(err);
    }
    if (mode === "saida" && !veiculoId) return void toast.error("Selecione o veículo onde a peça foi aplicada");
    if (mode === "entrada" && !isFalta && !itemId && !novoItem.trim()) return void toast.error("Selecione a peça ou informe uma nova");
    setSaving(true);
    try {
      let sid = itemId;
      if (!sid) {
        const desc = novoItem.trim();
        const chave = stockKey(desc);
        const { data: cat } = await supabase.from("stock_items").select("id, descricao, codigo, apelidos");
        const ex = matchCatalogItem(desc, null, (cat as any) || []);
        if (ex) sid = ex.id;
        else {
          const { data: created, error } = await supabase.from("stock_items").insert({ descricao: desc, chave } as any).select("id").single();
          if (error) throw error;
          sid = created.id;
        }
      }
      const payload: any = {
        stock_item_id: sid,
        tipo: mode === "saida" ? "saida" : isFalta ? "ajuste" : "entrada",
        quantidade: isFalta ? -q : q,
        valor_unitario: mode === "entrada" && !isFalta ? Number(valor) || 0 : 0,
        data,
        veiculo_id: veiculoId || null,
        km: km ? Number(km) : null,
        observacoes: [mode === "entrada" ? motivo : "Aplicação em veículo", obs.trim()].filter(Boolean).join(" — "),
        created_by: user?.id,
      };
      const { error } = await supabase.from("stock_movements").insert(payload);
      if (error) throw error;
      toast.success(mode === "saida" ? "Saída registrada" : "Entrada registrada");
      onSaved(); onOpenChange(false);
    } catch (e: any) {
      toast.error(e?.message || "Não foi possível salvar");
    } finally { setSaving(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{mode === "saida" ? "Saída / aplicação em veículo" : "Entrada sem conta a pagar"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          {mode === "entrada" && (
            <div>
              <Label className="text-xs">Motivo</Label>
              <Select value={motivo} onValueChange={setMotivo}>
                <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                <SelectContent>{MOTIVOS.map((m) => <SelectItem key={m.value} value={m.value}>{m.value}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          )}
          <div>
            <Label className="text-xs">Peça</Label>
            <Select value={itemId || "__novo"} onValueChange={(v) => setItemId(v === "__novo" ? "" : v)}>
              <SelectTrigger className="h-9" aria-label="Peça"><SelectValue placeholder="Selecione a peça" /></SelectTrigger>
              <SelectContent>
                {mode === "entrada" && !isFalta && <SelectItem value="__novo">+ Nova peça</SelectItem>}
                {items.filter((i) => mode === "entrada" && !isFalta ? true : i.saldo > 0).map((i) => (
                  <SelectItem key={i.id} value={i.id}>{i.codigo ? `${i.codigo} — ` : ""}{i.descricao} — saldo {i.saldo.toLocaleString("pt-BR")} {i.unidade}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {mode === "entrada" && !isFalta && !itemId && (
              <Input className="h-9 mt-1.5" placeholder="Descrição da nova peça (se já existir no cadastro, usa a existente)" value={novoItem} onChange={(e) => setNovoItem(maskSentence(e.target.value))} />
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className="text-xs">Quantidade</Label>
              <Input className="h-9" type="number" min="0" step="any" value={qtd} onChange={(e) => setQtd(e.target.value)} />
            </div>
            {mode === "entrada" && !isFalta ? (
              <div>
                <Label className="text-xs">Custo unitário</Label>
                <Input className="h-9" value={valor ? maskCurrency(String(Math.round(parseFloat(valor) * 100))) : ""} onChange={(e) => setValor(unmaskCurrency(e.target.value))} placeholder="R$ 0,00" />
              </div>
            ) : (
              <div>
                <Label className="text-xs">Data</Label>
                <Input className="h-9" type="date" value={data} onChange={(e) => setData(e.target.value)} />
              </div>
            )}
          </div>
          {mode === "entrada" && !isFalta && (
            <div>
              <Label className="text-xs">Data</Label>
              <Input className="h-9" type="date" value={data} onChange={(e) => setData(e.target.value)} />
            </div>
          )}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className="text-xs">Veículo {mode === "saida" ? "*" : "(opcional)"}</Label>
              <Select value={veiculoId || "__none"} onValueChange={(v) => setVeiculoId(v === "__none" ? "" : v)}>
                <SelectTrigger className="h-9" aria-label="Veículo"><SelectValue placeholder="Placa" /></SelectTrigger>
                <SelectContent>
                  {mode !== "saida" && <SelectItem value="__none">Sem veículo</SelectItem>}
                  <VehicleSelectGroups vehicles={vehicles} render={(v) => <SelectItem key={v.id} value={v.id}>{v.plate}{v.model ? ` — ${v.model}` : ""}</SelectItem>} />
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">KM</Label>
              <Input className="h-9" type="number" value={km} onChange={(e) => setKm(e.target.value)} disabled={!veiculoId} />
            </div>
          </div>
          {latest && <p className="text-[10px] text-muted-foreground -mt-2">Sugerido: {describeLatestKm(latest)}</p>}
          <div>
            <Label className="text-xs">Observações</Label>
            <Textarea rows={2} value={obs} onChange={(e) => setObs(e.target.value)} />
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
