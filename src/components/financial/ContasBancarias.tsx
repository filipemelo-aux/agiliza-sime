import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useTenant } from "@/hooks/useTenant";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageTitle } from "@/components/PageTitle";
import { toast } from "@/lib/notice";
import { LAYOUTS_BOLETO, bancoDoLayout, layoutLabel } from "@/lib/boleto/layouts";

type Conta = { id: string; empresa_id: string; nome: string; banco: string | null; banco_codigo: string | null; agencia: string | null; agencia_dv: string | null; conta: string | null; conta_dv: string | null; tipo: string; ativo: boolean };
type Cfg = Record<string, any>;

const CONTA_VAZIA = { nome: "", banco: "", banco_codigo: "", agencia: "", agencia_dv: "", conta: "", conta_dv: "", tipo: "corrente", ativo: true, empresa_id: "" };
const CFG_VAZIA: Cfg = {
  layout: "", beneficiario_nome: "", beneficiario_cnpj: "", codigo_beneficiario: "", codigo_transmissao: "", carteira: "", modalidade: "",
  especie_titulo: "01", aceite: "N", juros_codigo: "1", juros_percentual: 0, multa_codigo: "2", multa_percentual: 0,
  protesto_codigo: "1", protesto_dias: 0, baixa_codigo: "0", baixa_dias: null, ativo: true,
};

