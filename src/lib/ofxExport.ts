export interface OfxTx { externalId: string; data: string; descricao: string; valor: number; tipo: "entrada" | "saida" }

const esc = (s: string) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").slice(0, 255);
const d8 = (iso: string) => iso.replace(/-/g, "").slice(0, 8);

/** Gera extrato OFX 1.0.2 (SGML) de conta corrente a partir de uma consulta Open Finance. */
export function buildOfx(opts: { bankName: string; account: string; from: string; to: string; transactions: OfxTx[] }): string {
  const txs = [...opts.transactions].sort((a, b) => a.data.localeCompare(b.data));
  const lines = txs.map((t) => {
    const amt = (t.tipo === "saida" ? -Math.abs(t.valor) : Math.abs(t.valor)).toFixed(2);
    return `<STMTTRN>\n<TRNTYPE>${t.tipo === "saida" ? "DEBIT" : "CREDIT"}\n<DTPOSTED>${d8(t.data)}120000[-3:BRT]\n<TRNAMT>${amt}\n<FITID>${esc(t.externalId)}\n<MEMO>${esc(t.descricao)}\n</STMTTRN>`;
  });
  const saldo = txs.reduce((s, t) => s + (t.tipo === "saida" ? -Math.abs(t.valor) : Math.abs(t.valor)), 0);
  return [
    "OFXHEADER:100", "DATA:OFXSGML", "VERSION:102", "SECURITY:NONE", "ENCODING:USASCII", "CHARSET:1252", "COMPRESSION:NONE", "OLDFILEUID:NONE", "NEWFILEUID:NONE", "",
    "<OFX>", "<SIGNONMSGSRSV1><SONRS><STATUS><CODE>0<SEVERITY>INFO</STATUS><LANGUAGE>POR</SONRS></SIGNONMSGSRSV1>",
    "<BANKMSGSRSV1><STMTTRNRS><TRNUID>1<STATUS><CODE>0<SEVERITY>INFO</STATUS><STMTRS><CURDEF>BRL",
    `<BANKACCTFROM><BANKID>${esc(opts.bankName)}<ACCTID>${esc(opts.account || "0")}<ACCTTYPE>CHECKING</BANKACCTFROM>`,
    `<BANKTRANLIST><DTSTART>${d8(opts.from)}<DTEND>${d8(opts.to)}`,
    ...lines,
    "</BANKTRANLIST>", `<LEDGERBAL><BALAMT>${saldo.toFixed(2)}<DTASOF>${d8(opts.to)}</LEDGERBAL>`,
    "</STMTRS></STMTTRNRS></BANKMSGSRSV1>", "</OFX>", "",
  ].join("\r\n");
}
