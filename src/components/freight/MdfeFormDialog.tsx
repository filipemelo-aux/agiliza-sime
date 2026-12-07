import { useTenant } from "@/hooks/useTenant";
import { accentLike } from "@/lib/search";
import { ProcessingOverlay } from "@/components/ui/processing-overlay";
import { useEffect, useMemo, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Banknote, Building2, ChevronDown, FileText, Loader2, MapPin, Package, Plus, Search, ShieldCheck, Trash2, Truck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { PersonSearchInput } from "./PersonSearchInput";
import { maskPlate, maskPlateInput, maskCEP, maskDocument, maskCurrency, unmaskCurrency } from "@/lib/masks";
import { formatCurrency } from "@/lib/masks";
import { driverCpf, resolveMdfeDrivers } from "./mdfeDrivers";
import { OPERADORAS_VP, novoValePedagio, validarValesPedagio, type ValePedagio, type OrigemVP } from "@/lib/fiscal/valePedagio";

const UFS = ["AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG","PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO"];
const TIPOS_CARGA = [
  ["01", "Granel sólido"], ["02", "Granel líquido"], ["03", "Frigorificada"], ["04", "Conteinerizada"],
  ["05", "Carga geral"], ["06", "Neogranel"], ["07", "Perigosa (granel sólido)"], ["08", "Perigosa (granel líquido)"],
  ["09", "Perigosa (frigorificada)"], ["10", "Perigosa (conteinerizada)"], ["11", "Perigosa (carga geral)"],
];

type CteLite = {
  id: string; numero: number | null; chave_acesso: string | null; status: string; data_emissao: string | null;
  remetente_nome: string | null; destinatario_nome: string | null; peso_bruto: number | null; valor_carga: number | null;
  valor_frete: number | null; uf_origem: string | null; uf_destino: string | null; municipio_origem_nome: string | null;
  municipio_destino_nome: string | null; municipio_origem_ibge: string | null; municipio_destino_ibge: string | null;
  establishment_id: string | null; placa_veiculo: string | null; rntrc: string | null; motorista_id: string | null;
  motorista_nome: string | null; veiculo_id: string | null; reboque1_placa: string | null; reboque2_placa: string | null;
  contratado_id: string | null; contratado_nome: string | null; contratado_documento: string | null;
  produto_predominante: string | null; seguradora_nome: string | null; seguradora_cnpj: string | null;
  apolice_numero: string | null; averbacao_numero: string | null; info_quantidade: any;
};

const CTE_FIELDS = "id,numero,chave_acesso,status,data_emissao,remetente_nome,destinatario_nome,peso_bruto,valor_carga,valor_frete,uf_origem,uf_destino,municipio_origem_nome,municipio_destino_nome,municipio_origem_ibge,municipio_destino_ibge,establishment_id,placa_veiculo,rntrc,motorista_id,motorista_nome,veiculo_id,reboque1_placa,reboque2_placa,contratado_id,contratado_nome,contratado_documento,produto_predominante,seguradora_nome,seguradora_cnpj,apolice_numero,averbacao_numero,info_quantidade,nfe_detalhes";

type Pedagio = ValePedagio;
type Condutor = { id: string; nome: string; cpf?: string | null };

function FormBlock({
  icon: Icon,
  title,
  summary,
  defaultOpen = true,
  children,
}: {
  icon: React.ElementType;
  title: string;
  summary?: React.ReactNode;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className="rounded-lg border border-border bg-card [&>button]:rounded-t-lg">
      <Button
        type="button"
        variant="ghost"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="h-auto w-full justify-start gap-2 rounded-b-none px-3 py-2 hover:bg-muted/60"
      >
        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-primary/10 text-primary">
          <Icon className="h-3 w-3" />
        </span>
        <span className="shrink-0 text-[11px] font-bold uppercase tracking-[0.08em] text-primary">{title}</span>
        <span className="ml-auto flex min-w-0 items-center gap-2">
          {summary ? <span className="truncate text-[11px] font-normal text-muted-foreground">{summary}</span> : null}
          <ChevronDown className={`h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform duration-150 ${open ? "" : "-rotate-90"}`} />
        </span>
      </Button>
      <div className={open ? "space-y-2.5 rounded-b-lg border-t border-border px-3 pb-3 pt-2.5" : "hidden"}>{children}</div>
    </section>
  );
}

const emptyForm = () => ({
  tipo_manifesto: "normal", establishment_id: "", data_emissao: new Date().toISOString().slice(0, 16),
  uf_carregamento: "", municipio_carregamento_nome: "", municipio_carregamento_ibge: "",
  uf_descarregamento: "", municipio_descarregamento_nome: "", municipio_descarregamento_ibge: "",
  ufs_percurso: [] as string[], km_inicial: "", data_saida: "", conferente: "", observacoes: "",
  chaves_cte_terceiros: [] as string[], produto_predominante: "", tipo_carga: "01", ncm: "",
  cep_carregamento: "", cep_descarregamento: "", coord_carregamento: "", coord_descarregamento: "",
  motorista_id: null as string | null, motorista_nome: "", motorista_cpf: "", placa_veiculo: "", veiculo_id: null as string | null, rntrc: "",
  reboque1_placa: "", reboque2_placa: "", contratado_id: null as string | null, contratado_nome: "", contratado_documento: "",
  condutores_extras: [] as Condutor[], seguro_manual: false, seguradora_nome: "", seguradora_cnpj: "", apolice_numero: "", averbacao_numero: "",
  ciot_manual: false, ciot_numero: "", ciot_documento: "", vale_pedagio: [] as Pedagio[],
  pagamento_manual: null as { nome: string; documento: string; valor: number } | null,
});

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  editing?: any | null;
  initialCteIds?: string[];
  onSaved: () => void;
}

