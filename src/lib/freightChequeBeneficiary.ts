export interface ChequeBeneficiary {
  role: "proprietario" | "motorista";
  id: string | null;
  name: string;
  document?: string | null;
}

/** Prefer registry IDs/documents; names only identify legacy snapshots without both. */
export function freightChequeBeneficiaries(
  owner: Omit<ChequeBeneficiary, "role">,
  driver: Omit<ChequeBeneficiary, "role">,
): ChequeBeneficiary[] {
  const options: ChequeBeneficiary[] = [];
  if (driver.name.trim()) options.push({ ...driver, name: driver.name.trim(), role: "motorista" });
  if (!owner.name.trim()) return options;
  const ownerDoc = (owner.document || "").replace(/\D/g, "");
  const driverDoc = (driver.document || "").replace(/\D/g, "");
  const samePerson = owner.id && driver.id && owner.id === driver.id
    || ownerDoc && driverDoc && ownerDoc === driverDoc
    || !(owner.id && driver.id) && !(ownerDoc && driverDoc)
      && owner.name.trim().toLocaleLowerCase("pt-BR") === driver.name.trim().toLocaleLowerCase("pt-BR");
  if (samePerson && options[0]) options[0].id = driver.id || owner.id;
  if (!samePerson) options.push({ ...owner, name: owner.name.trim(), role: "proprietario" });
  return options;
}