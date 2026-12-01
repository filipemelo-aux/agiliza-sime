import { useEffect, useState } from "react";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { Download, FileSearch, ExternalLink } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ProcessingOverlay } from "@/components/ui/processing-overlay";
import { supabase } from "@/integrations/supabase/client";
import { formatCurrency, maskDocument } from "@/lib/masks";
import { toast } from "@/lib/notice";
import { crlvBlob, downloadCrlv } from "@/lib/fleet/crlvDownload";

const PORTALS: Record<string, string> = {
  MA: "https://portal.detrannet.detran.ma.gov.br/Veiculo/Veiculos.cshtml",
  TO: "https://www.to.gov.br/detran/veiculos",
};

export function CrlvDialog({ open, onOpenChange, vehicle }: {
  open: boolean; onOpenChange: (open: boolean) => void;
  vehicle: { id: string; plate: string; uf?: string | null } | null;
}) {
  const [uf, setUf] = useState("");
  const [info, setInfo] = useState<{ renavam: string; document: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [price, setPrice] = useState<number | null>(null);
  const [result, setResult] = useState<{ blob: Blob; filename: string; year: string | null } | null>(null);
  const [stored, setStored] = useState<{ storage_path: string; filename: string; ano_licenciamento: string | null; obtained_at: string } | null>(null);
  const [refetch, setRefetch] = useState(false);

  useEffect(() => {
    setConsent(false); setError(null); setResult(null); setPrice(null); setInfo(null); setStored(null); setRefetch(false);
    setUf(vehicle?.uf && PORTALS[vehicle.uf] ? vehicle.uf : "");
    if (!open || !vehicle) return;
    let active = true;
    void (async () => {
      try {
        const { data, error: readError } = await supabase.from("vehicles")
          .select("renavam, owner_id").eq("id", vehicle.id).maybeSingle();
        if (readError) throw readError;
        if (!data) throw new Error("Veículo não encontrado.");
        let document = "", state = "";
        if (data.owner_id) {
          const { data: owners, error: ownerError } = await supabase.from("profiles")
            .select("id, user_id, cnpj, address_state").or(`id.eq.${data.owner_id},user_id.eq.${data.owner_id}`);
          if (ownerError) throw ownerError;
          const canonical = owners?.find((p) => p.id === data.owner_id);
          const legacy = owners?.filter((p) => p.user_id === data.owner_id) ?? [];
          const owner = canonical ?? (legacy.length === 1 ? legacy[0] : undefined);
          document = String(owner?.cnpj ?? "").replace(/\D/g, "");
          state = String(owner?.address_state ?? "").toUpperCase();
        }
        const { data: saved } = await supabase.from("vehicle_crlv_files")
          .select("storage_path, filename, ano_licenciamento, obtained_at").eq("vehicle_id", vehicle.id).maybeSingle();
        if (!active) return;
        setStored(saved ?? null);
        setInfo({ renavam: String(data.renavam ?? ""), document });
        if (!vehicle.uf && PORTALS[state]) setUf(state);
        if (![11, 14].includes(document.length)) setError("Confira o CPF/CNPJ no cadastro do proprietário do veículo.");
      } catch (e) { if (active) setError(e instanceof Error ? e.message : "Não foi possível ler o cadastro do veículo."); }
    })();
    return () => { active = false; };
  }, [open, vehicle?.id, vehicle?.uf]);

  const requestCrlv = async () => {
    if (!vehicle || loading || !consent || !PORTALS[uf] || !info) return;
    setLoading(true); setError(null); setResult(null); setPrice(null);
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("vehicle-crlv", {
        body: { vehicle_id: vehicle.id, uf, consent: true },
      });
      if (invokeError) {
        let message = invokeError.message;
        if (invokeError instanceof FunctionsHttpError) {
          try { const body = await invokeError.context.json(); message = [body.error, body.details].filter((s) => typeof s === "string").join(" ") || message; }
          catch { /* Keep the original network error. */ }
        }
        throw new Error(message);
      }
      if (data?.price !== null && data?.price !== undefined && Number.isFinite(Number(data.price))) setPrice(Number(data.price));
      if (!data?.ok || typeof data.pdf_base64 !== "string") throw new Error(data?.error || "O CRLV não foi disponibilizado.");
      setResult({ blob: crlvBlob(data.pdf_base64), filename: data.filename, year: data.year });
      setRefetch(false);
      if (data.saved) setStored({ storage_path: stored?.storage_path ?? "", filename: data.filename, ano_licenciamento: data.year, obtained_at: new Date().toISOString() });
    } catch (e) {
      const message = e instanceof Error ? e.message : "Não foi possível obter o CRLV.";
      setError(message); toast.error(message);
    } finally { setLoading(false); setConsent(false); }
  };

  const downloadStored = async () => {
    if (!stored) return;
    const { data, error: dlError } = await supabase.storage.from("vehicle-crlv").download(stored.storage_path);
    if (dlError || !data) { toast.error("Não foi possível baixar o CRLV salvo."); return; }
    await downloadCrlv(new Blob([data], { type: "application/pdf" }), stored.filename).catch(() => toast.error("Não foi possível baixar o CRLV."));
  };
  const showStored = !!stored && !result && !refetch;

  return <Dialog open={open} onOpenChange={(next) => { if (!loading) onOpenChange(next); }}>
    <DialogContent className="max-w-lg">
      <DialogHeader><DialogTitle>CRLV — {vehicle?.plate}</DialogTitle></DialogHeader>
      <div className="grid grid-cols-2 gap-x-3 gap-y-3 text-xs sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.45fr)]">
        <div className="space-y-1"><Label htmlFor="crlv-uf" className="text-xs">UF do veículo</Label>
          <Select value={uf} onValueChange={(value) => { setUf(value); setResult(null); setConsent(false); }} disabled={loading || !!result}>
            <SelectTrigger id="crlv-uf" className="h-8 text-xs"><SelectValue placeholder="Selecionar" /></SelectTrigger>
            <SelectContent><SelectItem value="MA">Maranhão</SelectItem><SelectItem value="TO">Tocantins</SelectItem></SelectContent>
          </Select></div>
        <div className="space-y-1"><Label htmlFor="crlv-renavam" className="text-xs">RENAVAM</Label>
          <Input id="crlv-renavam" readOnly value={info?.renavam ?? ""} className="h-8 text-xs font-mono" /></div>
        <div className="col-span-2 space-y-1 sm:col-span-1"><Label htmlFor="crlv-owner" className="text-xs">CPF/CNPJ do proprietário</Label>
          <Input id="crlv-owner" readOnly value={maskDocument(info?.document ?? "")} className="h-8 text-xs" /></div>
      </div>
      {error && <p role="alert" className="text-xs text-destructive break-words">{error}</p>}
      {price !== null && <p className="text-xs text-muted-foreground">Custo da consulta: {formatCurrency(price)}</p>}
      {showStored && <div className="rounded-md border border-success/40 bg-success/10 p-3 leading-relaxed text-xs">
        Já existe um CRLV{stored!.ano_licenciamento ? ` ${stored!.ano_licenciamento}` : ""} salvo para esta placa, obtido em {new Date(stored!.obtained_at).toLocaleString("pt-BR")}.
        Use <strong>Obter novamente</strong> se precisar de um documento atualizado: será feita uma nova consulta, sujeita à disponibilidade dos sistemas.
      </div>}
      {showStored ? null : result ? <p className="text-xs text-success">CRLV{result.year ? ` ${result.year}` : ""} disponível · {Math.ceil(result.blob.size / 1024)} KB</p>
        : <label className="flex items-start gap-2 text-xs cursor-pointer">
          <Checkbox checked={consent} onCheckedChange={(value) => setConsent(value === true)} disabled={loading} className="mt-0.5" />
          <span>Autorizo obter o CRLV pela InfoSimples, com cobrança conforme meu plano.</span>
        </label>}
      <DialogFooter className="gap-2 sm:justify-between">
        {PORTALS[uf] && <Button asChild variant="outline" className="px-3"><a href={PORTALS[uf]} target="_blank" rel="noopener noreferrer"><ExternalLink className="h-4 w-4" />Detran</a></Button>}
        {showStored ? <div className="flex flex-1 gap-2">
          <Button variant="outline" className="flex-1" onClick={() => setRefetch(true)}><FileSearch className="h-4 w-4" />Obter novamente</Button>
          <Button className="flex-1" onClick={() => { void downloadStored(); }}><Download className="h-4 w-4" />Baixar CRLV</Button>
        </div> : result ? <Button className="flex-1 sm:flex-none" onClick={() => { void downloadCrlv(result.blob, result.filename).catch(() => toast.error("Não foi possível baixar o CRLV.")); }}><Download className="h-4 w-4" />Baixar CRLV</Button>
          : <Button className="flex-1" onClick={requestCrlv} disabled={loading || !consent || !info?.renavam || ![11, 14].includes(info?.document.length ?? 0) || !PORTALS[uf]}><FileSearch className="h-4 w-4" />Obter CRLV</Button>}
      </DialogFooter>
      <ProcessingOverlay open={loading} label={`Obtendo CRLV no Detran-${uf}...`} />
    </DialogContent>
  </Dialog>;
}