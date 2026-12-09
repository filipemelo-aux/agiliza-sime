// Shared helper that fetches full driver/owner details and builds the
// rich Contrato de Afretamento HTML, modeled after the Bsoft TMS layout.
import { supabase } from "@/integrations/supabase/client";
import { downloadHtmlAsPdf, titleFromHtml, TENANT_LOGO_MARKER } from "@/lib/pdfDownload";
import { maskCPF, maskCNPJ, maskCEP, maskPhone } from "@/lib/masks";
import { fiscalProtocolNumber } from "@/lib/fiscalProtocol";
import { printBrandFooterHtml } from "@/lib/printBrand";
import { buildPrintHeaderHtml, fetchEstablishmentHeader, fetchMatrizHeader } from "@/lib/printHeader";
import { FREIGHT_PAYMENT_METHOD_LABELS, roundFreightMoney, type FreightPaymentMode } from "@/lib/freightContractPayment";

export interface ContractPrintInput {
  numero: number;
  data_contrato?: string | null; // ISO date "YYYY-MM-DD"
  contratado_id?: string | null;
  contratado_nome: string;
  contratado_documento?: string | null;
  contratado_tipo: string; // 'PF' | 'PJ'
  motorista_id?: string | null;
  motorista_nome?: string | null;
  motorista_cpf?: string | null;
  vehicle_id?: string | null;
  placa_veiculo?: string | null;
  veiculo_modelo?: string | null;
  municipio_origem?: string | null;
  uf_origem?: string | null;
  municipio_destino?: string | null;
  uf_destino?: string | null;
  remetente_nome?: string | null;
  recebedor_nome?: string | null;
  destinatario_nome?: string | null;
  natureza_carga?: string | null;
  peso_kg: number;
  valor_tonelada: number;
  valor_total: number;
  tipo_pagamento?: FreightPaymentMode | null;
  valor_adiantamento?: number | null;
  valor_saldo?: number | null;
  forma_pagamento?: string | null;
  saldo_forma_pagamento?: string | null;
  observacoes?: string | null;
  cte_id?: string | null;
  establishment_id?: string | null;
  cte?: { numero?: number | null; serie?: number | null; tipo_talao?: string | null } | null;
}

interface EmitenteInfo {
  id: string;
  razao_social: string;
  nome_fantasia: string;
  cnpj: string;
  ie: string;
  rntrc: string;
  endereco: string;
  municipio: string;
  uf: string;
  cep: string;
}

async function loadEmitente(establishmentId: string | null | undefined, cteId?: string | null): Promise<EmitenteInfo | null> {
  let estId = establishmentId || null;
  if (!estId && cteId) {
    const { data: cteRow } = await supabase.from("ctes").select("establishment_id").eq("id", cteId).maybeSingle();
    estId = (cteRow as any)?.establishment_id || null;
  }
  if (!estId) return null;
  const { data } = await supabase
    .from("fiscal_establishments")
    .select("razao_social, nome_fantasia, cnpj, inscricao_estadual, rntrc, endereco_logradouro, endereco_numero, endereco_bairro, endereco_municipio, endereco_uf, endereco_cep")
    .eq("id", estId)
    .maybeSingle();
  if (!data) return null;
  const d = data as any;
  return {
    id: estId,
    razao_social: d.razao_social || "",
    nome_fantasia: d.nome_fantasia || "",
    cnpj: d.cnpj ? maskCNPJ(d.cnpj) : "",
    ie: d.inscricao_estadual || "",
    rntrc: d.rntrc || "",
    endereco: [
      [d.endereco_logradouro, d.endereco_numero].filter(Boolean).join(", "),
      d.endereco_bairro,
    ].filter(Boolean).join(" - "),
    municipio: d.endereco_municipio || "",
    uf: d.endereco_uf || "",
    cep: d.endereco_cep ? maskCEP(d.endereco_cep) : "",
  };
}

interface CteFullInfo {
  numero: number | null;
  numero_interno: number | null;
  serie: number | null;
  tipo_talao: string | null;
  chave_acesso: string | null;
  data_emissao: string | null;
  valor_frete: number | null;
  valor_carga: number | null;
  chaves_nfe_ref: string[] | null;
  protocolo: string | null;
  remetente_nome: string | null;
  recebedor_nome: string | null;
  destinatario_nome: string | null;
}

