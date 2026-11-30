import { supabase } from "@/integrations/supabase/client";

export interface LatestKm {
  km: number;
  data: string | null;
  origem: "abastecimento" | "manutencao";
}

/** Escolhe a leitura mais recente: abastecimento tem prioridade; manutenção só vale se tiver KM maior. */
export function pickLatestKm(
  fueling: { km_atual: number | string | null; data_abastecimento: string | null } | null,
  maintenance: { km_atual: number | string | null; data_emissao: string | null } | null,
): LatestKm | null {
  const f = fueling && Number(fueling.km_atual) > 0 ? { km: Number(fueling.km_atual), data: fueling.data_abastecimento, origem: "abastecimento" as const } : null;
  const m = maintenance && Number(maintenance.km_atual) > 0 ? { km: Number(maintenance.km_atual), data: maintenance.data_emissao, origem: "manutencao" as const } : null;
  if (f && m) return m.km > f.km ? m : f;
  return f || m;
}

/** Último KM conhecido do veículo: odômetro do abastecimento mais recente, com fallback para manutenções. */
export async function getVehicleLatestKm(veiculoId: string, excludeExpenseId?: string | null): Promise<LatestKm | null> {
  const [fuel, maint] = await Promise.all([
    supabase.from("fuelings").select("km_atual, data_abastecimento")
      .eq("veiculo_id", veiculoId).not("km_atual", "is", null).is("deleted_at", null)
      .order("data_abastecimento", { ascending: false }).order("km_atual", { ascending: false })
      .limit(1).maybeSingle(),
    supabase.from("expenses").select("km_atual, data_emissao")
      .eq("veiculo_id", veiculoId).not("km_atual", "is", null).is("deleted_at", null)
      .neq("id", excludeExpenseId || "00000000-0000-0000-0000-000000000000")
      .order("km_atual", { ascending: false }).limit(1).maybeSingle(),
  ]);
  return pickLatestKm(fuel.data as any, maint.data as any);
}

export function describeLatestKm(k: LatestKm): string {
  const d = k.data ? k.data.slice(0, 10).split("-").reverse().join("/") : "";
  return `${k.km.toLocaleString("pt-BR")} km — último ${k.origem === "abastecimento" ? "abastecimento" : "registro de manutenção"}${d ? ` (${d})` : ""}`;
}
