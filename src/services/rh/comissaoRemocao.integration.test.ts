import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { expect, it } from "vitest";

it.skipIf(!process.env.LOVABLE_BROWSER_SUPABASE_SESSION_JSON)("remove a comissão da viagem e permite gerar outra com novo percentual", async () => {
  const session = JSON.parse(process.env.LOVABLE_BROWSER_SUPABASE_SESSION_JSON || "{}");
  const config = readFileSync(`${process.cwd()}/.env`, "utf8");
  const value = (key: string) => {
    const match = config.match(new RegExp(`^${key}=["']?([^"'\\r\\n]+)`, "m"));
    if (!match) throw new Error(`Missing ${key}`);
    return match[1];
  };
  const db = createClient(value("VITE_SUPABASE_URL"), value("VITE_SUPABASE_PUBLISHABLE_KEY"), {
    auth: { persistSession: false },
    global: { headers: { Authorization: `Bearer ${session.access_token}` } },
  });
  const ok = <T,>(r: { data: T; error: { message: string } | null }) => {
    if (r.error) throw new Error(r.error.message);
    return r.data;
  };
  const commissionIds: string[] = [];
  const referenciaId = crypto.randomUUID();
  let employeeId: string | undefined;

  try {
    const employee = ok(await db.from("profiles").select("id").in("category", ["motorista", "colaborador"]).limit(1).single());
    employeeId = employee.id;
    const created = ok(await db.from("comissoes").insert({
      colaborador_id: employee.id,
      tipo: "motorista",
      origem: "cte",
      referencia_id: referenciaId,
      valor_base: 1000,
      percentual: 10,
      valor_calculado: 100,
      data_referencia: "2099-01-05",
      observacoes: "TESTE TEMPORÁRIO — remoção de comissão",
      created_by: session.user_id,
    }).select("id").single());
    commissionIds.push(created.id);
    ok(await db.from("acerto_movimentos").insert({
      colaborador_id: employee.id,
      periodo_inicio: "2099-01-01",
      natureza: "comissao",
      origem_tipo: "comissao",
      origem_id: created.id,
    }));

    ok(await db.rpc("remover_comissao_viagem_acerto", {
      _colaborador_id: employee.id,
      _periodo_inicio: "2099-01-01",
      _comissao_id: created.id,
    }));

    expect(ok(await db.from("acerto_movimentos").select("id").eq("origem_id", created.id))).toHaveLength(0);
    expect(ok(await db.from("comissoes").select("id").eq("id", created.id))).toHaveLength(0);

    const recreated = ok(await db.from("comissoes").insert({
      colaborador_id: employee.id,
      tipo: "motorista",
      origem: "cte",
      referencia_id: referenciaId,
      valor_base: 1000,
      percentual: 5,
      valor_calculado: 50,
      data_referencia: "2099-01-05",
      observacoes: "TESTE TEMPORÁRIO — novo percentual",
      created_by: session.user_id,
    }).select("id,percentual,valor_calculado").single());
    commissionIds.push(recreated.id);
    expect(recreated).toMatchObject({ percentual: 5, valor_calculado: 50 });
  } finally {
    if (commissionIds[0]) ok(await db.from("acerto_movimentos").delete().eq("origem_id", commissionIds[0]));
    for (const id of commissionIds) ok(await db.from("comissoes").delete().eq("id", id));
  }
}, 60000);
