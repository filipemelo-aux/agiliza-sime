import { useEffect, useRef, useState } from "react";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { Download, FileSearch, ExternalLink, Paperclip } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ProcessingOverlay } from "@/components/ui/processing-overlay";
import { supabase } from "@/integrations/supabase/client";
import { formatCurrency, maskDocument } from "@/lib/masks";
import { toast } from "@/lib/notice";
import { crlvBlob, downloadCrlv } from "@/lib/fleet/crlvDownload";

const PORTALS: Record<string, string> = {
  MA: "https://portal.detrannet.detran.ma.gov.br/Veiculo/Veiculos.cshtml",
  TO: "https://www.to.gov.br/detran/veiculos",
  PA: "https://sistemas-renavam.detran.pa.gov.br/sistransito/detran-web/servicos/crlv/indexCRLVe.jsf",
};
const UFS = "AC AL AM AP BA CE DF ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO".split(" ");

export function CrlvDialog({ open, onOpenChange, vehicle }: {
  open: boolean; onOpenChange: (open: boolean) => void;
  vehicle: { id: string; plate: string; uf?: string | null } | null;
}) {
  const [uf, setUf] = useState("");
  const [info, setInfo] = useState<{ renavam: string; document: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [price, setPrice] = useState<number | null>(null);
  const [result, setResult] = useState<{ blob: Blob; filename: string; year: string | null } | null>(null);
  const [stored, setStored] = useState<{ storage_path: string; filename: string; ano_licenciamento: string | null; obtained_at: string } | null>(null);
  const [refetch, setRefetch] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setError(null); setResult(null); setPrice(null); setInfo(null); setStored(null); setRefetch(false); setUploading(false);
    setUf("");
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
          state = String(owner?.address_state ?? "").trim().toUpperCase();
        }
        const { data: saved } = await supabase.from("vehicle_crlv_files")
          .select("storage_path, filename, ano_licenciamento, obtained_at").eq("vehicle_id", vehicle.id).maybeSingle();
        if (!active) return;
        setStored(saved ?? null);
        setInfo({ renavam: String(data.renavam ?? ""), document });
        setUf(UFS.includes(state) ? state : "");
        if (![11, 14].includes(document.length)) setError("Confira o CPF/CNPJ no cadastro do proprietário do veículo.");
      } catch (e) { if (active) setError(e instanceof Error ? e.message : "Não foi possível ler o cadastro do veículo."); }
    })();
    return () => { active = false; };
  }, [open, vehicle?.id]);

  const requestCrlv = async () => {
    if (!vehicle || loading || !PORTALS[uf] || !info || paNeedsCnpj) return;
    setLoading(true); setError(null); setResult(null); setPrice(null);
    try {
      const { data, error: invokeError } = await supabase.functions.invoke("vehicle-crlv", {
        body: { vehicle_id: vehicle.id, uf },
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
    } finally { setLoading(false); }
  };

  const downloadStored = async () => {
    if (!stored) return;
    const { data, error: dlError } = await supabase.storage.from("vehicle-crlv").download(stored.storage_path);
    if (dlError || !data) { toast.error("Não foi possível baixar o CRLV salvo."); return; }
    await downloadCrlv(new Blob([data], { type: "application/pdf" }), stored.filename).catch(() => toast.error("Não foi possível baixar o CRLV."));
  };
  const attachCrlv = async (file: File | undefined) => {
    if (!vehicle || !file || uploading) return;
    const isPdfFile = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
    if (!isPdfFile) { toast.error("Selecione o CRLV em PDF."); return; }
    if (file.size > 10_000_000) { toast.error("O arquivo excede 10 MB."); return; }
    setUploading(true);
    try {
      const { data: tenantId, error: tenantError } = await supabase.rpc("current_tenant_id");
      if (tenantError || !tenantId) throw new Error("Não foi possível identificar a empresa.");
      const { data: auth } = await supabase.auth.getUser();
      const path = `${tenantId}/${vehicle.id}/crlv.pdf`;
      const up = await supabase.storage.from("vehicle-crlv").upload(path, file, { contentType: "application/pdf", upsert: true });
      if (up.error) throw up.error;
      const filename = `CRLV-${vehicle.plate.replace(/[^A-Za-z0-9]/g, "").toUpperCase()}.pdf`;
      const obtained_at = new Date().toISOString();
      const row = await supabase.from("vehicle_crlv_files").upsert({ vehicle_id: vehicle.id, storage_path: path, filename,
        ano_licenciamento: null, uf: uf || null, size_bytes: file.size, obtained_by: auth.user?.id ?? null, obtained_at } as never,
        { onConflict: "vehicle_id" });
      if (row.error) throw row.error;
      setStored({ storage_path: path, filename, ano_licenciamento: null, obtained_at });
      setResult(null); setRefetch(false); setError(null);
      toast.success("CRLV anexado à placa.");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível anexar o CRLV.");
    } finally { setUploading(false); if (fileRef.current) fileRef.current.value = ""; }
  };
  const paNeedsCnpj = uf === "PA" && (info?.document.length ?? 0) !== 14;
  const showStored = !!stored && !result && !refetch;

  return <Dialog open={open} onOpenChange={(next) => { if (!loading) onOpenChange(next); }}>
    <DialogContent className="max-w-lg">
      <DialogHeader><DialogTitle>CRLV — {vehicle?.plate}</DialogTitle></DialogHeader>
      <div className="grid grid-cols-2 gap-x-3 gap-y-3 text-xs sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.45fr)]">
        <div className="space-y-1"><Label htmlFor="crlv-uf" className="text-xs">UF do proprietário</Label>
          <Select value={uf} onValueChange={(value) => { setUf(value); setResult(null); }} disabled={loading || !!result}>
            <SelectTrigger id="crlv-uf" className="h-8 text-xs"><SelectValue placeholder="Selecionar" /></SelectTrigger>
            <SelectContent>{UFS.map((state) => <SelectItem key={state} value={state}>{state}</SelectItem>)}</SelectContent>
          </Select></div>
        <div className="space-y-1"><Label htmlFor="crlv-renavam" className="text-xs">RENAVAM</Label>
          <Input id="crlv-renavam" readOnly value={info?.renavam ?? ""} className="h-8 text-xs font-mono" /></div>
        <div className="col-span-2 space-y-1 sm:col-span-1"><Label htmlFor="crlv-owner" className="text-xs">CPF/CNPJ do proprietário</Label>
          <Input id="crlv-owner" readOnly value={maskDocument(info?.document ?? "")} className="h-8 text-xs" /></div>
      </div>
      {info && !uf && <p className="text-xs text-muted-foreground">Informe a UF no cadastro do proprietário ou selecione o estado para continuar.</p>}
      {uf && !PORTALS[uf] && <p role="status" className="text-xs text-muted-foreground">Estado identificado: {uf}. A obtenção automática do CRLV está disponível para MA, TO e PA. Use <strong>Anexar CRLV</strong> para guardar o PDF nesta placa.</p>}
      {paNeedsCnpj && info && <p role="status" className="text-xs text-muted-foreground">O Detran-PA só emite o CRLV pelo sistema para proprietário com CNPJ. Use <strong>Anexar CRLV</strong> para guardar o PDF nesta placa.</p>}
      {error && <p role="alert" className="text-xs text-destructive break-words">{error}</p>}
      {price !== null && <p className="text-xs text-muted-foreground">Custo da consulta: {formatCurrency(price)}</p>}
      {showStored && <div className="rounded-md border border-success/40 bg-success/10 p-3 leading-relaxed text-xs">
        Já existe um CRLV{stored!.ano_licenciamento ? ` ${stored!.ano_licenciamento}` : ""} salvo para esta placa, registrado em {new Date(stored!.obtained_at).toLocaleString("pt-BR")}.
        Use <strong>Obter novamente</strong> se precisar de um documento atualizado: será feita uma nova consulta, sujeita à disponibilidade dos sistemas.
      </div>}
      {!showStored && result && <p className="text-xs text-success">CRLV{result.year ? ` ${result.year}` : ""} disponível · {Math.ceil(result.blob.size / 1024)} KB</p>}
      <input ref={fileRef} type="file" accept="application/pdf,.pdf" className="hidden" aria-label="Arquivo do CRLV"
        onChange={(e) => { void attachCrlv(e.target.files?.[0]); }} />
      <DialogFooter className="flex-col gap-2 sm:flex-col">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" className="px-3" disabled={uploading || loading} onClick={() => fileRef.current?.click()}><Paperclip className="h-4 w-4" />Anexar CRLV</Button>
          {PORTALS[uf] && <Button asChild variant="outline" size="sm" className="px-3"><a href={PORTALS[uf]} target="_blank" rel="noopener noreferrer"><ExternalLink className="h-4 w-4" />Detran</a></Button>}
          {showStored && <Button variant="outline" size="sm" className="px-3" onClick={() => setRefetch(true)}><FileSearch className="h-4 w-4" />Obter novamente</Button>}
        </div>
        <div className="flex items-center justify-end gap-2">
          {showStored ? <Button className="w-full sm:w-auto" onClick={() => { void downloadStored(); }}><Download className="h-4 w-4" />Baixar CRLV</Button>
            : result ? <Button className="w-full sm:w-auto" onClick={() => { void downloadCrlv(result.blob, result.filename).catch(() => toast.error("Não foi possível baixar o CRLV.")); }}><Download className="h-4 w-4" />Baixar CRLV</Button>
              : <Button className="w-full sm:w-auto" onClick={requestCrlv} disabled={loading || !info?.renavam || ![11, 14].includes(info?.document.length ?? 0) || !PORTALS[uf] || paNeedsCnpj}><FileSearch className="h-4 w-4" />Obter CRLV</Button>}
        </div>
      </DialogFooter>
      <ProcessingOverlay open={loading || uploading} label={uploading ? "Anexando CRLV..." : `Obtendo CRLV no Detran-${uf}...`} />
    </DialogContent>
  </Dialog>;
}