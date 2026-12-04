// Remessa CNAB 400 do Santander (banco 033), layout de cobrança padrão.
// As posições e o nome do arquivo reproduzem a remessa Santander0707.rem do sistema anterior.
import { alfa, num, validarTitulo, emissaoTitulo, type CobrancaConfig, type TituloRemessa } from "./cnab240Sicoob";
import { dvBarras, fatorVencimento } from "./boletoSicoob";

export interface CobrancaConfigSantander extends CobrancaConfig {
  codigo_transmissao: string;
}

const digits = (v: unknown) => String(v ?? "").replace(/\D/g, "");
const zeros = (n: number) => "0".repeat(n);
const blank = (n: number) => " ".repeat(n);
const cents = (v: number, len: number) => num(Math.round(v * 100), len);
const dmy = (iso: string) => { const [y, m, d] = iso.slice(0, 10).split("-"); return `${d}${m}${y.slice(2)}`; };

/** DV do nosso número Santander: módulo 11, pesos 2..9 da direita para a esquerda. */
export function dvNossoNumeroSantander(nossoNumero: number) {
  const s = num(nossoNumero, 12);
  let t = 0, p = 2;
  for (let i = s.length - 1; i >= 0; i--) { t += Number(s[i]) * p; p = p === 9 ? 2 : p + 1; }
  const r = t % 11;
  return r <= 1 ? 0 : 11 - r;
}

/** Nosso número exibido no boleto Santander: 12 posições, espaço e DV. */
export function nossoNumeroSantander(nossoNumero: number, dv: number) {
  return `${num(nossoNumero, 12)} ${dv}`;
}

function check(line: string, label: string) {
  if (line.length !== 400) throw new Error(`Linha ${label} com ${line.length} posições (esperado 400)`);
  return line;
}

export function gerarRemessaSantander400(cfg: CobrancaConfigSantander, titulos: TituloRemessa[], geradoEm: Date = new Date()): string {
  if (digits(cfg.codigo_transmissao).length !== 20) throw new Error("O código de transmissão do Santander deve ter 20 dígitos.");
  const p2 = (n: number) => String(n).padStart(2, "0");
  const hoje = `${p2(geradoEm.getDate())}${p2(geradoEm.getMonth() + 1)}${String(geradoEm.getFullYear()).slice(2)}`;
  const cnpj = digits(cfg.beneficiario_cnpj);
  const transm = num(cfg.codigo_transmissao, 20);
  const contaCompl = num(digits(cfg.conta) + digits(cfg.conta_dv), 2);
  const lines: string[] = [];
  let seq = 0;
  const s = () => num(++seq, 6);

  lines.push(check("01REMESSA01" + alfa("COBRANCA", 15) + transm + alfa(cfg.beneficiario_nome, 30) + "033" +
    alfa("SANTANDER", 15) + hoje + zeros(16) + blank(275) + "000" + s(), "header"));

  let total = 0;
  for (const t of titulos) {
    const erros = validarTitulo(t);
    if (erros.length) throw new Error(`Documento ${t.numeroDocumento}: falta ${erros.join(", ")}`);
    total += Math.round(t.valor * 100);
    const multa = Number(cfg.multa_percentual) > 0;
    // O sistema anterior converte os juros mensais para 4 casas decimais ao dia (4% → 0,1333%) antes de calcular.
    const moraPercentualDia = Math.round(Number(cfg.juros_percentual) * 10000 / 30) / 10000;
    const moraDia = Number(cfg.juros_percentual) > 0 ? t.valor * moraPercentualDia / 100 : 0;
    const protesta = Number(cfg.protesto_dias) > 0;
    const doc = digits(t.pagador.documento);
    const p = t.pagador;
    lines.push(check(
      "1" + (cnpj.length === 11 ? "01" : "02") + num(cnpj, 14) + transm + alfa(t.usoEmpresa, 25) +
      num(t.nossoNumero, 7) + String(t.nossoNumeroDv) + zeros(6) + " " +
      (multa ? "4" : "0") + cents(Number(cfg.multa_percentual), 4) + "00" + zeros(13) + blank(4) + zeros(6) +
      num(cfg.modalidade || "5", 1) + "01" + alfa(`${t.numeroDocumento}${t.parcela > 1 ? "/" + t.parcela : ""}`, 10) +
      dmy(t.vencimento) + cents(t.valor, 13) + "033" + zeros(5) + num(cfg.especie_titulo || "01", 2) + alfa(cfg.aceite || "N", 1) +
      dmy(emissaoTitulo(t.emissao, geradoEm)) + (protesta ? "06" : "00") + "00" + cents(moraDia, 13) +
      zeros(6) + zeros(13) + zeros(13) + zeros(13) +
      (doc.length === 11 ? "01" : "02") + num(doc, 14) + alfa(p.nome, 40) + alfa(p.endereco, 40) + alfa(p.bairro, 12) +
      num(p.cep, 8) + alfa(p.cidade, 15) + alfa(p.uf, 2) + blank(30) + " " + "I" + contaCompl + blank(6) +
      (protesta ? num(cfg.protesto_dias, 2) : "00") + " " + s(),
      "detalhe"));
  }
  lines.push(check("9" + num(titulos.length + 2, 6) + num(total, 13) + zeros(374) + s(), "trailer"));
  return lines.join("\r\n") + "\r\n";
}

/** O sistema anterior nomeia a remessa pela data, sem acrescentar o NSA. */
export function nomeArquivoSantander(geradoEm: Date, _nsa?: number) {
  const p2 = (n: number) => String(n).padStart(2, "0");
  return `Santander${p2(geradoEm.getDate())}${p2(geradoEm.getMonth() + 1)}.rem`;
}

/** Campo livre Santander: 9 + código do beneficiário(7) + nosso número com DV(13) + IOS(0) + carteira(3). */
export function campoLivreSantander(codigoBeneficiario: string, nossoNumero: number, dv: number, carteira: string) {
  return "9" + num(codigoBeneficiario, 7) + num(String(nossoNumero) + String(dv), 13) + "0" + num(carteira || "101", 3);
}

export function codigoBarrasSantander(b: { codigoBeneficiario: string; nossoNumero: number; dv: number; carteira: string; vencimento: string; valor: number }) {
  const sem = "0339" + fatorVencimento(b.vencimento) + num(Math.round(b.valor * 100), 10) +
    campoLivreSantander(b.codigoBeneficiario, b.nossoNumero, b.dv, b.carteira);
  return sem.slice(0, 4) + dvBarras(sem) + sem.slice(4);
}
