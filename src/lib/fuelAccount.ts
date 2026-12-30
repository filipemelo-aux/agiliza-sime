// Fonte única de verdade: qual plano de contas cada tipo de combustível utiliza.
// Gasolina/Etanol => Frota Utilitários (2.1.2.01.01 Gasolina)
// Diesel/Diesel S10 => Frota Pesada (2.1.1.01.01 Diesel)
// Arla 32 => 2.1.1.01.02 Arla 32

export const FUEL_ACCOUNT_CODE: Record<string, string> = {
  gasolina: "2.1.2.01.01",
  etanol: "2.1.2.01.01",
  diesel: "2.1.1.01.01",
  diesel_s10: "2.1.1.01.01",
  arla32: "2.1.1.01.02",
};

export const DEFAULT_FUEL_ACCOUNT_CODE = "2.1.1.01.01";

/** Diesel em utilitário/passeio usa a conta própria de Frota Utilitários. */
export const LIGHT_DIESEL_ACCOUNT_CODE = "2.1.2.01.02";

export function fuelAccountCode(tipoCombustivel?: string | null, veiculoLeve = false): string {
  const code = FUEL_ACCOUNT_CODE[(tipoCombustivel || "").toLowerCase()] || DEFAULT_FUEL_ACCOUNT_CODE;
  return veiculoLeve && !code.startsWith("2.1.2.") ? LIGHT_DIESEL_ACCOUNT_CODE : code;
}
