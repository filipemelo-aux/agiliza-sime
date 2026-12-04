import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/lib/notice";
import { useConfirmDialog } from "@/hooks/useConfirmDialog";
import { LAYOUTS_BOLETO, layoutLabel } from "@/lib/boleto/layouts";

type Cfg = { id: string; nome: string; layout: string; agencia: string; conta: string; ultimo_nosso_numero: number; ultimo_nsa: number; ativo: boolean };

/** SuperAdmin: libera layouts de remessa para a empresa e ajusta a numeração inicial das contas de cobrança. */
export function BillingLayoutsDialog({ tenant, onOpenChange }: { tenant: { id: string; razao_social: string } | null; onOpenChange: (o: boolean) => void }) {
  const [layouts, setLayouts] = useState<string[]>([]);
  const [cfgs, setCfgs] = useState<Cfg[]>([]);
  const [orig, setOrig] = useState<Cfg[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const { confirm, ConfirmDialog } = useConfirmDialog() as any;

  useEffect(() => {
    if (!tenant) return;
    setLoading(true);
    supabase.functions.invoke("superadmin-tenants", { body: { action: "billing_get", tenant_id: tenant.id } }).then(({ data, error }) => {
      setLoading(false);
      if (error || data?.error) return toast.error(data?.error || "Não foi possível carregar a cobrança.");
      setLayouts(data.layouts ?? []); setCfgs(data.configs ?? []); setOrig(data.configs ?? []);
    });
  }, [tenant]);

  const salvar = async () => {
    const mudou = cfgs.filter((c) => { const o = orig.find((x) => x.id === c.id); return o && (o.ultimo_nosso_numero !== c.ultimo_nosso_numero || o.ultimo_nsa !== c.ultimo_nsa); });
    if (mudou.length && !(await confirm({ title: "Alterar numeração", description: "Numeração errada faz o banco recusar ou duplicar boletos. Confirma a alteração?" }))) return;
    setSaving(true);
    const { data, error } = await supabase.functions.invoke("superadmin-tenants", {
      body: { action: "billing_save", tenant_id: tenant!.id, layouts, numeracao: mudou.map((c) => ({ id: c.id, ultimo_nosso_numero: Number(c.ultimo_nosso_numero), ultimo_nsa: Number(c.ultimo_nsa) })) },
    });
    setSaving(false);
    if (error || data?.error) return toast.error(data?.error || "Não foi possível salvar.");
    toast.success("Cobrança atualizada.");
    onOpenChange(false);
  };

  return (
    <Dialog open={!!tenant} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader><DialogTitle>Boletos — {tenant?.razao_social}</DialogTitle></DialogHeader>
        {loading ? <div className="py-8 text-center"><Loader2 className="h-5 w-5 animate-spin inline" /></div> : (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold">Layouts de remessa liberados</p>
              {LAYOUTS_BOLETO.map((l) => (
                <label key={l.id} className="flex items-center gap-2 text-xs">
                  <Checkbox disabled={!l.disponivel} checked={layouts.includes(l.id)}
                    onCheckedChange={(v) => setLayouts((p) => v ? [...p, l.id] : p.filter((x) => x !== l.id))} />
                  {l.label}
                </label>
              ))}
            </div>
            <div className="space-y-1.5">
              <p className="text-xs font-semibold">Numeração das contas de cobrança</p>
              {!cfgs.length && <p className="text-xs text-muted-foreground">A empresa ainda não configurou nenhuma conta para boletos.</p>}
              {cfgs.map((c) => (
                <div key={c.id} className="grid grid-cols-6 items-end gap-2 rounded-md border p-2">
                  <div className="col-span-2 text-xs"><div className="font-medium">{c.nome}</div><div className="text-muted-foreground">{layoutLabel(c.layout)}</div></div>
                  <div className="col-span-2"><p className="text-[11px] text-muted-foreground">Último nosso número</p>
                    <Input type="number" className="h-8 text-xs" value={c.ultimo_nosso_numero} onChange={(e) => setCfgs((p) => p.map((x) => x.id === c.id ? { ...x, ultimo_nosso_numero: Number(e.target.value) } : x))} /></div>
                  <div className="col-span-2"><p className="text-[11px] text-muted-foreground">Última remessa</p>
                    <Input type="number" className="h-8 text-xs" value={c.ultimo_nsa} onChange={(e) => setCfgs((p) => p.map((x) => x.id === c.id ? { ...x, ultimo_nsa: Number(e.target.value) } : x))} /></div>
                </div>
              ))}
            </div>
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" className="h-10" onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button className="h-10" disabled={saving || loading} onClick={salvar}>{saving && <Loader2 className="h-4 w-4 animate-spin mr-1" />}Salvar</Button>
        </DialogFooter>
        {ConfirmDialog}
      </DialogContent>
    </Dialog>
  );
}
