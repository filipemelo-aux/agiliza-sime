// Vale-pedágio do MDF-e: origem (TAG da empresa ou cliente embarcador) e validações exigidas pela SEFAZ/ANTT.
export type OrigemVP = "tag_empresa" | "embarcador";
export type ValePedagio = {
  origem?: OrigemVP; pago_por: string; dispositivo: string; fornecedor_nome: string; fornecedor_cnpj: string;
  pagador_documento?: string; comprovante: string; valor: string;
};

export const OPERADORAS_VP = ["Sem Parar", "ConectCar", "Veloe", "Move Mais", "Taggy", "Repom", "PagBem", "Ticket Log", "Outra"];

const digits = (v: unknown) => String(v ?? "").replace(/\D/g, "");

export function cnpjValido(v: string): boolean {
  const c = digits(v);
  if (c.length !== 14 || /^(\d)\1+$/.test(c)) return false;
  const dv = (n: number) => { let s = 0, p = n - 7; for (let i = 0; i < n; i++) { s += Number(c[i]) * p--; if (p < 2) p = 9; } const r = s % 11; return r < 2 ? 0 : 11 - r; };
  return dv(12) === Number(c[12]) && dv(13) === Number(c[13]);
}
export function cpfValido(v: string): boolean {
  const c = digits(v);
  if (c.length !== 11 || /^(\d)\1+$/.test(c)) return false;
  const dv = (n: number) => { let s = 0; for (let i = 0; i < n; i++) s += Number(c[i]) * (n + 1 - i); const r = (s * 10) % 11; return r === 10 ? 0 : r; };
  return dv(9) === Number(c[9]) && dv(10) === Number(c[10]);
}
export const valorVP = (v: string) => Number(String(v ?? "").replace(/\./g, "").replace(",", ".")) || 0;

export function novoValePedagio(origem: OrigemVP = "tag_empresa"): ValePedagio {
  return { origem, pago_por: origem === "embarcador" ? "contratante" : "emitente", dispositivo: origem === "tag_empresa" ? "tag" : "", fornecedor_nome: "", fornecedor_cnpj: "", pagador_documento: "", comprovante: "", valor: "" };
}

/** Retorna as pendências de cada vale-pedágio (vazio = ok). */
export function validarValesPedagio(vales: ValePedagio[], cnpjEmitente: string): string[] {
  const erros: string[] = [];
  vales.forEach((v, i) => {
    const n = vales.length > 1 ? ` (vale ${i + 1})` : "";
    const origem = v.origem || (v.pago_por === "contratante" ? "embarcador" : "tag_empresa");
    if (!v.dispositivo) erros.push(`dispositivo do vale-pedágio${n}`);
    if (!cnpjValido(v.fornecedor_cnpj)) erros.push(`CNPJ válido da operadora do vale-pedágio${n}`);
    if (!digits(v.comprovante)) erros.push(`número do comprovante de compra do vale-pedágio${n}`);
    if (valorVP(v.valor) <= 0) erros.push(`valor do vale-pedágio${n}`);
    if (origem === "embarcador") {
      const d = digits(v.pagador_documento);
      if (!(cnpjValido(d) || cpfValido(d))) erros.push(`CPF/CNPJ do cliente embarcador que pagou o vale-pedágio${n}`);
      else if (d === digits(cnpjEmitente)) erros.push(`vale-pedágio${n} via embarcador não pode ter a própria empresa como pagadora`);
    }
  });
  return erros;
}