async function loadCteInfo(cteId: string | null | undefined, fallback?: ContractPrintInput["cte"]): Promise<CteFullInfo | null> {
  if (!cteId) {
    if (fallback?.numero) {
      return {
        numero: fallback.numero ?? null,
        numero_interno: null,
        serie: fallback.serie ?? null,
        tipo_talao: fallback.tipo_talao ?? null,
        chave_acesso: null, data_emissao: null, valor_frete: null,
        valor_carga: null, chaves_nfe_ref: null, protocolo: null,
        remetente_nome: null, recebedor_nome: null, destinatario_nome: null,
      };
    }
    return null;
  }
  const { data } = await supabase
    .from("ctes")
    .select("numero, numero_interno, serie, tipo_talao, chave_acesso, data_emissao, valor_frete, valor_carga, chaves_nfe_ref, protocolo_autorizacao, remetente_nome, recebedor_nome, destinatario_nome")
    .eq("id", cteId)
    .maybeSingle();
  if (!data) return null;
  return {
    numero: (data as any).numero,
    numero_interno: (data as any).numero_interno,
    serie: (data as any).serie,
    tipo_talao: (data as any).tipo_talao,
    chave_acesso: (data as any).chave_acesso,
    data_emissao: (data as any).data_emissao,
    valor_frete: (data as any).valor_frete,
    valor_carga: (data as any).valor_carga,
    chaves_nfe_ref: (data as any).chaves_nfe_ref,
    protocolo: (data as any).protocolo_autorizacao,
    remetente_nome: (data as any).remetente_nome || null,
    recebedor_nome: (data as any).recebedor_nome || null,
    destinatario_nome: (data as any).destinatario_nome || null,
  };
}

function formatChave(chave: string | null | undefined): string {
  if (!chave) return "-";
  const c = chave.replace(/\D/g, "");
  if (c.length !== 44) return chave;
  return c.match(/.{1,4}/g)?.join(" ") || c;
}

interface PartyDetails {
  nome: string;
  documento: string;
  tipo: "PF" | "PJ";
  ie: string;
  rg: string;
  pis: string;
  rntrc: string;
  email: string;
  telefone: string;
  endereco: string;
  cnh_numero: string;
  cnh_categoria: string;
  cnh_validade: string;
}

const empty = (): PartyDetails => ({
  nome: "",
  documento: "",
  tipo: "PF",
  ie: "",
  rg: "",
  pis: "",
  rntrc: "",
  email: "",
  telefone: "",
  endereco: "",
  cnh_numero: "",
  cnh_categoria: "",
  cnh_validade: "",
});

