import { unitCategory } from "@/lib/vehicleUnits";

export type VehicleGroupKey = "cavalos" | "utilitarios" | "implementos";
export const VEHICLE_GROUP_LABELS: Record<VehicleGroupKey, string> = {
  cavalos: "Cavalos",
  utilitarios: "Utilitários",
  implementos: "Implementos",
};

type V = { unit_category?: string | null; vehicle_type?: string | null };

/** Cavalos (tração e caminhões), utilitários (veículos leves) e implementos. */
export function vehicleGroup(v: V): VehicleGroupKey {
  const c = unitCategory(v);
  if (["semirreboque", "dolly", "reboque"].includes(c)) return "implementos";
  if (["utilitario", "passeio"].includes(c)) return "utilitarios";
  return "cavalos";
}

/** Agrupa na ordem Cavalos → Utilitários → Implementos, preservando a ordem interna. */
export function groupVehicles<T extends V>(list: T[]): { key: VehicleGroupKey; label: string; items: T[] }[] {
  return (["cavalos", "utilitarios", "implementos"] as VehicleGroupKey[])
    .map((key) => ({ key, label: VEHICLE_GROUP_LABELS[key], items: list.filter((v) => vehicleGroup(v) === key) }))
    .filter((g) => g.items.length > 0);
}
