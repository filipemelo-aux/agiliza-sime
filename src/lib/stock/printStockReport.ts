// Relatório de saldo do estoque (A4 retrato, cabeçalho padrão da matriz).
import { printHeaderMarker } from "@/lib/printHeader";
import { format } from "date-fns";
import { formatCurrency } from "@/lib/masks";
import { formatDateBR } from "@/lib/date";
import { downloadHtmlAsPdf, openPrintWindow } from "@/lib/pdfDownload";

export interface StockReportRow { codigo: string | null; descricao: string; unidade: string; saldo: number; estoque_minimo: number; custoMedio: number; valorEstoque: number; ultima: string | null; }

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
const n = (v: number) => v.toLocaleString("pt-BR", { maximumFractionDigits: 3 });

export function printStockReport(rows: StockReportRow[], filtro?: string) {
  const win = openPrintWindow();
  const total = rows.reduce((s, r) => s + r.valorEstoque, 0);
  const baixo = rows.filter((r) => r.estoque_minimo > 0 && r.saldo < r.estoque_minimo).length;
  const body = rows.map((r) => {
    const low = r.estoque_minimo > 0 && r.saldo < r.estoque_minimo;
    return `<tr class="${r.saldo < 0 ? "neg" : low ? "low" : ""}"><td>${esc(r.codigo || "—")}</td><td>${esc(r.descricao)}</td><td>${esc(r.unidade)}</td>
<td class="r">${n(r.saldo)}</td><td class="r">${r.estoque_minimo ? n(r.estoque_minimo) : "—"}</td><td class="r">${formatCurrency(r.custoMedio)}</td>
<td class="r b">${formatCurrency(r.valorEstoque)}</td><td>${r.ultima ? formatDateBR(r.ultima) : "—"}</td></tr>`;
  }).join("");
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Relatorio de Estoque</title><style>
*{box-sizing:border-box}@page{margin:12mm 10mm;size:A4 portrait}
body{margin:0;font-family:Arial,sans-serif;color:#1f2937;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.meta{display:flex;gap:16px;font-size:8pt;background:#f4f7fb;border:1px solid #d0d7de;border-radius:4px;padding:5px 8px;margin-bottom:6px}
table{width:100%;border-collapse:collapse;table-layout:fixed}
th{background:#eef2f6;font-size:6.5pt;text-transform:uppercase;text-align:left;padding:3px;border:1px solid #d0d7de}
td{font-size:7.5pt;padding:2px 3px;border:1px solid #e5e7eb;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.r{text-align:right}.b{font-weight:700}tr{page-break-inside:avoid}thead{display:table-header-group}
tr.low td{background:#fff8e1}tr.neg td{background:#fde8e8}
tfoot td{background:#eef2f6;font-weight:700;border-top:1.5px solid #2B4C7E}
.foot{margin-top:4px;text-align:right;font-size:7pt;color:#6b7280}
</style></head><body>
${printHeaderMarker({ title: "RELATÓRIO DE ESTOQUE", subtitle: `${rows.length} peça(s)` })}
<div class="meta"><span>Peças: <b>${rows.length}</b></span><span>Abaixo do mínimo: <b>${baixo}</b></span><span>Valor em estoque: <b>${formatCurrency(total)}</b></span>${filtro ? `<span>Busca: <b>${esc(filtro)}</b></span>` : ""}</div>
<table><colgroup><col style="width:70px"/><col/><col style="width:34px"/><col style="width:58px"/><col style="width:58px"/><col style="width:76px"/><col style="width:86px"/><col style="width:62px"/></colgroup>
<thead><tr><th>Código</th><th>Peça</th><th>Un.</th><th class="r">Saldo</th><th class="r">Mínimo</th><th class="r">Custo médio</th><th class="r">Valor</th><th>Última mov.</th></tr></thead>
<tbody>${body}</tbody><tfoot><tr><td colspan="6">TOTAL</td><td class="r">${formatCurrency(total)}</td><td></td></tr></tfoot></table>
<div class="foot">Gerado em ${format(new Date(), "dd/MM/yyyy 'às' HH:mm")}</div></body></html>`;
  downloadHtmlAsPdf(html, "Relatorio de Estoque", { win });
}