async function loadParty(profileId: string | null | undefined, fallbackName?: string | null, fallbackDoc?: string | null, fallbackTipo?: string | null): Promise<PartyDetails> {
  const out = empty();
  out.nome = fallbackName || "";
  out.documento = fallbackDoc || "";
  out.tipo = (fallbackTipo === "PJ" ? "PJ" : "PF");

  if (!profileId) return out;

  const { data: prof } = await supabase
    .from("profiles")
    .select(`
      id, user_id, full_name, razao_social, nome_fantasia, person_type, cnpj,
      inscricao_estadual, email, phone,
      address_street, address_number, address_complement, address_neighborhood,
      address_city, address_state, address_zip
    `)
    .eq("id", profileId)
    .maybeSingle();

  if (prof) {
    const ptype = (prof.person_type || "").toString().toLowerCase();
    const isPJ = ptype === "pj" || ptype === "cnpj" || ptype === "juridica" || (!!prof.cnpj && prof.cnpj.replace(/\D/g, "").length === 14);
    out.tipo = isPJ ? "PJ" : "PF";
    out.nome = prof.razao_social || prof.full_name || out.nome;
    if (isPJ && prof.cnpj) out.documento = maskCNPJ(prof.cnpj);
    out.ie = prof.inscricao_estadual || "";
    out.email = prof.email || "";
    out.telefone = prof.phone ? maskPhone(prof.phone) : "";
    const partes = [
      [prof.address_street, prof.address_number].filter(Boolean).join(", "),
      prof.address_complement,
      prof.address_neighborhood,
      prof.address_zip ? `CEP: ${maskCEP(prof.address_zip)}` : "",
      [prof.address_city, prof.address_state].filter(Boolean).join(" - "),
    ].filter((s) => s && String(s).trim().length > 0);
    out.endereco = partes.join(", ");
  }

  // Driver documents (CPF, CNH) — keyed by profiles.user_id (= auth.users.id)
  const authUid = (prof as any)?.user_id || null;
  if (authUid) {
    const { data: doc } = await supabase
      .from("driver_documents")
      .select("cpf, cnh_number, cnh_category, cnh_expiry")
      .eq("user_id", authUid)
      .maybeSingle();
    if (doc) {
      if (out.tipo === "PF" && doc.cpf) out.documento = maskCPF(doc.cpf);
      out.cnh_numero = doc.cnh_number || "";
      out.cnh_categoria = doc.cnh_category || "";
      out.cnh_validade = doc.cnh_expiry
        ? new Date(doc.cnh_expiry + "T12:00:00").toLocaleDateString("pt-BR")
        : "";
    }
  }
  // Fallback PF: usa cnpj do profile se for 11 dígitos (CPF reaproveitado)
  if (out.tipo === "PF" && !out.documento && (prof as any)?.cnpj) {
    const digits = String((prof as any).cnpj).replace(/\D/g, "");
    if (digits.length === 11) out.documento = maskCPF(digits);
  }

  return out;
}

async function loadVehicleExtra(vehicleId: string | null | undefined) {
  if (!vehicleId) return { rntrc: "", placa_carreta1: "", placa_carreta2: "" };
  const { data } = await supabase
    .from("vehicles")
    .select("antt_number, trailer_plate_1, trailer_plate_2")
    .eq("id", vehicleId)
    .maybeSingle();
  return {
    rntrc: (data as any)?.antt_number || "",
    placa_carreta1: (data as any)?.trailer_plate_1 || "",
    placa_carreta2: (data as any)?.trailer_plate_2 || "",
  };
}