function F({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return <div className={`space-y-1 ${className}`}><Label className="text-xs">{label}</Label>{children}</div>;
}

const fmtCnpj = (v?: string | null) => { const d = String(v ?? "").replace(/\D/g, ""); return d.length === 14 ? d.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5") : d; };
/** Rótulo da empresa com tipo (Matriz/Filial) e CNPJ, para distinguir estabelecimentos de mesma razão social. */
const empLabel = (e: any) => `${e.type === "matriz" ? "Matriz" : e.type === "filial" ? "Filial" : ""}${e.type ? " · " : ""}${e.razao_social}${e.cnpj ? ` — CNPJ ${fmtCnpj(e.cnpj)}` : ""}`;
/** Cadastro de contas bancárias da empresa e, opcionalmente, a configuração de cobrança (boleto) de cada conta. */
export function ContasBancarias() {
  const qc = useQueryClient();
  const { isAdmin, isModerator, loading: authLoading } = useAuth() as any;
  const podeEditar = isAdmin || isModerator;
  const { tenant } = useTenant() as any;
  const [edit, setEdit] = useState<{ conta: typeof CONTA_VAZIA & { id?: string }; cfg: Cfg & { id?: string }; temCobranca: boolean } | null>(null);

  const contasQ = useQuery({
    queryKey: ["contas_bancarias"], enabled: !authLoading,
    queryFn: async () => {
      const { data, error } = await supabase.from("contas_bancarias").select("*").order("nome");
      if (error) throw error;
      return data as Conta[];
    },
  });
  const cfgQ = useQuery({
    queryKey: ["cobranca_configs"], enabled: !authLoading,
    queryFn: async () => {
      const { data, error } = await supabase.from("cobranca_configs").select("*");
      if (error) throw error;
      return data as Cfg[];
    },
  });
  const empQ = useQuery({
    queryKey: ["fiscal_establishments_min"], enabled: !authLoading,
    queryFn: async () => {
      const { data, error } = await supabase.from("fiscal_establishments").select("id, razao_social, cnpj, type").eq("active", true).order("razao_social");
      if (error) throw error;
      return data ?? [];
    },
  });
  const liberados: string[] = tenant?.layouts_boleto ?? ["sicoob_240"];
  const empNome = useMemo(() => new Map((empQ.data ?? []).map((e: any) => [e.id, empLabel(e)])), [empQ.data]);

  const abrir = (c?: Conta) => {
    const cfg = c ? cfgQ.data?.find((x) => x.conta_bancaria_id === c.id) : undefined;
    setEdit({
      conta: c ? { ...CONTA_VAZIA, ...Object.fromEntries(Object.entries(c).map(([k, v]) => [k, v ?? ""])) as any, ativo: c.ativo } : { ...CONTA_VAZIA, empresa_id: empQ.data?.[0]?.id ?? "" },
      cfg: cfg ? { ...cfg } : { ...CFG_VAZIA },
      temCobranca: !!cfg,
    });
  };

  const salvar = useMutation({
    mutationFn: async () => {
      const e = edit!;
      if (!e.conta.nome.trim() || !e.conta.empresa_id) throw new Error("Informe o nome da conta e a empresa.");
      const { id, ...contaCampos } = e.conta as any;
      const payload = { ...contaCampos, saldo_inicial: undefined };
      delete payload.saldo_inicial; delete payload.created_at; delete payload.updated_at; delete payload.tenant_id;
      let contaId = id as string | undefined;
      if (contaId) {
        const { error } = await supabase.from("contas_bancarias").update(payload).eq("id", contaId);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from("contas_bancarias").insert(payload).select("id").single();
        if (error) throw error;
        contaId = data.id;
      }
      if (e.temCobranca) {
        const c = e.cfg;
        if (!c.layout) throw new Error("Escolha o layout de remessa na aba Cobrança.");
        const emp: any = (empQ.data ?? []).find((x: any) => x.id === e.conta.empresa_id);
        const benefNome = String(emp?.razao_social ?? "").trim();
        const benefCnpj = String(emp?.cnpj ?? "").replace(/\D/g, "");
        if (!benefNome || benefCnpj.length < 11) throw new Error("A empresa escolhida na aba Conta não tem razão social e CNPJ cadastrados.");
        if (c.layout === "santander_400" && String(c.codigo_transmissao ?? "").replace(/\D/g, "").length !== 20) throw new Error("O código de transmissão do Santander deve ter 20 dígitos.");
        const cfgPayload: Cfg = {
          conta_bancaria_id: contaId, empresa_id: e.conta.empresa_id, nome: e.conta.nome, layout: c.layout,
          banco_codigo: bancoDoLayout(c.layout), banco_nome: e.conta.banco || (bancoDoLayout(c.layout) === "033" ? "SANTANDER" : "SICOOB"),
          agencia: e.conta.agencia, agencia_dv: e.conta.agencia_dv, conta: e.conta.conta, conta_dv: e.conta.conta_dv,
          beneficiario_nome: benefNome, beneficiario_cnpj: benefCnpj,
          codigo_beneficiario: c.codigo_beneficiario, codigo_transmissao: c.codigo_transmissao || null, carteira: c.carteira, modalidade: c.modalidade,
          especie_titulo: c.especie_titulo, aceite: c.aceite, juros_codigo: c.juros_codigo, juros_percentual: Number(c.juros_percentual) || 0,
          multa_codigo: c.multa_codigo, multa_percentual: Number(c.multa_percentual) || 0, protesto_codigo: c.protesto_codigo,
          protesto_dias: Number(c.protesto_dias) || 0, baixa_codigo: c.baixa_codigo, baixa_dias: c.baixa_dias ? Number(c.baixa_dias) : null, ativo: !!c.ativo,
        };
        const { error } = c.id
          ? await supabase.from("cobranca_configs").update(cfgPayload as any).eq("id", c.id)
          : await supabase.from("cobranca_configs").insert(cfgPayload as any);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success("Conta bancária salva.");
      qc.invalidateQueries({ queryKey: ["contas_bancarias"] });
      qc.invalidateQueries({ queryKey: ["cobranca_configs"] });
      setEdit(null);
    },
    onError: (e: any) => toast.error(e.message || "Não foi possível salvar."),
  });

  const setConta = (k: string, v: any) => setEdit((p) => p && { ...p, conta: { ...p.conta, [k]: v } });
  const setCfg = (k: string, v: any) => setEdit((p) => p && { ...p, cfg: { ...p.cfg, [k]: v } });
  const ro = !podeEditar;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <PageTitle>Contas Bancárias</PageTitle>
        {podeEditar && <Button className="h-10 gap-1.5" onClick={() => abrir()}><Plus className="h-4 w-4" /> Nova conta</Button>}
      </div>
      <div className="rounded-lg border bg-card overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-muted/60 text-muted-foreground">
            <tr>
              <th className="px-3 py-2 text-left">Conta</th><th className="px-3 py-2 text-left">Empresa</th>
              <th className="px-3 py-2 text-left">Banco</th><th className="px-3 py-2 text-left">Agência / Conta</th>
              <th className="px-3 py-2 text-left">Boleto</th><th className="px-3 py-2 text-left">Situação</th><th className="w-10" />
            </tr>
          </thead>
          <tbody>
            {contasQ.isLoading ? (
              <tr><td colSpan={7} className="px-3 py-6 text-center text-muted-foreground">Carregando...</td></tr>
            ) : contasQ.error ? (
              <tr><td colSpan={7} className="px-3 py-6 text-center text-destructive">Não foi possível carregar as contas.</td></tr>
            ) : !contasQ.data?.length ? (
              <tr><td colSpan={7} className="px-3 py-6 text-center text-muted-foreground">Nenhuma conta cadastrada.</td></tr>
            ) : contasQ.data.map((c) => {
              const cfg = cfgQ.data?.find((x) => x.conta_bancaria_id === c.id);
              return (
                <tr key={c.id} className="border-t">
                  <td className="px-3 py-2 font-medium">{c.nome}</td>
                  <td className="px-3 py-2">{empNome.get(c.empresa_id) ?? "—"}</td>
                  <td className="px-3 py-2">{[c.banco_codigo, c.banco].filter(Boolean).join(" - ") || "—"}</td>
                  <td className="px-3 py-2">{c.agencia ? `${c.agencia}${c.agencia_dv ? "-" + c.agencia_dv : ""} / ${c.conta ?? ""}${c.conta_dv ? "-" + c.conta_dv : ""}` : "—"}</td>
                  <td className="px-3 py-2">{cfg ? `${layoutLabel(cfg.layout)}${cfg.ativo ? "" : " (inativo)"}` : "—"}</td>
                  <td className="px-3 py-2">{c.ativo ? "Ativa" : "Inativa"}</td>
                  <td className="px-2"><Button size="icon" variant="ghost" className="h-7 w-7" title={podeEditar ? "Editar" : "Ver"} onClick={() => abrir(c)}><Pencil className="h-3.5 w-3.5" /></Button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>{edit?.conta.id ? "Conta bancária" : "Nova conta bancária"}</DialogTitle></DialogHeader>
          {edit && (
            <Tabs defaultValue="conta">
              <TabsList><TabsTrigger value="conta">Conta</TabsTrigger><TabsTrigger value="cobranca">Cobrança / Boleto</TabsTrigger></TabsList>
              <TabsContent value="conta" className="space-y-2 pt-2">
                <F label="Nome da conta"><Input className="h-9 text-xs" disabled={ro} value={edit.conta.nome} onChange={(e) => setConta("nome", e.target.value)} placeholder="Ex.: Santander Matriz" /></F>
                <F label="Empresa">
                  <Select disabled={ro} value={edit.conta.empresa_id} onValueChange={(v) => setConta("empresa_id", v)}>
                    <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="Selecione" /></SelectTrigger>
                    <SelectContent>{(empQ.data ?? []).map((e: any) => <SelectItem key={e.id} value={e.id}>{empLabel(e)}</SelectItem>)}</SelectContent>
                  </Select>
                </F>
                <F label="Código do banco"><Input className="h-9 text-xs" disabled={ro} value={edit.conta.banco_codigo} onChange={(e) => setConta("banco_codigo", e.target.value.replace(/\D/g, "").slice(0, 3))} placeholder="033" /></F>
                <F label="Banco"><Input className="h-9 text-xs" disabled={ro} value={edit.conta.banco} onChange={(e) => setConta("banco", e.target.value)} placeholder="Santander" /></F>
                <F label="Agência"><Input className="h-9 text-xs" disabled={ro} value={edit.conta.agencia} onChange={(e) => setConta("agencia", e.target.value)} /></F>
                <F label="Dígito da agência"><Input className="h-9 text-xs" disabled={ro} value={edit.conta.agencia_dv} onChange={(e) => setConta("agencia_dv", e.target.value.slice(0, 1))} /></F>
                <F label="Conta"><Input className="h-9 text-xs" disabled={ro} value={edit.conta.conta} onChange={(e) => setConta("conta", e.target.value)} /></F>
                <F label={edit.conta.banco_codigo === "033" ? "Dígitos da conta" : "Dígito da conta"}><Input className="h-9 text-xs" disabled={ro} value={edit.conta.conta_dv} onChange={(e) => setConta("conta_dv", e.target.value.replace(/\D/g, "").slice(0, edit.conta.banco_codigo === "033" ? 2 : 1))} /></F>
                <div className="flex items-center gap-2 pt-1"><Switch disabled={ro} checked={edit.conta.ativo} onCheckedChange={(v) => setConta("ativo", v)} /><span className="text-xs">Conta ativa</span></div>
              </TabsContent>
              <TabsContent value="cobranca" className="space-y-2 pt-2">
                <div className="flex items-center gap-2"><Switch disabled={ro || !!edit.cfg.id} checked={edit.temCobranca} onCheckedChange={(v) => setEdit((p) => p && { ...p, temCobranca: v })} /><span className="text-xs">Esta conta emite boletos</span></div>
                {edit.temCobranca && (
                  <div className="space-y-2">
                    <F label="Layout do arquivo remessa">
                      <Select disabled={ro} value={edit.cfg.layout} onValueChange={(v) => setCfg("layout", v)}>
                        <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="Selecione o layout combinado com o banco" /></SelectTrigger>
                        <SelectContent>
                          {LAYOUTS_BOLETO.map((l) => (
                            <SelectItem key={l.id} value={l.id} disabled={!l.disponivel || !liberados.includes(l.id)}>
                              {l.label}{l.disponivel && !liberados.includes(l.id) ? " — não liberado" : ""}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </F>
                    {(() => { const emp: any = (empQ.data ?? []).find((x: any) => x.id === edit.conta.empresa_id); return (<>
                    <F label="Beneficiário (da empresa da conta)"><Input className="h-9 text-xs bg-muted" readOnly disabled value={emp?.razao_social ?? "Escolha a empresa na aba Conta"} /></F>
                    <F label="CNPJ do beneficiário (da empresa da conta)"><Input className="h-9 text-xs bg-muted" readOnly disabled value={emp ? fmtCnpj(emp.cnpj) : ""} /></F>
                    </>); })()}
                    <F label="Código do beneficiário"><Input className="h-9 text-xs" disabled={ro} value={edit.cfg.codigo_beneficiario} onChange={(e) => setCfg("codigo_beneficiario", e.target.value)} /></F>
                    {String(edit.cfg.layout).startsWith("santander") && (
                      <F label="Código de transmissão"><Input className="h-9 text-xs" disabled={ro} value={edit.cfg.codigo_transmissao ?? ""} onChange={(e) => setCfg("codigo_transmissao", e.target.value)} placeholder="20 dígitos informados pelo banco" /></F>
                    )}
                    <F label="Carteira"><Input className="h-9 text-xs" disabled={ro} value={edit.cfg.carteira} onChange={(e) => setCfg("carteira", e.target.value)} placeholder={String(edit.cfg.layout).startsWith("santander") ? "101" : "1"} /></F>
                    <F label={String(edit.cfg.layout).startsWith("santander") ? "Código da carteira no arquivo" : "Modalidade"}><Input className="h-9 text-xs" disabled={ro} value={edit.cfg.modalidade} onChange={(e) => setCfg("modalidade", e.target.value)} placeholder={String(edit.cfg.layout).startsWith("santander") ? "5" : "01"} /></F>
                    <F label="Espécie"><Input className="h-9 text-xs" disabled={ro} value={edit.cfg.especie_titulo} onChange={(e) => setCfg("especie_titulo", e.target.value)} /></F>
                    <F label="Aceite"><Input className="h-9 text-xs" disabled={ro} value={edit.cfg.aceite} onChange={(e) => setCfg("aceite", e.target.value.toUpperCase().slice(0, 1))} /></F>
                    <F label="Juros ao mês (%)"><Input type="number" step="0.01" className="h-9 text-xs" disabled={ro} value={edit.cfg.juros_percentual} onChange={(e) => setCfg("juros_percentual", e.target.value)} /></F>
                    <F label="Multa (%)"><Input type="number" step="0.01" className="h-9 text-xs" disabled={ro} value={edit.cfg.multa_percentual} onChange={(e) => setCfg("multa_percentual", e.target.value)} /></F>
                    <F label="Protesto (dias, 0 = não)"><Input type="number" className="h-9 text-xs" disabled={ro} value={edit.cfg.protesto_dias} onChange={(e) => setCfg("protesto_dias", e.target.value)} /></F>
                    <div className="rounded-md bg-muted/50 px-3 py-2 text-[11px] text-muted-foreground">
                      {edit.cfg.id
                        ? <>Último nosso número: <b>{edit.cfg.ultimo_nosso_numero}</b> · Última remessa: <b>{edit.cfg.ultimo_nsa}</b>. A numeração é ajustada somente pelo SuperAdmin.</>
                        : <>A numeração começa do zero; se a conta já emitia boletos em outro sistema, peça ao SuperAdmin para ajustar o último nosso número e a última remessa.</>}
                    </div>
                    <div className="flex items-center gap-2"><Switch disabled={ro} checked={!!edit.cfg.ativo} onCheckedChange={(v) => setCfg("ativo", v)} /><span className="text-xs">Cobrança ativa</span></div>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          )}
          <DialogFooter>
            <Button variant="outline" className="h-10" onClick={() => setEdit(null)}>{ro ? "Fechar" : "Cancelar"}</Button>
            {!ro && <Button className="h-10" disabled={salvar.isPending} onClick={() => salvar.mutate()}>{salvar.isPending && <Loader2 className="h-4 w-4 animate-spin mr-1" />}Salvar</Button>}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
