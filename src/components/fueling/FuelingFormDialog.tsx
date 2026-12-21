import { useState, useEffect } from "react";
import { VehicleSelectGroups } from "@/components/fleet/VehicleSelectGroups";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/lib/notice";
import { maskCurrency, unmaskCurrency, maskSentence } from "@/lib/masks";
import { formatDateBR, getLocalDateISO } from "@/lib/date";
import { PersonSearchInput } from "@/components/freight/PersonSearchInput";
import { PersonCreateDialog } from "@/components/PersonEditDialog";
import { UserPlus } from "lucide-react";

const FUEL_TYPES = [
  { value: "diesel", label: "Diesel" },
  { value: "diesel_s10", label: "Diesel S10" },
  { value: "gasolina", label: "Gasolina" },
  { value: "etanol", label: "Etanol" },
];

const PAYMENT_MODES = [
  { value: "avista", label: "À Vista" },
  { value: "prazo", label: "A Prazo" },
];

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  empresaId: string;
  userId: string;
  fueling?: any | null;
  onSaved: () => void;
}

export function FuelingFormDialog({ open, onOpenChange, empresaId, userId, fueling, onSaved }: Props) {
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [drivers, setDrivers] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [showCreateFornecedor, setShowCreateFornecedor] = useState(false);

  const [veiculoId, setVeiculoId] = useState("");
  const [motoristaId, setMotoristaId] = useState("");
  const [dataAbastecimento, setDataAbastecimento] = useState(getLocalDateISO());
  const [tipoCombustivel, setTipoCombustivel] = useState("diesel");
  const [litros, setLitros] = useState("");
  const [valorLitro, setValorLitro] = useState("");
  const [valorTotal, setValorTotal] = useState("");
  const [kmAtual, setKmAtual] = useState("");
  const [fornecedorId, setFornecedorId] = useState<string | null>(null);
  const [fornecedorNome, setFornecedorNome] = useState("");
  const [formaPagamento, setFormaPagamento] = useState("prazo");
  const [obs, setObs] = useState("");

  // Arla fields
  const [temArla, setTemArla] = useState(false);
  const [arlaLitros, setArlaLitros] = useState("");
  const [arlaValorLitro, setArlaValorLitro] = useState("");
  const [arlaValorTotal, setArlaValorTotal] = useState("");

  // Óleo lubrificante fields
  const [temOleo, setTemOleo] = useState(false);
  const [oleoLitros, setOleoLitros] = useState("");
  const [oleoValorLitro, setOleoValorLitro] = useState("");
  const [oleoValorTotal, setOleoValorTotal] = useState("");

  useEffect(() => {
    if (!open) return;
    const loadData = async () => {
      const vRes = await supabase.from("vehicles").select("id, plate, brand, model, unit_category, vehicle_type").eq("is_active", true).eq("fleet_type", "propria").not("unit_category", "in", "(semirreboque,dolly,reboque)");
      const dRes = await supabase.from("profiles").select("id, full_name, role");
      setVehicles(vRes.data || []);
      setDrivers(dRes.data || []);
    };
    loadData();
  }, [open]);

  useEffect(() => {
    if (fueling) {
      setVeiculoId(fueling.veiculo_id || "");
      setMotoristaId(fueling.motorista_id || "");
      setDataAbastecimento(fueling.data_abastecimento || getLocalDateISO());
      setTipoCombustivel(fueling.tipo_combustivel || "diesel");
      setLitros(String(fueling.quantidade_litros || ""));
      setValorLitro(String(fueling.valor_por_litro || ""));
      setValorTotal(String(fueling.valor_total || ""));
      setKmAtual(String(fueling.km_atual || ""));
      setFornecedorId(fueling.fornecedor_id || null);
      setFornecedorNome(fueling.posto_combustivel || "");
      setFormaPagamento(fueling.forma_pagamento || "prazo");
      setObs(fueling.observacoes || "");

      const hasArla = (fueling.arla_litros && fueling.arla_litros > 0);
      setTemArla(!!hasArla);
      setArlaLitros(hasArla ? String(fueling.arla_litros) : "");
      setArlaValorLitro(hasArla ? String(fueling.arla_valor_litro || "") : "");
      setArlaValorTotal(hasArla ? String(fueling.arla_valor_total || "") : "");

      const hasOleo = (fueling.oleo_litros && fueling.oleo_litros > 0);
      setTemOleo(!!hasOleo);
      setOleoLitros(hasOleo ? String(fueling.oleo_litros) : "");
      setOleoValorLitro(hasOleo ? String(fueling.oleo_valor_litro || "") : "");
      setOleoValorTotal(hasOleo ? String(fueling.oleo_valor_total || "") : "");
    } else {
      setVeiculoId("");
      setMotoristaId("");
      setDataAbastecimento(getLocalDateISO());
      setTipoCombustivel("diesel");
      setLitros("");
      setValorLitro("");
      setValorTotal("");
      setKmAtual("");
      setFornecedorId(null);
      setFornecedorNome("");
      setFormaPagamento("prazo");
      setObs("");
      setTemArla(false);
      setArlaLitros("");
      setArlaValorLitro("");
      setArlaValorTotal("");
      setTemOleo(false);
      setOleoLitros("");
      setOleoValorLitro("");
      setOleoValorTotal("");
    }
  }, [fueling, open]);

  // Auto-calc valor_total combustível
  useEffect(() => {
    const l = parseFloat(litros);
    const v = parseFloat(valorLitro);
    if (!isNaN(l) && !isNaN(v)) {
      setValorTotal((l * v).toFixed(2));
    }
  }, [litros, valorLitro]);

  // Auto-calc arla valor_total
  useEffect(() => {
    const l = parseFloat(arlaLitros);
    const v = parseFloat(arlaValorLitro);
    if (!isNaN(l) && !isNaN(v)) {
      setArlaValorTotal((l * v).toFixed(2));
    }
  }, [arlaLitros, arlaValorLitro]);

  // Auto-calc óleo valor_total
  useEffect(() => {
    const l = parseFloat(oleoLitros);
    const v = parseFloat(oleoValorLitro);
    if (!isNaN(l) && !isNaN(v)) {
      setOleoValorTotal((l * v).toFixed(2));
    }
  }, [oleoLitros, oleoValorLitro]);

  const handleSave = async () => {
    if (saving) return;
    if (!veiculoId) return toast.error("Selecione um veículo");
    if (!litros || parseFloat(litros) <= 0) return toast.error("Informe a quantidade de litros");
    if (!kmAtual || parseFloat(kmAtual) <= 0) return toast.error("Informe o KM atual do odômetro");

    setSaving(true);
    try {
    const kmNum = parseFloat(kmAtual);

    // Load all fuelings for the vehicle to validate KM sequentially,
    // allowing retroactive entries as long as km fits between prev/next by date.
    const { data: allFuel } = await supabase
      .from("fuelings")
      .select("id, km_atual, data_abastecimento, created_at")
      .eq("veiculo_id", veiculoId)
      .not("km_atual", "is", null)
      .is("deleted_at", null)
      .order("data_abastecimento", { ascending: true })
      .order("created_at", { ascending: true });

    const others = (allFuel || []).filter((f: any) => f.id !== fueling?.id);
    const newDate = new Date(dataAbastecimento).getTime();

    // Previous entry: latest with date <= newDate
    const prevEntry = [...others]
      .filter((f: any) => new Date(f.data_abastecimento).getTime() <= newDate)
      .pop();
    // Next entry: earliest with date > newDate (or same date but inserted later logically)
    const nextEntry = others.find((f: any) => new Date(f.data_abastecimento).getTime() > newDate);

    if (prevEntry && prevEntry.km_atual != null) {
      const prevKm = Number(prevEntry.km_atual);
      if (kmNum < prevKm) {
        const prevDescription = prevEntry.data_abastecimento === dataAbastecimento
          ? `do outro abastecimento desta mesma data (${formatDateBR(prevEntry.data_abastecimento)})`
          : `do abastecimento anterior em ${formatDateBR(prevEntry.data_abastecimento)}`;
        return toast.error(
          `O KM (${kmNum.toLocaleString("pt-BR")}) não pode ser menor que o KM ${prevDescription} (${prevKm.toLocaleString("pt-BR")} km).`
        );
      }
    }

    if (nextEntry && nextEntry.km_atual != null) {
      const nextKm = Number(nextEntry.km_atual);
      if (kmNum > nextKm) {
        return toast.error(
          `O KM (${kmNum.toLocaleString("pt-BR")}) não pode ser maior que o KM do próximo abastecimento em ${formatDateBR(nextEntry.data_abastecimento)} (${nextKm.toLocaleString("pt-BR")} km).`
        );
      }
    }

    // Outlier alert vs previous
    if (prevEntry && prevEntry.km_atual != null) {
      const prevKm = Number(prevEntry.km_atual);
      const daysDiff = Math.abs(
        (newDate - new Date(prevEntry.data_abastecimento).getTime()) / 86400000
      );
      if (kmNum - prevKm > 5000 && daysDiff <= 7) {
        const ok = window.confirm(
          `Atenção: A diferença de KM está muito alta (${(kmNum - prevKm).toLocaleString("pt-BR")} km em ${Math.ceil(daysDiff)} dia(s)). Confirma que o KM é ${kmNum.toLocaleString("pt-BR")}?`
        );
        if (!ok) return;
      }
    }



    const payload: any = {
      empresa_id: empresaId,
      veiculo_id: veiculoId,
      motorista_id: motoristaId || null,
      data_abastecimento: dataAbastecimento,
      tipo_combustivel: tipoCombustivel,
      quantidade_litros: parseFloat(litros) || 0,
      valor_por_litro: parseFloat(valorLitro) || 0,
      valor_total: (parseFloat(valorTotal) || 0) + (temArla ? (parseFloat(arlaValorTotal) || 0) : 0) + (temOleo ? (parseFloat(oleoValorTotal) || 0) : 0),
      km_atual: kmNum,
      posto_combustivel: fornecedorNome || null,
      fornecedor_id: fornecedorId || null,
      forma_pagamento: formaPagamento,
      observacoes: obs || null,
      arla_litros: temArla ? (parseFloat(arlaLitros) || 0) : 0,
      arla_valor_litro: temArla ? (parseFloat(arlaValorLitro) || 0) : 0,
      arla_valor_total: temArla ? (parseFloat(arlaValorTotal) || 0) : 0,
      oleo_litros: temOleo ? (parseFloat(oleoLitros) || 0) : 0,
      oleo_valor_litro: temOleo ? (parseFloat(oleoValorLitro) || 0) : 0,
      oleo_valor_total: temOleo ? (parseFloat(oleoValorTotal) || 0) : 0,
    };

    let error;
    if (fueling?.id) {
      ({ error } = await supabase.from("fuelings").update(payload as any).eq("id", fueling.id));
    } else {
      payload.created_by = userId;
      ({ error } = await supabase.from("fuelings").insert(payload as any));
    }

    if (error) return toast.error(error.message);
    toast.success(fueling ? "Abastecimento atualizado" : "Abastecimento registrado");
    onSaved();
    onOpenChange(false);
    } finally {
      setSaving(false);
    }
  };


  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{fueling ? "Editar Abastecimento" : "Novo Abastecimento"}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Veículo *</Label>
                <Select value={veiculoId} onValueChange={setVeiculoId}>
                  <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                  <SelectContent>
                    <VehicleSelectGroups vehicles={vehicles} render={v => (
                      <SelectItem key={v.id} value={v.id}>{v.plate} - {v.brand} {v.model}</SelectItem>
                    )} />
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Motorista</Label>
                <Select value={motoristaId} onValueChange={setMotoristaId}>
                  <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Nenhum</SelectItem>
                    {drivers.map(d => (
                      <SelectItem key={d.id} value={d.id}>{d.full_name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Data *</Label>
                <Input type="date" value={dataAbastecimento} onChange={e => setDataAbastecimento(e.target.value)} />
              </div>
              <div>
                <Label>Combustível *</Label>
                <Select value={tipoCombustivel} onValueChange={setTipoCombustivel}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {FUEL_TYPES.map(f => <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label>Litros *</Label>
                <Input value={litros ? maskCurrency(String(Math.round(parseFloat(litros) * 100))) : ""} onChange={e => setLitros(unmaskCurrency(e.target.value))} />
              </div>
              <div>
                <Label>R$/Litro</Label>
                <Input value={valorLitro ? maskCurrency(String(Math.round(parseFloat(valorLitro) * 100))) : ""} onChange={e => setValorLitro(unmaskCurrency(e.target.value))} />
              </div>
              <div>
                <Label>Valor Total</Label>
                <Input value={valorTotal ? maskCurrency(String(Math.round(parseFloat(valorTotal) * 100))) : ""} onChange={e => setValorTotal(unmaskCurrency(e.target.value))} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>KM Atual *</Label>
                <Input type="number" value={kmAtual} onChange={e => setKmAtual(e.target.value)} placeholder="Odômetro" />
              </div>
              <div>
                <Label>Pagamento</Label>
                <Select value={formaPagamento} onValueChange={setFormaPagamento}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {PAYMENT_MODES.map(p => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label>Posto / Fornecedor</Label>
              <PersonSearchInput
                categories={["fornecedor"]}
                placeholder="Buscar fornecedor cadastrado..."
                selectedName={fornecedorNome || undefined}
                onSelect={(person) => {
                  setFornecedorId(person.id);
                  setFornecedorNome(person.full_name);
                }}
                onClear={() => {
                  setFornecedorId(null);
                  setFornecedorNome("");
                }}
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

            {/* Arla 32 toggle */}
            <div className="flex items-center gap-3 pt-1">
              <Switch checked={temArla} onCheckedChange={setTemArla} id="arla-switch" />
              <Label htmlFor="arla-switch" className="cursor-pointer">Houve abastecimento de Arla 32?</Label>
            </div>

            {temArla && (
              <div className="grid grid-cols-3 gap-4 p-3 border border-border rounded-md bg-muted/30">
                <div>
                  <Label>Litros Arla</Label>
                  <Input value={arlaLitros ? maskCurrency(String(Math.round(parseFloat(arlaLitros) * 100))) : ""} onChange={e => setArlaLitros(unmaskCurrency(e.target.value))} />
                </div>
                <div>
                  <Label>R$/Litro Arla</Label>
                  <Input value={arlaValorLitro ? maskCurrency(String(Math.round(parseFloat(arlaValorLitro) * 100))) : ""} onChange={e => setArlaValorLitro(unmaskCurrency(e.target.value))} />
                </div>
                <div>
                  <Label>Total Arla</Label>
                  <Input value={arlaValorTotal ? maskCurrency(String(Math.round(parseFloat(arlaValorTotal) * 100))) : ""} onChange={e => setArlaValorTotal(unmaskCurrency(e.target.value))} />
                </div>
              </div>
            )}

            {/* Óleo Lubrificante toggle */}
            <div className="flex items-center gap-3 pt-1">
              <Switch checked={temOleo} onCheckedChange={setTemOleo} id="oleo-switch" />
              <Label htmlFor="oleo-switch" className="cursor-pointer">Houve compra de Óleo Lubrificante?</Label>
            </div>

            {temOleo && (
              <div className="grid grid-cols-3 gap-4 p-3 border border-border rounded-md bg-muted/30">
                <div>
                  <Label>Litros Óleo</Label>
                  <Input value={oleoLitros ? maskCurrency(String(Math.round(parseFloat(oleoLitros) * 100))) : ""} onChange={e => setOleoLitros(unmaskCurrency(e.target.value))} />
                </div>
                <div>
                  <Label>R$/Litro Óleo</Label>
                  <Input value={oleoValorLitro ? maskCurrency(String(Math.round(parseFloat(oleoValorLitro) * 100))) : ""} onChange={e => setOleoValorLitro(unmaskCurrency(e.target.value))} />
                </div>
                <div>
                  <Label>Total Óleo</Label>
                  <Input value={oleoValorTotal ? maskCurrency(String(Math.round(parseFloat(oleoValorTotal) * 100))) : ""} onChange={e => setOleoValorTotal(unmaskCurrency(e.target.value))} />
                </div>
              </div>
            )}

            <div>
              <Label>Observações</Label>
              <Textarea value={obs} onChange={e => setObs(maskSentence(e.target.value))} rows={2} />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
              <Button onClick={handleSave} disabled={saving}>
                {saving ? "Salvando..." : "Salvar"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <PersonCreateDialog
        open={showCreateFornecedor}
        onOpenChange={setShowCreateFornecedor}
        onCreated={() => {}}
        defaultCategory="fornecedor"
      />
    </>
  );
}
