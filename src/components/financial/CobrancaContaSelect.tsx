import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { layoutLabel } from "@/lib/boleto/layouts";

/** Escolha da conta de cobrança do boleto; some quando só existe uma conta ativa. */
export function CobrancaContaSelect({ value, onChange }: { value: string | null; onChange: (id: string | null) => void }) {
  const q = useQuery({
    queryKey: ["cobranca_configs", "ativas"],
    queryFn: async () => {
      const { data, error } = await supabase.from("cobranca_configs").select("id, nome, layout").eq("ativo", true).order("nome");
      if (error) throw error;
      return data ?? [];
    },
  });
  const opts = q.data ?? [];
  useEffect(() => {
    if (opts.length === 1 && value !== opts[0].id) onChange(opts[0].id);
  }, [opts, value, onChange]);
  if (opts.length < 2) return null;
  return (
    <div className="mt-2">
      <Label className="text-xs">Conta de cobrança</Label>
      <Select value={value ?? ""} onValueChange={onChange}>
        <SelectTrigger className="h-9"><SelectValue placeholder="Selecione a conta do boleto" /></SelectTrigger>
        <SelectContent>{opts.map((o) => <SelectItem key={o.id} value={o.id}>{o.nome} — {layoutLabel(o.layout)}</SelectItem>)}</SelectContent>
      </Select>
    </div>
  );
}
