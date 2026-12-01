import { printHeaderMarker } from "@/lib/printHeader";
import { toast } from "@/lib/notice";
import { format } from "date-fns";
import { formatCurrency } from "@/lib/masks";
import { formatDateBR } from "@/lib/date";
import { downloadHtmlAsPdf, titleFromHtml, openPrintWindow } from "@/lib/pdfDownload";

export const FUEL_LABELS: Record<string, string> = {
  diesel: "Diesel", diesel_s10: "Diesel S10", gasolina: "Gasolina", etanol: "Etanol", arla32: "Arla 32",
};

/** Separa combustível, Arla e óleo de um abastecimento (valor_total soma os três). */
export function splitFueling(f: any) {
  const arla = Number(f.arla_valor_total) || 0;
  const oleo = Number(f.oleo_valor_total) || 0;
  const total = Number(f.valor_total) || 0;
  const litros = Number(f.quantidade_litros) || 0;
  const combustivel = Math.round((total - arla - oleo) * 100) / 100;
  return {
    litros, combustivel, total, arla, oleo,
    valorLitro: Number(f.valor_por_litro) || (litros > 0 ? combustivel / litros : 0),
    arlaLitros: Number(f.arla_litros) || 0,
    arlaValorLitro: Number(f.arla_valor_litro) || 0,
  };
}

const n = (v: number, d = 2) => v.toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d });