export async function buildFullContractHtml(input: ContractPrintInput): Promise<string> {
  const [contratado, motorista, vehicleExtra, cteInfo, emitente] = await Promise.all([
    loadParty(input.contratado_id, input.contratado_nome, input.contratado_documento, input.contratado_tipo),
    loadParty(input.motorista_id, input.motorista_nome, input.motorista_cpf, "PF"),
    loadVehicleExtra(input.vehicle_id),
    loadCteInfo(input.cte_id, input.cte),
    loadEmitente(input.establishment_id, input.cte_id),
  ]);

  // Proprietário do veículo: por enquanto usa o mesmo CONTRATADO (alinhado com o modelo Bsoft)
  const proprietario = contratado;

  const fmt = (v: number) =>
    Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const pesoTon = Number(input.peso_kg || 0) / 1000;
  const splitPayment = input.tipo_pagamento === "adiantamento_saldo";
  const advanceValue = splitPayment ? roundFreightMoney(Number(input.valor_adiantamento || 0)) : 0;
  const balanceValue = splitPayment
    ? roundFreightMoney(Number(input.valor_saldo ?? (Number(input.valor_total || 0) - advanceValue)))
    : 0;
  const advanceMethod = FREIGHT_PAYMENT_METHOD_LABELS[input.forma_pagamento || ""] || input.forma_pagamento || "forma acordada";
  const balanceMethod = FREIGHT_PAYMENT_METHOD_LABELS[input.saldo_forma_pagamento || "pix"] || "PIX";
  // Data do contrato = data de emissão do CT-e (fallback: data_contrato informado, depois hoje)
  const dataBase = cteInfo?.data_emissao || input.data_contrato || null;
  const dataLocal = dataBase
    ? new Date(String(dataBase).slice(0, 10) + "T12:00:00")
    : new Date();
  const dataExt = dataLocal.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
  const headerCompany = emitente
    ? await fetchEstablishmentHeader(emitente.id, emitente.razao_social, emitente.cnpj)
    : await fetchMatrizHeader();
  const headerHtml = buildPrintHeaderHtml({
    company: headerCompany,
    logoUrl: TENANT_LOGO_MARKER,
    title: `Contrato #${String(input.numero).padStart(4, "0")}`,
    subtitle: dataLocal.toLocaleDateString("pt-BR"),
    highlight: fmt(input.valor_total),
    layout: "invoice",
  });

  const firstTwoWords = (s?: string | null) => (s || "").trim().split(/\s+/).filter(Boolean).slice(0, 2).join(" ");
  const truncTo = (s?: string | null, n = 38) => {
    const t = (s || "").trim();
    return t.length > n ? t.slice(0, n).trimEnd() + "…" : t;
  };
  const origemDisplay = firstTwoWords(input.remetente_nome || cteInfo?.remetente_nome) || input.municipio_origem || "—";
  const destinoDisplay = truncTo(input.recebedor_nome || input.destinatario_nome || cteInfo?.recebedor_nome || cteInfo?.destinatario_nome) || input.municipio_destino || "—";

  const docLabel = (p: PartyDetails) => (p.tipo === "PJ" ? "Nome/CNPJ" : "Nome/CPF");
  const placasLinha = [
    input.placa_veiculo ? `Veíc.: ${input.placa_veiculo}` : "",
    vehicleExtra.placa_carreta1 ? `Carreta 1: ${vehicleExtra.placa_carreta1}` : "",
    vehicleExtra.placa_carreta2 ? `Carreta 2: ${vehicleExtra.placa_carreta2}` : "",
  ].filter(Boolean).join(" / ");

  const cteSerie = cteInfo?.serie ?? input.cte?.serie ?? null;
  const cteNumero = cteInfo?.numero ?? input.cte?.numero ?? null;
  const cteTipo = cteInfo?.tipo_talao ?? input.cte?.tipo_talao ?? null;
  const cteInterno = cteInfo?.numero_interno ?? null;
  const isServico = cteTipo === "servico";
  const cteTipoLabel = isServico ? "Serviço" : (cteTipo === "producao" ? "Produção" : "");
  const numeroExibido = isServico ? (cteInterno ?? cteNumero) : cteNumero;
  const cteLabel = numeroExibido
    ? `CT-e ${cteTipoLabel ? cteTipoLabel + " " : ""}Nº ${numeroExibido}${cteSerie ? " / Série " + cteSerie : ""}${isServico && cteInterno && cteNumero && cteInterno !== cteNumero ? " (Sefaz " + cteNumero + ")" : ""}`
    : "-";
  const cteDataEmissao = cteInfo?.data_emissao
    ? new Date(cteInfo.data_emissao).toLocaleDateString("pt-BR")
    : "-";
  const nfeKeys = (cteInfo?.chaves_nfe_ref || []).filter((k) => !!k);

  const partyBlock = (titulo: string, p: PartyDetails) => `
    <table class="party">
      <tr><th colspan="2">${titulo}</th></tr>
      <tr>
        <td style="width:70%"><b>${docLabel(p)}:</b> ${p.nome || "-"}${p.documento ? " / " + p.documento : ""}</td>
        <td><b>${p.tipo === "PJ" ? "IE" : "RG"}:</b> ${p.tipo === "PJ" ? (p.ie || "-") : (p.rg || "-")}</td>
      </tr>
      <tr>
        <td colspan="2"><b>Endereço:</b> ${p.endereco || "-"}</td>
      </tr>
      <tr>
        <td><b>Telefone:</b> ${p.telefone || "-"}</td>
        <td><b>RNTRC:</b> ${p.rntrc || vehicleExtra.rntrc || "-"}</td>
      </tr>
      ${p.email ? `<tr><td colspan="2"><b>E-mail:</b> ${p.email}</td></tr>` : ""}
    </table>
  `;

  const motoristaBlock = `
    <table class="party">
      <tr><th colspan="2">MOTORISTA</th></tr>
      <tr>
        <td style="width:70%"><b>Nome/CPF:</b> ${motorista.nome || "-"}${motorista.documento ? " / " + motorista.documento : ""}</td>
        <td><b>Hab. Nº:</b> ${motorista.cnh_numero || "-"}${motorista.cnh_categoria ? " (" + motorista.cnh_categoria + ")" : ""}</td>
      </tr>
      <tr>
        <td><b>Telefone:</b> ${motorista.telefone || "-"}</td>
        <td><b>Validade CNH:</b> ${motorista.cnh_validade || "-"}</td>
      </tr>
      <tr>
        <td colspan="2"><b>Endereço:</b> ${motorista.endereco || "-"}</td>
      </tr>
      <tr>
        <td colspan="2"><b>Placas:</b> ${placasLinha || "-"}</td>
      </tr>
    </table>
  `;

  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"/>
<title>Contrato de Frete Nº ${input.numero}</title>
<style>
  @page { size: A4 portrait; margin: 20mm; }
  html, body { height: auto; }
  body { margin: 0; font-family: Arial, sans-serif; font-size: 9pt; color: #111; line-height: 1.18; }
  .invoice-print-header { display:flex; justify-content:space-between; align-items:flex-start; padding-bottom:14px; border-bottom:2px solid #1a1a2e; margin-bottom:14px; font-family:'Segoe UI',system-ui,-apple-system,sans-serif; line-height:1.5; color:#1a1a2e; }
  .invoice-company-group { display:flex; gap:14px; align-items:center; flex:1; min-width:0; }
  .invoice-company-group img { height:54px; max-width:110px; width:auto; object-fit:contain; flex-shrink:0; }
  .invoice-company-details { min-width:0; }
  .invoice-company { font-size:18px; font-weight:700; letter-spacing:0; }
  .invoice-company-sub { font-size:11px; color:#6b7280; margin-top:4px; }
  .invoice-company-addr { font-size:10px; color:#9ca3af; margin-top:2px; overflow-wrap:anywhere; }
  .invoice-doc-info { text-align:right; flex-shrink:0; margin-left:12px; }
  .invoice-doc-title { font-size:22px; font-weight:800; letter-spacing:0; text-transform:uppercase; }
  .invoice-doc-number { font-size:11px; color:#6b7280; margin-top:2px; font-family:monospace; }
  .invoice-doc-total { font-size:14px; font-weight:800; margin-top:2px; }
  h1.tit { text-align: center; font-size: 12pt; margin: 3px 0 5px; text-transform: uppercase; letter-spacing: 0; }
  table.party { width: 100%; border-collapse: collapse; margin: 2px 0 4px; font-size: 9pt; break-inside: avoid; }
  table.party th, table.party td { border: 1px solid #999; padding: 2px 4px; text-align: left; vertical-align: top; }
  table.party th { background: #e8eef5; font-weight: bold; text-transform: uppercase; font-size: 9pt; }
  h2 { font-size: 9.5pt; margin: 4px 0 2px; text-transform: uppercase; background: #f1f1f1; padding: 2px 5px; border-left: 3px solid #2B4C7E; break-after: avoid; }
  .grid2 { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 2px 12px; font-size: 9pt; padding: 1px 5px; }
  .grid3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 1px 12px; font-size: 7.5pt; padding: 1px 5px; }
  table.carga { width: 100%; border-collapse: collapse; font-size: 8.5pt; margin: 2px 0; }
  table.carga th, table.carga td { border: 1px solid #999; padding: 2px 4px; text-align: left; vertical-align: top; }
  table.carga th { background: #f1f1f1; font-size: 8pt; }
  .composicao { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 8px; padding: 2px 5px; font-size: 9pt; break-inside: avoid; }
  .composicao .row { display: flex; justify-content: space-between; border-bottom: 1px dotted #ccc; padding: 0; }
  .composicao .row.total { border-top: 1px solid #333; border-bottom: 1px solid #333; font-weight: bold; padding: 1px 0; margin-top: 1px; }
  .clausula-saldo { font-size: 7.5pt; line-height: 1.15; padding: 3px 5px; margin: 3px 5px 0; border-left: 3px solid #2B4C7E; background: #f5f7fa; text-align: justify; break-inside: avoid; }
  .aviso { font-size: 7.5pt; padding: 3px 5px; background: #fffbe6; border: 1px solid #f0e68c; margin: 4px 0; text-align: justify; line-height: 1.15; break-inside: avoid; }
  .obs { padding: 3px 5px; font-size: 8pt; line-height: 1.15; min-height: 14px; border: 1px solid #ccc; margin-top: 2px; }
  .sign { margin-top: 20px; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; break-inside: avoid; }
  .sign .line { border-top: 1px solid #000; padding-top: 3px; text-align: center; font-size: 7.5pt; line-height: 1.15; }
  .footer { margin-top: 5px; border-top: 1px solid #ccc; padding-top: 3px; font-size: 8pt; color: #666; display: flex; justify-content: space-between; }
  *, *::before, *::after { box-sizing: border-box; }
  table { table-layout: fixed; max-width: 100%; }
  th, td, .grid2 > div, .composicao > div, .sign > div, .empresa, .obs { min-width: 0; overflow-wrap: anywhere; }
  table.carga tr { break-inside: avoid; }
  .chave { font-family: monospace; font-size: 8pt; overflow-wrap: anywhere; }
  .contract-closing { break-inside: avoid; page-break-inside: avoid; }
  .invoice-print-header { margin-bottom:8px; padding-bottom:6px; }
  .invoice-company { font-size:14px; }
  .invoice-company-sub, .invoice-company-addr { font-size:9px; }
  .invoice-doc-title { font-size:17px; }
  .invoice-doc-number { font-size:10px; }
  .contract-closing .sign { margin-top: 6px; }
  .contract-closing .footer { margin-top: 4px; }
  .contract-closing .agiliza-brand-footer { margin-top: 4px !important; padding-top: 2px !important; }
  .agiliza-brand-footer img { height: 12pt !important; }

</style></head><body>

<div class="contract-header">${headerHtml}</div>

<h1 class="tit">Contrato de Afretamento</h1>

${partyBlock("CONTRATADO", contratado)}
${partyBlock("PROPRIETÁRIO / ARRENDATÁRIO", proprietario)}
${motoristaBlock}

<div class="aviso">
  O MDF-E REFERENTE A ESSE CONTRATO ${input.numero} SERÁ ENCERRADO AUTOMATICAMENTE EM 3 DIAS. SENDO ASSIM O MOTORISTA TEM A OBRIGAÇÃO DE AVISAR A TRANSPORTADORA EM CASO DE QUEBRAS E/OU FALHAS MECÂNICAS, OU QUALQUER TIPO DE IMPREVISTO QUE ACARRETE EM ATRASO DA VIAGEM, PARA QUE SEJA EMITIDO UM NOVO MDF-E. A NÃO COMUNICAÇÃO PODERÁ RESULTAR EM MULTA NO POSTO FISCAL, A QUAL SERÁ DE TOTAL RESPONSABILIDADE DO MOTORISTA.
</div>

<h2>Dados do Transporte e da Carga</h2>
<div class="grid2">
  <div><b>Local Coleta:</b> ${origemDisplay}</div>
  <div><b>Local Entrega:</b> ${destinoDisplay}</div>
</div>
<table class="carga">
  <colgroup><col style="width:18%"/><col style="width:13%"/><col style="width:19%"/><col style="width:12%"/><col style="width:10%"/><col style="width:14%"/><col style="width:14%"/></colgroup>
  <tr>
    <th>Documento</th>
    <th>Data Emissão</th>
    <th>Natureza</th>
    <th>Peso (kg)</th>
    <th>Toneladas</th>
    <th>Valor por tonelada</th>
    <th>Valor do Frete</th>
  </tr>
  <tr>
    <td>${cteLabel}</td>
    <td>${cteDataEmissao}</td>
    <td>${input.natureza_carga || "-"}</td>
    <td>${Number(input.peso_kg || 0).toLocaleString("pt-BR")}</td>
    <td>${pesoTon.toLocaleString("pt-BR", { maximumFractionDigits: 4 })}</td>
    <td>${fmt(Number(input.valor_tonelada || 0))}</td>
    <td>${fmt(Number(input.valor_total || 0))}</td>
  </tr>
  <tr>
    <td colspan="7"><b>Chave CT-e:</b> <span class="chave">${formatChave(cteInfo?.chave_acesso)}</span></td>
  </tr>
  <tr>
    <td colspan="7"><b>Protocolo:</b> ${fiscalProtocolNumber(cteInfo?.protocolo) || "-"}</td>
  </tr>
  ${nfeKeys.length > 0 ? `
  <tr>
    <th colspan="7">NF-e VINCULADAS (${nfeKeys.length})</th>
  </tr>
  ${nfeKeys.map((k, i) => `
  <tr>
    <td colspan="7" class="chave">
      <b>${String(i + 1).padStart(2, "0")}.</b> ${formatChave(k)}
    </td>
  </tr>`).join("")}
  ` : ""}
</table>

<h2>Composição do Frete</h2>
<div class="composicao">
  <div>
    <div class="row"><span>Toneladas</span><span>${pesoTon.toLocaleString("pt-BR", { maximumFractionDigits: 4 })} t</span></div>
    <div class="row"><span>Valor por tonelada</span><span>${fmt(Number(input.valor_tonelada || 0))}</span></div>
    <div class="row"><span>Frete bruto</span><span>${fmt(Number(input.peso_kg || 0) / 1000 * Number(input.valor_tonelada || 0))}</span></div>
  </div>
  <div>
    <div class="row"><span>(-) Descontos</span><span>${fmt(Math.max(0, (Number(input.peso_kg || 0) / 1000 * Number(input.valor_tonelada || 0)) - Number(input.valor_total || 0)))}</span></div>
    <div class="row total"><span>Líquido a pagar</span><span>${fmt(Number(input.valor_total || 0))}</span></div>
    ${splitPayment ? `
    <div class="row"><span>(-) Adiantamento (${advanceMethod})</span><span>${fmt(advanceValue)}</span></div>
    <div class="row total"><span>(=) Saldo na entrega (${balanceMethod})</span><span>${fmt(balanceValue)}</span></div>
    ` : ""}
  </div>
</div>

${splitPayment ? `<div class="clausula-saldo">O adiantamento de <b>${fmt(advanceValue)}</b> será pago via <b>${advanceMethod}</b>. O saldo de <b>${fmt(balanceValue)}</b> será quitado via <b>${balanceMethod}</b> após a efetiva entrega das mercadorias no destino e a apresentação do comprovante de entrega devidamente assinado e sem ressalvas.</div>` : ""}

<h2>Observações / Instruções de Transporte</h2>
<div class="obs">${(input.observacoes || "-").replace(/\n/g, "<br/>")}</div>

<div class="contract-closing">
<div class="sign">
  <div class="line">CONTRATANTE<br/>${emitente?.razao_social || "SIME TRANSPORTE LTDA"}</div>
  <div class="line">CONTRATADO<br/>${contratado.nome || ""}</div>
  <div class="line">MOTORISTA<br/>${motorista.nome || ""}</div>
</div>

<div class="footer">
  <span>${dataExt}</span>
  <span>Contrato Nº ${String(input.numero).padStart(6, "0")}</span>
</div>

${printBrandFooterHtml()}
</div>
</body></html>`;
}

/**
 * Combina vários contratos em um único documento, um por página A4.
 */
export function combineContractsHtml(htmls: string[]): string {
  if (htmls.length === 0) return "";
  if (htmls.length === 1) return htmls[0];
  const styleMatch = htmls[0].match(/<style>[\s\S]*?<\/style>/i);
  const style = styleMatch ? styleMatch[0] : "";
  const bodies = htmls.map((h) => {
    const m = h.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
    return m ? m[1] : h;
  });
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"/>
<title>Contratos de Frete (${htmls.length})</title>
${style}
<style>
  .doc-page { page-break-after: always; break-after: page; }
  .doc-page:last-child { page-break-after: auto; break-after: auto; }
</style>
</head><body>
${bodies.map((b) => `<div class="doc-page">${b}</div>`).join("\n")}
</body></html>`;
}

export function openPrintWindow(html: string) {
  void downloadHtmlAsPdf(html, titleFromHtml(html, "Contrato de Frete"), { marginMm: 20 });
}