const SEM_SEG = { seguradora_nome: "SEGURADORA PADRAO", seguradora_cnpj: "11222333000181", apolice_numero: "000000", averbacao_numero: "0" };

export function MdfeFormDialog({ open, onOpenChange, editing, initialCteIds, onSaved }: Props) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [form, setForm] = useState(emptyForm());
  const [ctes, setCtes] = useState<CteLite[]>([]);
  const [establishments, setEstablishments] = useState<any[]>([]);
  const [cteSearch, setCteSearch] = useState("");
  const [cteOptions, setCteOptions] = useState<CteLite[]>([]);
  const [chaveTerceiro, setChaveTerceiro] = useState("");
  const [showTerceiros, setShowTerceiros] = useState(false);
  const [showManualPay, setShowManualPay] = useState(false);
  const [manualPay, setManualPay] = useState({ nome: "", documento: "", valor: "" });
  const [saving, setSaving] = useState(false);
  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));

  const [insurers, setInsurers] = useState<any[]>([]);
  const { tenant: curTenant } = useTenant();
  const semSeg = !!curTenant?.sem_seguradora;
  useEffect(() => { if (semSeg) setForm((f: any) => ({ ...f, ...SEM_SEG })); }, [semSeg, open]);
  useEffect(() => {
    (supabase as any).from("transport_insurers").select("id,nome,cnpj,apolice_numero,is_default").eq("active", true).order("nome")
      .then(({ data }: any) => setInsurers(data || []));
  }, []);
  const defIns = insurers.find((i) => i.is_default) || null;

  useEffect(() => {
    supabase.from("fiscal_establishments").select("id,razao_social,cnpj,type,seguradora_nome,seguradora_cnpj,apolice_numero").eq("active", true).order("type")
      .then(({ data }) => setEstablishments(data || []));
  }, []);

  // Carrega edição ou CT-es iniciais
  useEffect(() => {
    if (!open) return;
    if (editing && !["rascunho", "rejeitado"].includes(editing.status)) {
      toast({ title: "MDF-e já transmitido", description: "Manifesto autorizado, encerrado ou cancelado não pode ser editado. Use o menu SEFAZ MDF-e.", variant: "destructive" });
      onOpenChange(false);
      return;
    }
    (async () => {
      if (editing) {
        const f = emptyForm();
        Object.keys(f).forEach((k) => { if (editing[k] !== undefined && editing[k] !== null) (f as any)[k] = editing[k]; });
        f.data_emissao = (editing.data_emissao || new Date().toISOString()).slice(0, 16);
        f.data_saida = editing.data_saida ? editing.data_saida.slice(0, 16) : "";
        f.km_inicial = editing.km_inicial?.toString() ?? "";
        f.seguro_manual = !!editing.seguradora_nome;
        f.ciot_manual = !!editing.ciot_numero;
        setForm(f);
        setShowTerceiros((editing.chaves_cte_terceiros || []).length > 0);
        if (editing.pagamento_manual) {
          setManualPay({ nome: editing.pagamento_manual.nome || "", documento: maskDocument(editing.pagamento_manual.documento || ""), valor: editing.pagamento_manual.valor ? maskCurrency(String(Math.round(Number(editing.pagamento_manual.valor) * 100))) : "" });
        } else setManualPay({ nome: "", documento: "", valor: "" });
        setShowManualPay(false);
        const ids = editing.cte_ids || [];
        if (ids.length) {
          const { data } = await supabase.from("ctes").select(CTE_FIELDS).in("id", ids);
          setCtes((data as any) || []);
        } else setCtes([]);
      } else {
        setForm(emptyForm());
        setCtes([]);
        setShowTerceiros(false);
        setManualPay({ nome: "", documento: "", valor: "" });
        setShowManualPay(false);
        if (initialCteIds?.length) {
          const { data } = await supabase.from("ctes").select(CTE_FIELDS).in("id", initialCteIds);
          const list = ((data as any) || []) as CteLite[];
          setCtes(list);
          if (list.length) applyFromCtes(list, true);
        }
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editing, initialCteIds?.join(",")]);

  // Preenche dados principais a partir dos CT-es (só campos vazios, exceto na primeira carga)
  const applyFromCtes = async (list: CteLite[], overwrite = false) => {
    const first = list[0];
    const last = list[list.length - 1];
    let reboques: string[] = [];
    if (first.veiculo_id && !first.reboque1_placa) {
      const { data } = await supabase.from("vehicles").select("trailer_plate_1,trailer_plate_2,trailer_plate_3").eq("id", first.veiculo_id).maybeSingle();
      reboques = [data?.trailer_plate_1,data?.trailer_plate_2,data?.trailer_plate_3].filter(Boolean).map(p=>maskPlate(p || ""));
    }
    const est = establishments.find((e) => e.id === first.establishment_id);
    const ncmCte = list.flatMap((c: any) => Array.isArray(c.nfe_detalhes) ? c.nfe_detalhes : [])
      .map((n: any) => String(n?.ncm || "").replace(/\D/g, "")).find((n: string) => n.length === 8) || "";
    const [driver] = await resolveMdfeDrivers([{ id: first.motorista_id, nome: first.motorista_nome }]);
    setForm((f) => {
      const pick = (k: keyof typeof f, v: any) => (overwrite || !f[k] ? v ?? f[k] : f[k]);
      return {
        ...f,
        establishment_id: pick("establishment_id", first.establishment_id),
        uf_carregamento: pick("uf_carregamento", first.uf_origem),
        municipio_carregamento_nome: pick("municipio_carregamento_nome", first.municipio_origem_nome),
        municipio_carregamento_ibge: pick("municipio_carregamento_ibge", first.municipio_origem_ibge),
        uf_descarregamento: pick("uf_descarregamento", last.uf_destino),
        municipio_descarregamento_nome: pick("municipio_descarregamento_nome", last.municipio_destino_nome),
        municipio_descarregamento_ibge: pick("municipio_descarregamento_ibge", last.municipio_destino_ibge),
        placa_veiculo: pick("placa_veiculo", first.placa_veiculo),
        veiculo_id: pick("veiculo_id", first.veiculo_id),
        rntrc: pick("rntrc", first.rntrc),
        motorista_id: pick("motorista_id", first.motorista_id),
        motorista_nome: overwrite || !f.motorista_id ? driver?.nome || "" : f.motorista_nome,
        motorista_cpf: overwrite || !f.motorista_id ? driver?.cpf || "" : f.motorista_cpf,
        ncm: pick("ncm", ncmCte || null),
        reboque1_placa: pick("reboque1_placa", first.reboque1_placa || reboques[0]),
        reboque2_placa: pick("reboque2_placa", first.reboque2_placa || reboques[1]),
        contratado_id: pick("contratado_id", first.contratado_id),
        contratado_nome: pick("contratado_nome", first.contratado_nome),
        contratado_documento: pick("contratado_documento", first.contratado_documento),
        produto_predominante: pick("produto_predominante", first.produto_predominante),
        seguradora_nome: pick("seguradora_nome", first.seguradora_nome || est?.seguradora_nome || defIns?.nome),
        seguradora_cnpj: pick("seguradora_cnpj", first.seguradora_cnpj || est?.seguradora_cnpj || defIns?.cnpj),
        apolice_numero: pick("apolice_numero", first.apolice_numero || est?.apolice_numero || defIns?.apolice_numero),
        averbacao_numero: pick("averbacao_numero", first.averbacao_numero),
        ...(semSeg ? SEM_SEG : {}),
      };
    });
  };

  // Busca CT-es de produção para vincular
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(async () => {
      let q = supabase.from("ctes").select(CTE_FIELDS).neq("tipo_talao", "servico").order("data_emissao", { ascending: false }).limit(15);
      const s = cteSearch.trim();
      if (s) {
        if (/^\d+$/.test(s)) q = q.eq("numero", Number(s));
        else q = q.or(`remetente_nome.ilike.%${accentLike(s)}%,destinatario_nome.ilike.%${accentLike(s)}%,placa_veiculo.ilike.%${accentLike(s)}%`);
      }
      const { data } = await q;
      setCteOptions(((data as any) || []).filter((c: CteLite) => !ctes.some((x) => x.id === c.id)));
    }, 300);
    return () => clearTimeout(t);
  }, [cteSearch, open, ctes]);

  const addCte = (c: CteLite) => {
    const list = [...ctes, c];
    setCtes(list);
    setCteSearch("");
    applyFromCtes(list, ctes.length === 0);
  };

  const totals = useMemo(() => {
    const peso = ctes.reduce((s, c) => s + Number(c.peso_bruto || 0), 0);
    const valor = ctes.reduce((s, c) => s + Number(c.valor_carga || 0), 0);
    const qtd = ctes.reduce((s, c) => {
      const arr = Array.isArray(c.info_quantidade) ? c.info_quantidade : [];
      return s + arr.reduce((a: number, i: any) => a + Number(i?.quantidade || 0), 0);
    }, 0);
    return { peso, valor, qtd };
  }, [ctes]);

  // Contratos de frete vinculados aos CT-es (informação de pagamento do MDF-e)
  const [contracts, setContracts] = useState<any[]>([]);
  useEffect(() => {
    const ids = ctes.map((c) => c.id);
    if (!ids.length) { setContracts([]); return; }
    (supabase as any).from("freight_contracts").select("id,numero,cte_id,valor_total,contratado_nome,contratado_documento").in("cte_id", ids)
      .then(({ data }: any) => setContracts(data || []));
  }, [ctes]);

  const paymentInfo = useMemo(() => {
    const items = ctes.map((c) => {
      const contract = contracts.find((k) => k.cte_id === c.id);
      return {
        cte: c,
        contract,
        valor: contract ? Number(contract.valor_total || 0) : Number(c.valor_frete || 0),
        origem: contract ? `Contrato de frete nº ${contract.numero ?? "—"}` : "Frete do CT-e",
      };
    });
    const avulso = ctes.length === 0;
    const manual = avulso && form.pagamento_manual && Number(form.pagamento_manual.valor) > 0 ? form.pagamento_manual : null;
    const total = items.reduce((s, i) => s + i.valor, 0) + (manual ? Number(manual.valor) : 0);
    return { items, manual, total, avulso };
  }, [ctes, contracts, form.pagamento_manual]);

  const togglePercurso = (uf: string) =>
    set("ufs_percurso", form.ufs_percurso.includes(uf) ? form.ufs_percurso.filter((u) => u !== uf) : [...form.ufs_percurso, uf]);

  const handleSave = async () => {
    if (!form.establishment_id) return toast({ title: "Escolha o emitente", variant: "destructive" });
    if (!form.uf_carregamento || !form.uf_descarregamento) return toast({ title: "Informe UF de origem e destino", variant: "destructive" });
    if (!form.placa_veiculo) return toast({ title: "Informe a placa do veículo", variant: "destructive" });
    if (ctes.length === 0 && form.chaves_cte_terceiros.length === 0) return toast({ title: "Vincule pelo menos um CT-e", variant: "destructive" });
    { const pend = validarValesPedagio(form.vale_pedagio, establishments.find((e) => e.id === form.establishment_id)?.cnpj || "");
      if (pend.length) return toast({ title: "Vale-pedágio incompleto", description: `Faltando: ${pend.join("; ")}.`, variant: "destructive" }); }
    setSaving(true);
    try {
    const [driver, ...extras] = await resolveMdfeDrivers([
      { id: form.motorista_id, nome: form.motorista_nome, cpf: form.motorista_cpf },
      ...form.condutores_extras,
    ]);
    const { seguro_manual, ciot_manual, ...rest } = form;
    const payload: any = {
      ...rest,
      motorista_nome: driver?.nome || form.motorista_nome,
      motorista_cpf: driver?.cpf || null,
      condutores_extras: extras,
      pagamento_manual: ctes.length === 0 ? form.pagamento_manual : null,
      data_emissao: new Date(form.data_emissao).toISOString(),
      data_saida: form.data_saida ? new Date(form.data_saida).toISOString() : null,
      km_inicial: form.km_inicial ? Number(form.km_inicial) : null,
      cte_ids: ctes.map((c) => c.id),
      lista_ctes: ctes.map((c) => c.id), // coluna uuid[]: as chaves vêm dos CT-es vinculados na transmissão
      peso_total: totals.peso, quantidade_total: totals.qtd, valor_total: totals.valor,
      ciot_numero: ciot_manual ? form.ciot_numero : null,
      ciot_documento: ciot_manual ? form.ciot_documento : null,
    };
    const res = editing
      ? await (supabase.from("mdfe") as any).update(payload).eq("id", editing.id)
      : await (supabase.from("mdfe") as any).insert({ ...payload, status: "rascunho", created_by: user?.id });
    if (res.error) return toast({ title: "Erro ao salvar", description: res.error.message, variant: "destructive" });
    toast({ title: editing ? "Manifesto atualizado" : "Manifesto criado (rascunho)" });
    onSaved();
    onOpenChange(false);
    } catch (error) {
      toast({ title: "Erro ao salvar", description: error instanceof Error ? error.message : "Não foi possível consultar os dados dos condutores.", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const F = ({ label, children, className = "" }: any) => (
    <div className={`space-y-1 ${className}`}><Label className="text-xs">{label}</Label>{children}</div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <ProcessingOverlay open={saving} label="Salvando MDF-e..." />
      <DialogContent className="max-h-[92vh] max-w-5xl overflow-y-auto p-4 sm:p-5">
        <DialogHeader><DialogTitle>{editing ? "Editar manifesto (MDF-e)" : "Novo manifesto (MDF-e)"}</DialogTitle></DialogHeader>

        <div className="space-y-2.5">
          <FormBlock icon={Building2} title="1. Identificação do manifesto" summary={establishments.find((e) => e.id === form.establishment_id)?.razao_social || "Emitente não selecionado"}>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-4">
              <F label="Tipo de manifesto"><Select value={form.tipo_manifesto} onValueChange={(v) => set("tipo_manifesto", v)}><SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="normal">Normal</SelectItem><SelectItem value="contingencia">Contingência</SelectItem></SelectContent></Select></F>
              <F label="Emitente *" className="md:col-span-2"><Select value={form.establishment_id} onValueChange={(v) => set("establishment_id", v)}><SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Selecione" /></SelectTrigger><SelectContent>{establishments.map((e) => <SelectItem key={e.id} value={e.id}>{e.razao_social} ({e.type})</SelectItem>)}</SelectContent></Select></F>
              <F label="Data de emissão *"><Input type="datetime-local" className="h-8 text-xs" value={form.data_emissao} onChange={(e) => set("data_emissao", e.target.value)} /></F>
              <F label="Data de saída"><Input type="datetime-local" className="h-8 text-xs" value={form.data_saida} onChange={(e) => set("data_saida", e.target.value)} /></F>
              <F label="Km inicial"><Input type="number" className="h-8 text-xs" value={form.km_inicial} onChange={(e) => set("km_inicial", e.target.value)} /></F>
              <F label="Conferente" className="sm:col-span-2"><Input className="h-8 text-xs" value={form.conferente || ""} onChange={(e) => set("conferente", e.target.value)} /></F>
            </div>
          </FormBlock>

          <FormBlock icon={MapPin} title="2. Percurso" summary={form.uf_carregamento && form.uf_descarregamento ? `${form.uf_carregamento} → ${form.uf_descarregamento}` : "Origem e destino"}>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-4">
              <F label="UF origem *"><Select value={form.uf_carregamento || ""} onValueChange={(v) => set("uf_carregamento", v)}><SelectTrigger className="h-8 text-xs"><SelectValue placeholder="UF" /></SelectTrigger><SelectContent>{UFS.map((u) => <SelectItem key={u} value={u}>{u}</SelectItem>)}</SelectContent></Select></F>
              <F label="Município de carregamento"><Input className="h-8 text-xs" value={form.municipio_carregamento_nome || ""} onChange={(e) => set("municipio_carregamento_nome", e.target.value)} /></F>
              <F label="UF destino *"><Select value={form.uf_descarregamento || ""} onValueChange={(v) => set("uf_descarregamento", v)}><SelectTrigger className="h-8 text-xs"><SelectValue placeholder="UF" /></SelectTrigger><SelectContent>{UFS.map((u) => <SelectItem key={u} value={u}>{u}</SelectItem>)}</SelectContent></Select></F>
              <F label="Município de descarregamento"><Input className="h-8 text-xs" value={form.municipio_descarregamento_nome || ""} onChange={(e) => set("municipio_descarregamento_nome", e.target.value)} /></F>
            </div>
            <F label="UFs de percurso"><div className="flex flex-wrap gap-1">{UFS.map((u) => <Button key={u} type="button" size="sm" variant={form.ufs_percurso.includes(u) ? "default" : "outline"} onClick={() => togglePercurso(u)} className="h-6 min-w-8 px-1.5 text-[10px]">{u}</Button>)}</div></F>
            <F label="Observação"><Textarea rows={2} className="text-xs" value={form.observacoes || ""} onChange={(e) => set("observacoes", e.target.value)} /></F>
          </FormBlock>

          <FormBlock icon={FileText} title="3. Conhecimentos (CT-e)" summary={`${ctes.length + form.chaves_cte_terceiros.length} vinculado(s)`}>
            <div className="relative"><Search className="absolute left-2 top-2 h-4 w-4 text-muted-foreground" /><Input className="h-8 pl-8 text-xs" placeholder="Buscar CT-e por número, remetente, destinatário ou placa..." value={cteSearch} onChange={(e) => setCteSearch(e.target.value)} />
              {cteSearch && cteOptions.length > 0 && <div className="absolute z-50 mt-1 max-h-56 w-full overflow-y-auto rounded-md border border-border bg-popover shadow">{cteOptions.map((c) => <Button key={c.id} type="button" variant="ghost" onClick={() => addCte(c)} className="h-auto w-full justify-start rounded-none px-3 py-2 text-left text-xs"><span><b>CT-e {c.numero ?? "—"}</b> · {c.remetente_nome} → {c.destinatario_nome} · {c.placa_veiculo} · {c.status}</span></Button>)}</div>}
            </div>
            {ctes.length > 0 && <div className="divide-y divide-border rounded-md border border-border">{ctes.map((c) => <div key={c.id} className="flex items-center justify-between gap-2 px-3 py-1.5 text-xs"><span><b>CT-e {c.numero ?? "—"}</b> · {c.municipio_origem_nome}/{c.uf_origem} → {c.municipio_destino_nome}/{c.uf_destino} · {Number(c.peso_bruto || 0).toLocaleString("pt-BR")} kg {c.status !== "autorizado" && <span className="text-warning">({c.status})</span>}</span><Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" onClick={() => setCtes(ctes.filter((x) => x.id !== c.id))}><Trash2 className="h-3.5 w-3.5" /></Button></div>)}</div>}
            <label className="flex items-center gap-2 text-xs"><Checkbox checked={showTerceiros} onCheckedChange={(v) => setShowTerceiros(!!v)} /> Adicionar chave de acesso de CT-es de terceiros</label>
            {showTerceiros && <div className="space-y-1"><div className="flex gap-2"><Input className="h-8 font-mono text-xs" maxLength={44} placeholder="Chave de 44 dígitos" value={chaveTerceiro} onChange={(e) => setChaveTerceiro(e.target.value.replace(/\D/g, ""))} /><Button variant="outline" size="icon" className="h-8 w-8" disabled={chaveTerceiro.length !== 44} onClick={() => { set("chaves_cte_terceiros", [...form.chaves_cte_terceiros, chaveTerceiro]); setChaveTerceiro(""); }}><Plus className="h-4 w-4" /></Button></div>{form.chaves_cte_terceiros.map((key) => <div key={key} className="flex items-center justify-between gap-2 text-xs font-mono"><span className="truncate">{key}</span><Button variant="ghost" size="icon" className="h-6 w-6 shrink-0" onClick={() => set("chaves_cte_terceiros", form.chaves_cte_terceiros.filter((value) => value !== key))}><Trash2 className="h-3 w-3" /></Button></div>)}</div>}
            <div className="grid grid-cols-1 gap-2 rounded-md bg-muted/50 p-2 text-xs sm:grid-cols-3"><div>Peso: <b>{totals.peso.toLocaleString("pt-BR", { minimumFractionDigits: 2 })} kg</b></div><div>Quantidade: <b>{totals.qtd.toLocaleString("pt-BR")}</b></div><div>Valor da carga: <b>{formatCurrency(totals.valor)}</b></div></div>
          </FormBlock>

          <FormBlock icon={Banknote} title="4. Informações de pagamento" summary={paymentInfo.items.length || paymentInfo.manual ? `Total ${formatCurrency(paymentInfo.total)}` : paymentInfo.avulso ? "Informe o pagamento manualmente" : "Vincule um CT-e"}>
            <div className="space-y-1.5">
              {paymentInfo.avulso && !paymentInfo.manual && !showManualPay && (
                <p className="text-xs text-muted-foreground">MDF-e sem CT-e do sistema vinculado: informe o pagamento do frete manualmente.</p>
              )}
              {paymentInfo.items.length > 0 && (
                <div className="divide-y divide-border rounded-md border border-border">
                  {paymentInfo.items.map((item) => (
                    <div key={item.cte.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 text-xs">
                      <span className="min-w-0">
                        <b>CT-e {item.cte.numero ?? "—"}</b>
                        <span className="text-muted-foreground"> · {item.origem}{item.contract ? ` · ${item.contract.contratado_nome || "Contratado não informado"}` : ""}</span>
                      </span>
                      <b className="shrink-0">{formatCurrency(item.valor)}</b>
                    </div>
                  ))}
                </div>
              )}
              {paymentInfo.manual && !showManualPay && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border px-3 py-1.5 text-xs">
                  <span className="min-w-0">
                    <b>Pagamento manual</b>
                    <span className="text-muted-foreground"> · {paymentInfo.manual.nome || "Responsável não informado"}{paymentInfo.manual.documento ? ` · ${maskDocument(paymentInfo.manual.documento)}` : ""}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1">
                    <b>{formatCurrency(Number(paymentInfo.manual.valor))}</b>
                    <Button type="button" variant="ghost" size="icon" className="h-6 w-6" title="Editar" onClick={() => setShowManualPay(true)}><Plus className="h-3 w-3" /></Button>
                    <Button type="button" variant="ghost" size="icon" className="h-6 w-6" title="Remover" onClick={() => set("pagamento_manual", null)}><Trash2 className="h-3 w-3" /></Button>
                  </span>
                </div>
              )}
              {showManualPay && paymentInfo.avulso && (
                <div className="space-y-2 rounded-md border border-border bg-muted/30 p-2.5">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <F label="Responsável pelo pagamento"><Input className="h-8 text-xs" value={manualPay.nome} onChange={(e) => setManualPay((p) => ({ ...p, nome: e.target.value }))} /></F>
                    <F label="CPF/CNPJ *"><Input className="h-8 text-xs" value={manualPay.documento} onChange={(e) => setManualPay((p) => ({ ...p, documento: maskDocument(e.target.value) }))} /></F>
                    <F label="Valor do frete *"><Input className="h-8 text-xs" inputMode="numeric" placeholder="0,00" value={manualPay.valor} onChange={(e) => setManualPay((p) => ({ ...p, valor: maskCurrency(e.target.value) }))} /></F>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button type="button" variant="outline" size="sm" className="h-7 text-xs" onClick={() => setShowManualPay(false)}>Cancelar</Button>
                    <Button type="button" size="sm" className="h-7 text-xs" onClick={() => {
                      const doc = manualPay.documento.replace(/\D/g, "");
                      const valor = Number(unmaskCurrency(manualPay.valor) || 0);
                      if (doc.length < 11) return toast({ title: "Informe o CPF ou CNPJ de quem paga o frete", variant: "destructive" });
                      if (!(valor > 0)) return toast({ title: "Informe o valor do frete", variant: "destructive" });
                      set("pagamento_manual", { nome: manualPay.nome.trim(), documento: doc, valor });
                      setShowManualPay(false);
                    }}>Aplicar</Button>
                  </div>
                </div>
              )}
              {!paymentInfo.manual && !showManualPay && paymentInfo.avulso && (
                <Button type="button" variant="outline" size="sm" className="h-7 text-xs" onClick={() => setShowManualPay(true)}>
                  <Plus className="mr-1 h-3 w-3" /> Inserir pagamento manualmente
                </Button>
              )}
              {(paymentInfo.items.length > 0 || paymentInfo.manual) && (
                <div className="flex items-center justify-between rounded-md bg-muted/50 px-3 py-1.5 text-xs">
                  <span>Total informado à SEFAZ como pagamento do frete</span>
                  <b>{formatCurrency(paymentInfo.total)}</b>
                </div>
              )}
            </div>
          </FormBlock>

          <FormBlock icon={Package} title="5. Detalhamento da carga" summary={form.produto_predominante || "Produto e classificação"}>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-4">
              <F label="Produto predominante" className="md:col-span-2"><Input className="h-8 text-xs" value={form.produto_predominante || ""} onChange={(e) => set("produto_predominante", e.target.value)} /></F>
              <F label="Tipo de carga"><Select value={form.tipo_carga} onValueChange={(v) => set("tipo_carga", v)}><SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger><SelectContent>{TIPOS_CARGA.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent></Select></F>
              <F label="NCM"><Input className="h-8 text-xs" maxLength={8} value={form.ncm || ""} onChange={(e) => set("ncm", e.target.value.replace(/\D/g, ""))} /></F>
              <F label="CEP de carregamento"><Input className="h-8 text-xs" value={form.cep_carregamento || ""} onChange={(e) => set("cep_carregamento", maskCEP(e.target.value))} /></F>
              <F label="CEP de descarregamento"><Input className="h-8 text-xs" value={form.cep_descarregamento || ""} onChange={(e) => set("cep_descarregamento", maskCEP(e.target.value))} /></F>
              <F label="Coordenadas carregamento"><Input className="h-8 text-xs" placeholder="-5.81, -46.13" value={form.coord_carregamento || ""} onChange={(e) => set("coord_carregamento", e.target.value)} /></F>
              <F label="Coordenadas descarregamento"><Input className="h-8 text-xs" placeholder="-10.18, -48.33" value={form.coord_descarregamento || ""} onChange={(e) => set("coord_descarregamento", e.target.value)} /></F>
            </div>
          </FormBlock>

          <FormBlock icon={Truck} title="6. Motorista e veículo" summary={[form.motorista_nome, form.placa_veiculo].filter(Boolean).join(" · ") || "Transporte"}>
            <F label="Motorista"><PersonSearchInput categories={["motorista"]} placeholder="Buscar motorista..." selectedName={form.motorista_nome || undefined} onSelect={(p) => setForm(f => ({ ...f, motorista_id: p.id, motorista_nome: p.full_name, motorista_cpf: driverCpf(p.cnpj) }))} onClear={() => setForm(f => ({ ...f, motorista_id: null, motorista_nome: "", motorista_cpf: "" }))} /></F>
            <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4"><F label="Veículo principal *"><Input className="h-8 uppercase text-xs" maxLength={8} value={form.placa_veiculo || ""} onChange={(e) => set("placa_veiculo", maskPlateInput(e.target.value))} /></F><F label="Carreta 1"><Input className="h-8 uppercase text-xs" maxLength={8} value={form.reboque1_placa || ""} onChange={(e) => set("reboque1_placa", maskPlateInput(e.target.value))} /></F><F label="Carreta 2"><Input className="h-8 uppercase text-xs" maxLength={8} value={form.reboque2_placa || ""} onChange={(e) => set("reboque2_placa", maskPlateInput(e.target.value))} /></F><F label="RNTRC"><Input className="h-8 text-xs" value={form.rntrc || ""} onChange={(e) => set("rntrc", e.target.value)} /></F></div>
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2"><F label="Contratado (dono do caminhão, quando de terceiro)"><PersonSearchInput categories={["proprietario", "motorista"]} placeholder="Buscar contratado..." selectedName={form.contratado_nome || undefined} onSelect={(p) => { set("contratado_id", p.id); set("contratado_nome", p.razao_social || p.full_name); set("contratado_documento", p.cnpj || ""); }} onClear={() => { set("contratado_id", null); set("contratado_nome", ""); set("contratado_documento", ""); }} /></F><F label="Auxiliares / outros motoristas"><PersonSearchInput categories={["motorista"]} placeholder="Adicionar outro motorista..." onSelect={(p) => { if (!form.condutores_extras.some((c) => c.id === p.id)) set("condutores_extras", [...form.condutores_extras, { id: p.id, nome: p.full_name, cpf: driverCpf(p.cnpj) }]); }} />{form.condutores_extras.map((c) => <div key={c.id} className="flex items-center justify-between text-xs"><span>{c.nome}</span><Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => set("condutores_extras", form.condutores_extras.filter((x) => x.id !== c.id))}><Trash2 className="h-3 w-3" /></Button></div>)}</F></div>
          </FormBlock>

          <FormBlock icon={ShieldCheck} title="7. Seguro e CIOT" summary={form.seguro_manual || form.ciot_manual ? "Preenchimento manual" : "Dados automáticos"} defaultOpen={false}>
            {semSeg && <p className="rounded-md bg-muted px-2 py-1.5 text-xs">Empresa sem seguradora: Seguradora Padrão · CNPJ 11.222.333/0001-81 · Apólice 000000 · Averbação 0 (preenchido automaticamente).</p>}
            {!semSeg && <label className="flex items-center gap-2 text-xs"><Checkbox checked={form.seguro_manual} onCheckedChange={(v) => set("seguro_manual", !!v)} /> Definir seguradora manualmente</label>}
            {form.seguro_manual && insurers.length > 0 && <F label="Seguradora cadastrada"><select className="h-8 w-full rounded-md border bg-background px-2 text-xs" value="" onChange={(e) => { const i = insurers.find((x) => x.id === e.target.value); if (i) setForm((f) => ({ ...f, seguradora_nome: i.nome, seguradora_cnpj: i.cnpj || "", apolice_numero: i.apolice_numero || "" })); }}><option value="">Selecionar seguradora…</option>{insurers.map((i) => <option key={i.id} value={i.id}>{i.nome}{i.apolice_numero ? ` — Apólice ${i.apolice_numero}` : ""}</option>)}</select></F>}
            {form.seguro_manual && <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-4"><F label="Seguradora"><Input className="h-8 text-xs" value={form.seguradora_nome || ""} onChange={(e) => set("seguradora_nome", e.target.value)} /></F><F label="CNPJ seguradora"><Input className="h-8 text-xs" value={form.seguradora_cnpj || ""} onChange={(e) => set("seguradora_cnpj", e.target.value)} /></F><F label="Apólice"><Input className="h-8 text-xs" value={form.apolice_numero || ""} onChange={(e) => set("apolice_numero", e.target.value)} /></F><F label="Averbação"><Input className="h-8 text-xs" value={form.averbacao_numero || ""} onChange={(e) => set("averbacao_numero", e.target.value)} /></F></div>}
            <label className="flex items-center gap-2 text-xs"><Checkbox checked={form.ciot_manual} onCheckedChange={(v) => set("ciot_manual", !!v)} /> Definir CIOT manualmente (obrigatório para caminhão de terceiro/TAC)</label>
            {form.ciot_manual && <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"><F label="Número do CIOT"><Input className="h-8 text-xs" maxLength={12} value={form.ciot_numero || ""} onChange={(e) => set("ciot_numero", e.target.value.replace(/\D/g, ""))} /></F><F label="CPF/CNPJ do responsável"><Input className="h-8 text-xs" value={form.ciot_documento || ""} onChange={(e) => set("ciot_documento", e.target.value)} /></F></div>}
          </FormBlock>

          <FormBlock icon={MapPin} title="8. Vale-pedágio" summary={form.vale_pedagio.length ? `${form.vale_pedagio.length} registro(s)` : "Sem vale-pedágio"} defaultOpen={false}>
            <p className="text-[11px] text-muted-foreground">Informe quando houver vale-pedágio na viagem: pela TAG da própria empresa ou fornecido pelo cliente embarcador. Comprovante, operadora e valor são obrigatórios.</p>
            {form.vale_pedagio.map((pedagio, i) => {
              const upd = (patch: Partial<Pedagio>) => set("vale_pedagio", form.vale_pedagio.map((item, index) => index === i ? { ...item, ...patch } : item));
              const origem: OrigemVP = pedagio.origem || (pedagio.pago_por === "contratante" ? "embarcador" : "tag_empresa");
              return <div key={i} className="grid grid-cols-1 items-end gap-2 rounded-md border border-border bg-muted/40 p-2 sm:grid-cols-2 md:grid-cols-4">
                <F label="Origem *"><Select value={origem} onValueChange={(v) => upd({ origem: v as OrigemVP, pago_por: v === "embarcador" ? "contratante" : "emitente", pagador_documento: v === "embarcador" ? pedagio.pagador_documento : "" })}><SelectTrigger className="h-8 text-xs"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="tag_empresa">Via TAG da empresa</SelectItem><SelectItem value="embarcador">Via cliente embarcador</SelectItem></SelectContent></Select></F>
                <F label="Dispositivo *"><Select value={pedagio.dispositivo} onValueChange={(v) => upd({ dispositivo: v })}><SelectTrigger className="h-8 text-xs"><SelectValue placeholder="—" /></SelectTrigger><SelectContent><SelectItem value="tag">Tag</SelectItem><SelectItem value="cupom">Cupom</SelectItem><SelectItem value="cartao">Cartão</SelectItem></SelectContent></Select></F>
                <F label="Operadora *"><Select value={OPERADORAS_VP.includes(pedagio.fornecedor_nome) ? pedagio.fornecedor_nome : pedagio.fornecedor_nome ? "Outra" : ""} onValueChange={(v) => upd({ fornecedor_nome: v === "Outra" ? "" : v })}><SelectTrigger className="h-8 text-xs"><SelectValue placeholder="Selecione" /></SelectTrigger><SelectContent>{OPERADORAS_VP.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select></F>
                <F label="CNPJ da operadora *"><Input className="h-8 text-xs" value={maskDocument(pedagio.fornecedor_cnpj || "")} onChange={(e) => upd({ fornecedor_cnpj: e.target.value.replace(/\D/g, "").slice(0, 14) })} /></F>
                {origem === "embarcador" && <F label="CPF/CNPJ do embarcador pagador *"><Input className="h-8 text-xs" value={maskDocument(pedagio.pagador_documento || "")} onChange={(e) => upd({ pagador_documento: e.target.value.replace(/\D/g, "").slice(0, 14) })} /></F>}
                <F label="Nº do comprovante *"><Input className="h-8 text-xs" maxLength={20} value={pedagio.comprovante} onChange={(e) => upd({ comprovante: e.target.value.replace(/\D/g, "") })} /></F>
                <div className="flex gap-1"><F label="Valor *" className="flex-1"><Input className="h-8 text-xs" value={pedagio.valor} onChange={(e) => upd({ valor: e.target.value.replace(/[^\d,]/g, "") })} placeholder="0,00" /></F><Button variant="ghost" size="icon" className="h-8 w-8 self-end" onClick={() => set("vale_pedagio", form.vale_pedagio.filter((_, index) => index !== i))}><Trash2 className="h-4 w-4" /></Button></div>
              </div>; })}
            <Button variant="outline" size="sm" className="h-8 w-fit text-xs" onClick={() => set("vale_pedagio", [...form.vale_pedagio, novoValePedagio()])}><Plus className="mr-1 h-4 w-4" /> Adicionar vale-pedágio</Button>
          </FormBlock>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Voltar</Button>
          <Button onClick={handleSave} disabled={saving}>{saving && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}Salvar rascunho</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
