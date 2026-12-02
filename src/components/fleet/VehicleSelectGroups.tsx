import type { ReactNode } from "react";
import { SelectGroup, SelectLabel, SelectSeparator } from "@/components/ui/select";
import { groupVehicles } from "@/lib/vehicleGroups";

interface Props<T> {
  vehicles: T[];
  render: (v: T) => ReactNode;
}

/** Opções de veículos em dropdown separadas por título: Cavalos, Utilitários, Implementos. */
export function VehicleSelectGroups<T extends object>({ vehicles, render }: Props<T>) {
  return (
    <>
      {groupVehicles(vehicles as (T & { unit_category?: string | null; vehicle_type?: string | null })[]).map((g, i) => (
        <SelectGroup key={g.key}>
          {i > 0 && <SelectSeparator />}
          <SelectLabel className="py-1 pl-2 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{g.label}</SelectLabel>
          {g.items.map(render)}
        </SelectGroup>
      ))}
    </>
  );
}

export default VehicleSelectGroups;
