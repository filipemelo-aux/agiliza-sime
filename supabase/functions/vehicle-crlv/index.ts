import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { createClient } from "npm:@supabase/supabase-js@2";
import { z } from "npm:zod@3";
import { canRequestCrlv, crlvRequestFields, endpointCrlv, ownerDocument, safeMessage, receiptUrl, fetchReceiptPdf, encodeBase64 } from "./crlv.ts";

const GATEWAY = "https://connector-gateway.lovable.dev/udc_infosimples";
const Body = z.object({
  vehicle_id: z.string().uuid(),
  uf: z.enum(["MA", "TO", "PA"]),
}).strict();
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Método não permitido." }, 405);
  let protectedValues: string[] = [];
  try {
    const auth = req.headers.get("Authorization");
    if (!auth?.startsWith("Bearer ")) return json({ error: "Não autenticado." }, 401);
    const projectUrl = Deno.env.get("SUPABASE_URL"), anon = Deno.env.get("SUPABASE_ANON_KEY");
    if (!projectUrl || !anon) return json({ error: "Serviço indisponível." }, 503);
    const sb = createClient(projectUrl, anon, { global: { headers: { Authorization: auth } } });
    const { data: session, error: authError } = await sb.auth.getUser();
    if (authError || !session.user) return json({ error: "Sessão inválida. Entre novamente." }, 401);
    const roles = await Promise.all(["admin", "moderator", "operador"].map((_role) =>
      sb.rpc("has_role", { _user_id: session.user.id, _role })));
    if (roles.some((r) => r.error) || !canRequestCrlv(roles.map((r) => r.data === true))) {
      return json({ error: "Sem permissão para consultar o CRLV desta empresa." }, 403);
    }
    const raw = await req.text();
    if (raw.length > 4096) return json({ error: "Dados da solicitação excedem o limite." }, 400);
    let input: unknown;
    try { input = JSON.parse(raw); } catch { return json({ error: "Solicitação inválida." }, 400); }
    const parsed = Body.safeParse(crlvRequestFields(input));
    if (!parsed.success) return json({ error: "Selecione MA, TO ou PA para consultar o CRLV." }, 400);
    const p = parsed.data;
    // All vehicle/profile reads run under caller RLS, never using the service role.
    const { data: vehicle, error: vehicleError } = await sb.from("vehicles")
      .select("plate, renavam, owner_id").eq("id", p.vehicle_id).maybeSingle();
    if (vehicleError || !vehicle) return json({ error: "Veículo não encontrado ou sem acesso." }, 404);
    const plate = String(vehicle.plate ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
    const renavam = String(vehicle.renavam ?? "").replace(/\D/g, "");
    if (!/^[A-Z]{3}\d[A-Z0-9]\d{2}$/.test(plate) || !/^\d{9,11}$/.test(renavam)) {
      return json({ error: "Confira placa e RENAVAM no cadastro do veículo antes de consultar." }, 400);
    }
    if (!vehicle.owner_id) return json({ error: "Cadastre o proprietário do veículo antes de consultar." }, 400);
    const { data: owners, error: ownerError } = await sb.from("profiles").select("id, user_id, cnpj")
      .or(`id.eq.${vehicle.owner_id},user_id.eq.${vehicle.owner_id}`);
    if (ownerError) return json({ error: "Não foi possível ler o proprietário do veículo." }, 400);
    const document = ownerDocument(vehicle.owner_id, owners ?? []);
    if (!document) return json({ error: "Confira o CPF/CNPJ no cadastro do proprietário do veículo." }, 400);
    if (p.uf === "PA" && document.length !== 14) return json({ error: "O Detran-PA só emite o CRLV pelo sistema para proprietário com CNPJ. Use Anexar CRLV." }, 400);
    const endpoint = endpointCrlv(p.uf);
    if (!endpoint) return json({ error: "CRLV integrado somente para Maranhão, Tocantins e Pará." }, 400);
    const lovableKey = Deno.env.get("LOVABLE_API_KEY"), connectionKey = Deno.env.get("UDC_INFOSIMPLES_API_KEY");
    if (!lovableKey || !connectionKey) return json({ error: "Conexão InfoSimples indisponível." }, 503);
    protectedValues.push(lovableKey, connectionKey);
    // No retries, scheduled work, persisted credentials or provider response headers.
    const response = await fetch(`${GATEWAY}/api/v2/consultas/${endpoint}`, {
      method: "POST", headers: { Authorization: `Bearer ${lovableKey}`, "X-Connection-Api-Key": connectionKey,
        "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ placa: plate, renavam, documento_proprietario: document, timeout: "55" }),
      signal: AbortSignal.timeout(65000),
    });
    const text = await response.text();
    if (!response.ok) {
      return json({ error: `InfoSimples respondeu HTTP ${response.status}.`, status: response.status,
        details: safeMessage(text, protectedValues) }, response.status);
    }
    let result: any;
    try { result = JSON.parse(text); } catch { return json({ error: "A InfoSimples retornou uma resposta inválida." }, 502); }
    const price = typeof result.header?.price === "string" || typeof result.header?.price === "number" ? result.header.price : null;
    if (result.code !== 200) {
      const detail = Array.isArray(result.errors) ? result.errors.filter((x: unknown) => typeof x === "string").join("; ") : "";
      return json({ ok: false, code: result.code, price,
        error: safeMessage(detail || result.code_message, protectedValues) });
    }
    const item = Array.isArray(result.data) ? result.data[0] : null;
    if (item?.conseguiu_emitir_crlv !== true) return json({ ok: false, price,
      error: "O Detran não disponibilizou o CRLV nesta consulta. Confira a liberação do licenciamento e eventuais impedimentos no portal do órgão." });
    const urls = [item?.site_receipt, ...(Array.isArray(result.site_receipts) ? result.site_receipts : [])];
    const receipt = urls.map((u) => receiptUrl(u)).find(Boolean);
    if (!receipt) return json({ ok: false, price, error: "A consulta não disponibilizou um endereço válido para o CRLV." });
    try {
      const bytes = await fetchReceiptPdf(receipt);
      const year = /^\d{4}$/.test(String(item?.ano_licenciamento ?? "")) ? String(item.ano_licenciamento) : null;
      const filename = `CRLV-${plate}${year ? `-${year}` : ""}.pdf`;
      // Keep the latest CRLV per vehicle, stored under the caller's tenant (RLS-enforced).
      let saved = false;
      const { data: tenantId } = await sb.rpc("current_tenant_id");
      if (tenantId) {
        const path = `${tenantId}/${p.vehicle_id}/crlv.pdf`;
        const up = await sb.storage.from("vehicle-crlv").upload(path, bytes, { contentType: "application/pdf", upsert: true });
        if (!up.error) {
          const row = await sb.from("vehicle_crlv_files").upsert({ vehicle_id: p.vehicle_id, storage_path: path, filename,
            ano_licenciamento: year, uf: p.uf, size_bytes: bytes.length, obtained_by: session.user.id,
            obtained_at: new Date().toISOString() }, { onConflict: "vehicle_id" });
          saved = !row.error;
        }
      }
      return json({ ok: true, pdf_base64: encodeBase64(bytes), filename, year, price, saved });
    } catch (error) {
      return json({ ok: false, price, error: safeMessage(error instanceof Error ? error.message : "Falha ao recuperar o CRLV.", protectedValues) });
    }
  } catch (error) {
    return json({ error: safeMessage(error instanceof Error ? error.message : "Falha ao consultar o CRLV.", protectedValues) }, 500);
  }
});