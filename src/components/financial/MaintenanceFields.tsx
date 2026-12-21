import { useState, useEffect, useRef } from "react";
import { VehicleSelectGroups } from "@/components/fleet/VehicleSelectGroups";
import { getVehicleLatestKm, getVehicleKmAtDate, getVehicleKmFloorAtDate, describeLatestKm, kmFloorMessage, type LatestKm } from "@/lib/fleet/vehicleLatestKm";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Trash2, FileText } from "lucide-react";
import { toast } from "@/lib/notice";
import { maskName, maskSentence, maskCurrency, unmaskCurrency, formatCurrency } from "@/lib/masks";

export interface MaintenanceItem {
  descricao: string;
  quantidade: number;
  valor_unitario: number;
  valor_total: number;
}

interface Vehicle {
  id: string;
  plate: string;
  brand: string;
  model: string;
}

interface Props {
  veiculoId: string | null;
  onVeiculoIdChange: (id: string | null) => void;
  kmAtual: string;
  onKmAtualChange: (v: string) => void;
  tipoManutencao: string;
  onTipoManutencaoChange: (v: string) => void;
  descricaoServico: string;
  onDescricaoServicoChange: (v: string) => void;
  tipoServico: string;
  onTipoServicoChange: (v: string) => void;
  tempoParado: string;
  onTempoParadoChange: (v: string) => void;
  proximaManutencaoKm: string;
  onProximaManutencaoKmChange: (v: string) => void;
  dataProximaManutencao: string;
  onDataProximaManutencaoChange: (v: string) => void;
  itensManutencao: MaintenanceItem[];
  onItensManutencaoChange: (items: MaintenanceItem[]) => void;
  onTotalChange: (total: number) => void;
  hasNfse?: boolean;
  onHasNfseChange?: (v: boolean) => void;
  hideItems?: boolean;
  serviceItems?: boolean;
  expenseId?: string | null;
  /** Data de referência (emissão da despesa) para sugerir o KM do mesmo período. */
  referenceDate?: string | null;
}

