import { supabase } from "@/integrations/supabase/client";

export interface LatestKm {
  km: number;
  data: string | null;
  origem: "abastecimento" | "manutencao";
  media?: { anterior: { km: number; data: string }; posterior: { km: number; data: string } };
  semPar?: "anterior" | "posterior";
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

type FuelRow = { km_atual: number | string | null; data_abastecimento: string | null };

/** Leitura exata no mesmo dia; nos demais, média aritmética entre anterior e posterior. */
export function pickNearestFueling(before: FuelRow | null, after: FuelRow | null, refDate: string): LatestKm | null {
  const ok = (r: FuelRow | null) => (r && Number(r.km_atual) > 0 && r.data_abastecimento ? r : null);
  const b = ok(before), a = ok(after);
  const sameDay = [b, a].find(r => r?.data_abastecimento?.slice(0, 10) === refDate.slice(0, 10));
  if (sameDay) return { km: Number(sameDay.km_atual), data: sameDay.data_abastecimento, origem: "abastecimento" };
  if (b && a) return {
    km: Math.round((Number(b.km_atual) + Number(a.km_atual)) / 2),
    data: refDate.slice(0, 10), origem: "abastecimento",
    media: {
      anterior: { km: Number(b.km_atual), data: b.data_abastecimento! },
      posterior: { km: Number(a.km_atual), data: a.data_abastecimento! },
    },
  };
  const chosen = b || a;
  return chosen ? { km: Number(chosen.km_atual), data: chosen.data_abastecimento, origem: "abastecimento", semPar: b ? "posterior" : "anterior" } : null;
}

/** KM na data: leitura do mesmo dia ou média entre os abastecimentos que cercam a data. */
export async function getVehicleKmAtDate(veiculoId: string, refDate: string, excludeExpenseId?: string | null): Promise<LatestKm | null> {
  const day = refDate.slice(0, 10);
  const base = () => supabase.from("fuelings").select("km_atual, data_abastecimento")
    .eq("veiculo_id", veiculoId).gt("km_atual", 0).is("deleted_at", null);
  const [before, after] = await Promise.all([
    base().lt("data_abastecimento", day).order("data_abastecimento", { ascending: false }).order("km_atual", { ascending: false }).limit(1).maybeSingle(),
    base().gt("data_abastecimento", `${day}T23:59:59`).order("data_abastecimento", { ascending: true }).order("km_atual", { ascending: true }).limit(1).maybeSingle(),
  ]);
  if (before.error) throw before.error;
  if (after.error) throw after.error;
  const near = pickNearestFueling(before.data as any, after.data as any, day);
  if (near) return near;
  const { data: m, error } = await supabase.from("expenses").select("km_atual, data_emissao")
    .eq("veiculo_id", veiculoId).gt("km_atual", 0).is("deleted_at", null)
    .lt("data_emissao", day)
    .neq("id", excludeExpenseId || "00000000-0000-0000-0000-000000000000")
    .order("data_emissao", { ascending: false }).order("km_atual", { ascending: false }).limit(1).maybeSingle();
  if (error) throw error;
  return pickLatestKm(null, m as any);
}

/** Piso do KM na data informada: último abastecimento de data anterior; sem abastecimento, última manutenção de data anterior.
 * Leituras do mesmo dia não têm ordem conhecida e não bloqueiam.
 * Leituras posteriores à data nunca bloqueiam um lançamento retroativo. */
export function pickKmFloor(fueling: FuelRow | null, maintenance: { km_atual: number | string | null; data_emissao: string | null } | null): LatestKm | null {
  return pickLatestKm(fueling, null) || pickLatestKm(null, maintenance);
}

export async function getVehicleKmFloorAtDate(veiculoId: string, refDate?: string | null, excludeExpenseId?: string | null): Promise<LatestKm | null> {
  const day = (refDate || new Date().toISOString()).slice(0, 10);
  const { data: f } = await supabase.from("fuelings").select("km_atual, data_abastecimento")
    .eq("veiculo_id", veiculoId).gt("km_atual", 0).is("deleted_at", null)
    .lt("data_abastecimento", day)
    .order("data_abastecimento", { ascending: false }).order("km_atual", { ascending: false }).limit(1).maybeSingle();
  if (f) return pickKmFloor(f as any, null);
  const { data: m } = await supabase.from("expenses").select("km_atual, data_emissao")
    .eq("veiculo_id", veiculoId).gt("km_atual", 0).is("deleted_at", null)
    .lt("data_emissao", day)
    .neq("id", excludeExpenseId || "00000000-0000-0000-0000-000000000000")
    .order("data_emissao", { ascending: false }).order("km_atual", { ascending: false }).limit(1).maybeSingle();
  return pickKmFloor(null, m as any);
}

export function kmFloorMessage(k: LatestKm): string {
  return `KM não pode ser menor que o registrado antes da data — ${describeLatestKm(k)}`;
}

export function describeLatestKm(k: LatestKm): string {
  if (k.media) {
    const { anterior, posterior } = k.media;
    const reading = (r: { km: number; data: string }) => `${r.km.toLocaleString("pt-BR")} km (${r.data.slice(0, 10).split("-").reverse().join("/")})`;
    return `${k.km.toLocaleString("pt-BR")} km — estimado pela média entre abastecimentos: ${reading(anterior)} e ${reading(posterior)}; arredondado para KM inteiro`;
  }
  const d = k.data ? k.data.slice(0, 10).split("-").reverse().join("/") : "";
  return `${k.km.toLocaleString("pt-BR")} km — ${k.origem === "abastecimento" ? "abastecimento" : "registro de manutenção"}${d ? ` (${d})` : ""}${k.semPar ? `; sem abastecimento ${k.semPar} para calcular a média` : ""}`;
}
