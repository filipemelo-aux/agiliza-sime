import { describe, expect, it } from "vitest";
import { campoLivreSantander, dvNossoNumeroSantander, gerarRemessaSantander400, type CobrancaConfigSantander } from "./cnab400Santander";

const cfg: CobrancaConfigSantander = {
  banco_codigo: "033", banco_nome: "SANTANDER", beneficiario_nome: "SIME TRANSPORTE LTDA",
  beneficiario_cnpj: "23662751000179", agencia: "1234", agencia_dv: "", conta: "13000123", conta_dv: "4",
  codigo_beneficiario: "1234567", codigo_transmissao: "12340123456701300012", carteira: "101", modalidade: "5",
  especie_titulo: "01", aceite: "N", juros_codigo: "1", juros_percentual: 3, multa_codigo: "2", multa_percentual: 2,
  protesto_codigo: "1", protesto_dias: 7, baixa_codigo: "0", baixa_dias: null,
};
const titulo = {
  nossoNumero: 1, nossoNumeroDv: dvNossoNumeroSantander(1), parcela: 1, numeroDocumento: "10581", usoEmpresa: "10581",
  vencimento: "2026-12-20", emissao: "2026-12-04", valor: 3000,
  pagador: { documento: "05050995000119", nome: "SAL BOM LTDA", endereco: "ROD BR 158, S/N", bairro: "INDUSTRIAL",
    cep: "68550970", cidade: "REDENÇÃO", uf: "PA" },
};

describe("remessa CNAB 400 Santander", () => {
  it("DV do nosso número usa módulo 11 com pesos 2 a 9", () => {
    expect(dvNossoNumeroSantander(1)).toBe(9); // 1×2 = 2 → 11-2
    expect(dvNossoNumeroSantander(10)).toBe(8); // 1×3 = 3 → 11-3
  });

  it("gera linhas de 400 posições com campos nas posições do layout", () => {
    const out = gerarRemessaSantander400(cfg, [titulo], new Date(2026, 11, 4, 10));
    const l = out.split("\r\n").filter(Boolean);
    expect(l).toHaveLength(3);
    l.forEach((x) => expect(x.length).toBe(400));
    const d = l[1];
    expect(d.slice(62, 70)).toBe("00000019"); // nosso número + DV
    expect(d.slice(120, 126)).toBe("201226"); // vencimento
    expect(d.slice(126, 139)).toBe("0000000300000"); // valor
    expect(d.slice(156, 158)).toBe("06"); // instrução de protesto
    expect(d.slice(391, 393)).toBe("07"); // dias de protesto
    expect(l[2].slice(1, 7)).toBe("000003");
    expect(l[2].slice(394)).toBe("000003");
  });

  it("campo livre tem 25 dígitos", () => {
    expect(campoLivreSantander("1234567", 1, 9, "101")).toBe("9123456700000000000190101");
  });
});