export function MaintenanceFields({
  veiculoId, onVeiculoIdChange,
  kmAtual, onKmAtualChange,
  tipoManutencao, onTipoManutencaoChange,
  descricaoServico, onDescricaoServicoChange,
  tipoServico, onTipoServicoChange,
  tempoParado, onTempoParadoChange,
  proximaManutencaoKm, onProximaManutencaoKmChange,
  dataProximaManutencao, onDataProximaManutencaoChange,
  itensManutencao, onItensManutencaoChange,
  onTotalChange,
  hasNfse = false,
  onHasNfseChange,
  hideItems = false,
  serviceItems = false,
  expenseId,
  referenceDate,
}: Props) {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [lastKm, setLastKm] = useState<LatestKm | null>(null);
  const [kmError, setKmError] = useState("");
  const [latestKm, setLatestKm] = useState<LatestKm | null>(null);
  const kmAtualRef = useRef(kmAtual);
  kmAtualRef.current = kmAtual;

  // New item form
  const [newDesc, setNewDesc] = useState("");
  const [newQtd, setNewQtd] = useState("1");
  const [newValor, setNewValor] = useState("");

  useEffect(() => {
    supabase.from("vehicles").select("id, plate, brand, model, unit_category, vehicle_type").eq("is_active", true).eq("fleet_type", "propria").then(({ data }) => {
      if (data) setVehicles(data);
    });
  }, []);

  const suggestedRef = useRef<string | null>(null);
  useEffect(() => {
    setLastKm(null); setLatestKm(null);
    if (!veiculoId) { suggestedRef.current = null; return; }
    let cancel = false;
    Promise.all([
      referenceDate ? Promise.resolve(null) : getVehicleLatestKm(veiculoId, expenseId),
      referenceDate ? getVehicleKmAtDate(veiculoId, referenceDate, expenseId) : Promise.resolve(null),
      getVehicleKmFloorAtDate(veiculoId, referenceDate, expenseId),
    ]).then(([latest, atDate, floor]) => {
      if (cancel) return;
      const k = referenceDate ? atDate : latest;
      setLatestKm(k);
      setLastKm(floor);
      // Atualiza apenas sugestões automáticas, preservando o KM digitado ou já salvo.
      const cur = kmAtualRef.current;
      if (k && (!cur || cur === suggestedRef.current)) {
        suggestedRef.current = String(k.km);
        onKmAtualChange(String(k.km));
      }
    }).catch(() => {
      if (!cancel) toast.error("Não foi possível buscar o KM sugerido pelos abastecimentos. Confira as leituras antes de informar o KM.");
    });
    return () => { cancel = true; };
  }, [veiculoId, expenseId, referenceDate]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!kmAtual || lastKm === null) { setKmError(""); return; }
    if (Number(kmAtual) > 0 && Number(kmAtual) < lastKm.km) {
      setKmError(kmFloorMessage(lastKm));
    } else {
      setKmError("");
    }
  }, [kmAtual, lastKm]);

  useEffect(() => {
    const total = itensManutencao.reduce((s, i) => s + i.valor_total, 0);
    onTotalChange(total);
  }, [itensManutencao]);

  const addItem = () => {
    if (!newDesc.trim()) return toast.error("Informe a descrição do item");
    if (!newValor || Number(newValor) <= 0) return toast.error("Informe o valor unitário");
    const qtd = Number(newQtd) || 1;
    const vu = Number(newValor);
    const item: MaintenanceItem = {
      descricao: newDesc.trim(),
      quantidade: qtd,
      valor_unitario: vu,
      valor_total: qtd * vu,
    };
    onItensManutencaoChange([...itensManutencao, item]);
    setNewDesc("");
    setNewQtd("1");
    setNewValor("");
  };

  const removeItem = (idx: number) => {
    onItensManutencaoChange(itensManutencao.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-4">
      {/* Vehicle + Type */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label className="text-xs">Veículo *</Label>
          <Select value={veiculoId || ""} onValueChange={(v) => onVeiculoIdChange(v || null)}>
            <SelectTrigger className="h-9"><SelectValue placeholder="Selecione..." /></SelectTrigger>
            <SelectContent>
              <VehicleSelectGroups vehicles={vehicles} render={v => (
                <SelectItem key={v.id} value={v.id}>
                  {v.plate} - {v.brand} {v.model}
                </SelectItem>
              )} />
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label className="text-xs">Tipo Manutenção *</Label>
          <Select value={tipoManutencao} onValueChange={onTipoManutencaoChange}>
            <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="preventiva">Preventiva</SelectItem>
              <SelectItem value="corretiva">Corretiva</SelectItem>
              <SelectItem value="revisao">Revisão</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* KM + Fornecedor */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="maintenance-km" className="text-xs">KM Atual (Odômetro)</Label>
          <Input
            id="maintenance-km"
            type="number"
            value={kmAtual}
            onChange={e => onKmAtualChange(e.target.value)}
            placeholder="0"
            className="h-9"
          />
          {kmError && <p className="text-[10px] text-destructive mt-0.5">{kmError}</p>}
          {latestKm && (
            <p className="text-[10px] text-muted-foreground mt-0.5">Sugerido: {describeLatestKm(latestKm)}</p>
          )}
        </div>
        <div>
          <Label className="text-xs">Tipo do Serviço *</Label>
          <Select value={tipoServico} onValueChange={(v) => {
            onTipoServicoChange(v);
            if (v === "terceiro" && onHasNfseChange) {
              onHasNfseChange(true);
            }
          }}>
            <SelectTrigger className="h-9"><SelectValue placeholder="Selecione..." /></SelectTrigger>
            <SelectContent>
              <SelectItem value="interno">Serviço Interno</SelectItem>
              <SelectItem value="terceiro">Serviço Terceiro</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>


      {/* Descrição do serviço - shown only when NFSe is NOT active */}
      {!hasNfse && (
        <div>
          <Label className="text-xs">Descrição do Serviço *</Label>
          <Textarea
            value={descricaoServico}
            onChange={e => onDescricaoServicoChange(maskSentence(e.target.value))}
            placeholder="Descreva o serviço realizado..."
            rows={2}
            className="text-sm"
          />
        </div>
      )}

      {/* Tempo parado + Próxima manutenção */}
      <div className="grid grid-cols-3 gap-4">
        <div>
          <Label className="text-xs">Tempo Parado</Label>
          <Input value={tempoParado} onChange={e => onTempoParadoChange(e.target.value)} placeholder="Ex: 2 dias" className="h-9" />
        </div>
        <div>
          <Label className="text-xs">Próx. Manut. (KM)</Label>
          <Input type="number" value={proximaManutencaoKm} onChange={e => onProximaManutencaoKmChange(e.target.value)} placeholder="0" className="h-9" />
        </div>
        <div>
          <Label className="text-xs">Próx. Manut. (Data)</Label>
          <Input type="date" value={dataProximaManutencao} onChange={e => onDataProximaManutencaoChange(e.target.value)} className="h-9" />
        </div>
      </div>

      {/* Items */}
      {!hideItems && <div>
        <Label className="text-xs mb-1 block">{serviceItems ? "Serviços executados" : "Itens da Manutenção"} ({itensManutencao.length})</Label>
        
        {/* Add item row */}
        <div className="flex gap-1.5 mb-2">
          <Input className="flex-1 h-9" value={newDesc} onChange={e => setNewDesc(maskSentence(e.target.value))} placeholder={serviceItems ? "Descrição do serviço executado" : "Descrição do item"} />
          <Input className="w-[60px] h-9" type="number" value={newQtd} onChange={e => setNewQtd(e.target.value)} placeholder="Qtd" />
          <Input className="w-[90px] h-9" value={newValor ? maskCurrency(String(Math.round(parseFloat(newValor) * 100))) : ""} onChange={e => setNewValor(unmaskCurrency(e.target.value))} placeholder="Valor" />
          <Button type="button" variant="outline" size="icon" className="h-9 w-9 shrink-0" onClick={addItem} aria-label={serviceItems ? "Adicionar serviço" : "Adicionar item"}><Plus className="h-4 w-4" /></Button>
        </div>

        {itensManutencao.length > 0 && (
          <div className="border rounded-md overflow-x-auto max-h-[200px] overflow-y-auto">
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
                {itensManutencao.map((item, idx) => (
                  <TableRow key={idx}>
                    <TableCell className="text-[11px] max-w-[200px] truncate">{item.descricao}</TableCell>
                    <TableCell className="text-[11px] text-right">{item.quantidade}</TableCell>
                    <TableCell className="text-[11px] text-right font-mono">
                      {formatCurrency(item.valor_unitario)}
                    </TableCell>
                    <TableCell className="text-[11px] text-right font-mono">
                      {formatCurrency(item.valor_total)}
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
        )}

        {itensManutencao.length > 0 && (
          <div className="text-right mt-1">
            <span className="text-xs font-semibold text-foreground">
              Total: {formatCurrency(itensManutencao.reduce((s, i) => s + i.valor_total, 0))}
            </span>
          </div>
        )}
      </div>}
    </div>
  );
}