export function printFuelingDetails(fuelings: any[], plateOf: (id: string) => string, opts: { win?: Window | null; extraMeta?: string } = {}) {
  if (!fuelings.length) return;
  const win = opts.win || openPrintWindow();
  if (!win) { toast.error("Permita a abertura da janela de impressão no navegador."); return; }
  const esc = (s: any) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
  const rows = [...fuelings].sort((a, b) => String(a.data_abastecimento).localeCompare(String(b.data_abastecimento)));
  const parts = rows.map(splitFueling);
  const hasOleo = parts.some(p => p.oleo > 0);
  const sum = (k: keyof ReturnType<typeof splitFueling>) => parts.reduce((s, p) => s + (p[k] as number), 0);
  const tLitros = sum("litros"), tComb = sum("combustivel"), tArlaL = sum("arlaLitros"), tArla = sum("arla"), tOleo = sum("oleo"), tTotal = sum("total");

  const rowsHtml = rows.map((f, i) => {
    const p = parts[i];
    return `<tr>
      <td class="nowrap">${esc(formatDateBR(f.data_abastecimento))}</td>
      <td class="placa">${esc(plateOf(f.veiculo_id) || "—")}</td>
      <td class="cut">${esc(f.posto_combustivel || "—")}</td>
      <td class="r">${f.km_atual ? esc(Number(f.km_atual).toLocaleString("pt-BR")) : "—"}</td>
      <td class="cut">${esc(FUEL_LABELS[f.tipo_combustivel] || f.tipo_combustivel || "—")}</td>
      <td class="r">${esc(n(p.litros))}</td>
      <td class="r">${esc(n(p.valorLitro, 3))}</td>
      <td class="r">${esc(formatCurrency(p.combustivel))}</td>
      <td class="r arla">${p.arla > 0 ? esc(n(p.arlaLitros)) : "—"}</td>
      <td class="r arla">${p.arla > 0 ? esc(n(p.arlaValorLitro, 3)) : "—"}</td>
      <td class="r arla">${p.arla > 0 ? esc(formatCurrency(p.arla)) : "—"}</td>
      ${hasOleo ? `<td class="r">${p.oleo > 0 ? esc(formatCurrency(p.oleo)) : "—"}</td>` : ""}
      <td class="r b">${esc(formatCurrency(p.total))}</td>
    </tr>`;
  }).join("");

  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Detalhes dos Abastecimentos</title>
<style>
*{box-sizing:border-box}
@page { margin: 10mm 8mm; size: A4 landscape; }
html,body{margin:0;padding:0;background:#fff;font-family:Arial,'Segoe UI',system-ui,sans-serif;color:#1f2937;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.wrap{padding:4px;width:100%}
.meta{display:flex;gap:14px;flex-wrap:wrap;font-size:8pt;color:#374151;background:#f4f7fb;border:1px solid #d0d7de;border-radius:4px;padding:5px 8px;margin-bottom:6px}
.meta b{color:#1f2937}
table{width:100%;border-collapse:collapse;table-layout:fixed;border:1px solid #d0d7de}
thead th{background:#eef2f6;color:#374151;font-weight:700;text-transform:uppercase;font-size:6pt;padding:3px;border:1px solid #d0d7de;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
thead tr.grp th{text-align:center;font-size:6.5pt}
thead th.arla, tbody td.arla{background:#fff8e1}
tbody td{padding:2px 3px;border:1px solid #e5e7eb;font-size:7pt;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.r{text-align:right;font-variant-numeric:tabular-nums}
.b{font-weight:700}
.placa{font-weight:700}
tfoot td{background:#eef2f6;border:1px solid #d0d7de;border-top:1.5px solid #2B4C7E;font-size:7pt;font-weight:700;padding:3px;white-space:nowrap}
tr{page-break-inside:avoid}
thead{display:table-header-group}
.foot{margin-top:4px;display:flex;justify-content:space-between;font-size:7pt;color:#6b7280}
</style></head><body><div class="wrap">
  ${printHeaderMarker({ title: "DETALHES DOS ABASTECIMENTOS", subtitle: `${rows.length} abastecimento(s)` })}
  ${opts.extraMeta ? `<div class="meta">${opts.extraMeta}</div>` : ""}
  <div class="meta">
    <span>Abastecimentos: <b>${rows.length}</b></span>
    <span>Combustível: <b>${esc(n(tLitros))} L — ${esc(formatCurrency(tComb))}</b></span>
    <span>R$/L médio: <b>${esc(tLitros > 0 ? n(tComb / tLitros, 3) : "—")}</b></span>
    ${tArla > 0 ? `<span>Arla 32: <b>${esc(n(tArlaL))} L — ${esc(formatCurrency(tArla))}</b></span>` : ""}
    ${tOleo > 0 ? `<span>Óleo: <b>${esc(formatCurrency(tOleo))}</b></span>` : ""}
    <span>Total geral: <b>${esc(formatCurrency(tTotal))}</b></span>
  </div>
  <table>
    <colgroup>
      <col style="width:62px"/><col style="width:60px"/><col/><col style="width:58px"/><col style="width:62px"/>
      <col style="width:58px"/><col style="width:50px"/><col style="width:78px"/>
      <col style="width:50px"/><col style="width:50px"/><col style="width:70px"/>
      ${hasOleo ? `<col style="width:66px"/>` : ""}<col style="width:80px"/>
    </colgroup>
    <thead>
      <tr class="grp"><th colspan="5"></th><th colspan="3">Combustível</th><th colspan="3" class="arla">Arla 32</th>${hasOleo ? "<th></th>" : ""}<th></th></tr>
      <tr><th>Data</th><th>Placa</th><th>Posto</th><th class="r">KM</th><th>Tipo</th>
      <th class="r">Litros</th><th class="r">R$/L</th><th class="r">Valor</th>
      <th class="r arla">Litros</th><th class="r arla">R$/L</th><th class="r arla">Valor</th>
      ${hasOleo ? `<th class="r">Óleo</th>` : ""}<th class="r">Total</th></tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
    <tfoot><tr>
      <td colspan="5">TOTAIS</td>
      <td class="r">${esc(n(tLitros))}</td>
      <td class="r">${esc(tLitros > 0 ? n(tComb / tLitros, 3) : "—")}</td>
      <td class="r">${esc(formatCurrency(tComb))}</td>
      <td class="r">${tArla > 0 ? esc(n(tArlaL)) : "—"}</td>
      <td class="r">${tArlaL > 0 ? esc(n(tArla / tArlaL, 3)) : "—"}</td>
      <td class="r">${tArla > 0 ? esc(formatCurrency(tArla)) : "—"}</td>
      ${hasOleo ? `<td class="r">${esc(formatCurrency(tOleo))}</td>` : ""}
      <td class="r">${esc(formatCurrency(tTotal))}</td>
    </tr></tfoot>
  </table>
  <div class="foot"><div>SIME TRANSPORTES</div><div>Gerado em ${format(new Date(), "dd/MM/yyyy 'às' HH:mm")}</div></div>
</div></body></html>`;
  downloadHtmlAsPdf(html, titleFromHtml(html, "Detalhes dos Abastecimentos"), { win });
}
