import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { codigoBarrasSantander, campoLivreSantander, dvNossoNumeroSantander, gerarRemessaSantander400, nomeArquivoSantander, nossoNumeroSantander, type CobrancaConfigSantander } from "./cnab400Santander";
import { linhaDigitavel } from "./boletoSicoob";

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

const salBom = { documento: "05050995000119", nome: "SAL BOM LTDA", endereco: "ROD BR 158 S/N, 0", bairro: "LOTEAMENTO INDUSTRIAL", cep: "68550970", cidade: "REDENÇÃO", uf: "PA" };
const legacyCfg: CobrancaConfigSantander = {
  ...cfg, agencia: "2446", conta: "01300002", conta_dv: "64", codigo_beneficiario: "0105876",
  codigo_transmissao: "24460010587601300002", carteira: "101", modalidade: "5", especie_titulo: "06",
  juros_percentual: 4, multa_codigo: "4", multa_percentual: 0, protesto_codigo: "0", protesto_dias: 0,
};
const legacyTitulos = [
  { nossoNumero: 477, nossoNumeroDv: 4, parcela: 1, numeroDocumento: "8715", usoEmpresa: "8715", vencimento: "2026-07-08", emissao: "2026-06-22", valor: 7942.40, pagador: salBom },
  { nossoNumero: 478, nossoNumeroDv: 2, parcela: 1, numeroDocumento: "8717", usoEmpresa: "8717", vencimento: "2026-07-13", emissao: "2026-06-22", valor: 8134.40, pagador: salBom },
  { nossoNumero: 479, nossoNumeroDv: 0, parcela: 1, numeroDocumento: "8718", usoEmpresa: "8718", vencimento: "2026-07-13", emissao: "2026-06-25", valor: 5939.20, pagador: salBom },
  { nossoNumero: 476, nossoNumeroDv: 6, parcela: 1, numeroDocumento: "8719", usoEmpresa: "8719", vencimento: "2026-06-26", emissao: "2026-06-26", valor: 11747.20, pagador: salBom },
  { nossoNumero: 480, nossoNumeroDv: 4, parcela: 1, numeroDocumento: "8720", usoEmpresa: "8720", vencimento: "2026-07-13", emissao: "2026-07-02", valor: 7229.20,
    pagador: { documento: "03868448000110", nome: "LIBRA AGROINDUSTRIAL LTDA", endereco: "ROD PA-287 KM 96, S/N", bairro: "JARDIM ARIAN", cep: "68551971", cidade: "REDENÇÃO", uf: "PA" } },
];

describe("remessa CNAB 400 Santander", () => {
  it("DV do nosso número usa módulo 11 com pesos 2 a 9", () => {
    expect(dvNossoNumeroSantander(1)).toBe(9);
    expect(dvNossoNumeroSantander(10)).toBe(8);
    expect(dvNossoNumeroSantander(491)).toBe(0);
  });

  it("gera linhas de 400 posições com campos nas posições do layout", () => {
    const out = gerarRemessaSantander400(cfg, [titulo], new Date(2026, 11, 4, 10));
    const l = out.split("\r\n").filter(Boolean);
    expect(l).toHaveLength(3);
    l.forEach((x) => expect(x.length).toBe(400));
    const d = l[1];
    expect(d.slice(62, 70)).toBe("00000019");
    expect(d.slice(120, 126)).toBe("201226");
    expect(d.slice(126, 139)).toBe("0000000300000");
    expect(d.slice(156, 158)).toBe("06");
    expect(d.slice(391, 393)).toBe("07");
    expect(l[2].slice(1, 7)).toBe("000003");
    expect(l[2].slice(394)).toBe("000003");
  });

  it("reproduz a remessa Santander0707.rem caractere por caractere", () => {
    const esperado = readFileSync("src/lib/boleto/fixtures/Santander0707.rem", "latin1");
    const atual = gerarRemessaSantander400(legacyCfg, legacyTitulos, new Date(2026, 6, 7, 10));
    expect(atual).toBe(esperado);
  });

  it("exige os 20 dígitos do código de transmissão", () => {
    expect(() => gerarRemessaSantander400({ ...cfg, codigo_transmissao: "123" }, [titulo])).toThrow("20 dígitos");
  });

  it("mantém o nome SantanderDDMM.rem usado pelo sistema anterior", () => {
    expect(nomeArquivoSantander(new Date(2026, 6, 7, 10), 1)).toBe("Santander0707.rem");
  });

  it("campo livre tem 25 dígitos", () => {
    expect(campoLivreSantander("1234567", 1, 9, "101")).toBe("9123456700000000000190101");
  });

  it("reproduz o código de barras e a linha digitável do boleto 10582", () => {
    const barras = codigoBarrasSantander({ codigoBeneficiario: "0105876", nossoNumero: 491, dv: 0, carteira: "101", vencimento: "2026-10-27", valor: 6204.80 });
    expect(barras).toBe("03391161200006204809010587600000000049100101");
    expect(linhaDigitavel(barras)).toBe("03399.01050 87600.000001 00491.001012 1 16120000620480");
    expect(nossoNumeroSantander(491, 0)).toBe("000000000491 0");
  });
});
