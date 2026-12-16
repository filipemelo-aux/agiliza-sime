import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { expect, it } from "vitest";

// Authenticated opt-in: create and remove only temporary records returned by insert.
it.skipIf(!process.env.FLEET_TEST_SESSION_FILE).each([false, true])(
  "synchronizes fleet payment and reversal (grouped=%s)", async (grouped) => {
    const session = JSON.parse(readFileSync(process.env.FLEET_TEST_SESSION_FILE!, "utf8"));
    const config = readFileSync(`${process.cwd()}/.env`, "utf8");
    const value = (key: string) => config.match(new RegExp(`^${key}=["']?([^"'\\r\\n]+)`, "m"))![1];
    const db = createClient(value("VITE_SUPABASE_URL"), value("VITE_SUPABASE_PUBLISHABLE_KEY"), {
      auth: { persistSession: false }, global: { headers: { Authorization: `Bearer ${session.access_token}` } },
    });
    const ok = <T,>(r: { data: T; error: { message: string } | null }) => {
      if (r.error) throw new Error(r.error.message);
      return r.data;
    };
    const expenses: string[] = [];
    const documents: string[] = [];
    let parent: string | undefined;
    try {
      const source = ok(await db.from("veiculo_documentos").select("veiculo_id,tenant_id,favorecido_id").limit(1).single());
      const doc = ok(await db.from("veiculo_documentos").insert({
        ...source, tipo_documento: "Multa", ano_exercicio: 2099, valor_total: 100,
        data_vencimento: "2099-01-10", status_pagamento: "A Vencer",
        observacoes: "TESTE TEMPORÁRIO — sincronização de pagamento", created_by: session.user_id,
      }).select("id").single());
      documents.push(doc.id);
      const created = ok(await db.from("veiculo_documentos").select("expense_id").eq("id", doc.id).single());
      expect(created.expense_id).toBeTruthy();
      const original = created.expense_id!;
      expenses.push(original);
      const template = ok(await db.from("expenses").select("empresa_id,tenant_id,plano_contas_id").eq("id", original).single());
      parent = original;
      if (grouped) {
        parent = ok(await db.from("expenses").insert({ ...template, descricao: "TESTE TEMPORÁRIO — conta agrupada",
          tipo_despesa: "multa", centro_custo: "operacional", valor_total: 100,
          data_emissao: "2026-12-16", data_vencimento: "2099-01-10", created_by: session.user_id,
        }).select("id").single()).id;
        expenses.push(parent);
        ok(await db.from("expense_group_items").insert({ grupo_expense_id: parent, original_expense_id: original, valor: 100 }));
        ok(await db.from("expenses").update({ deleted_at: new Date().toISOString() }).eq("id", original));
      }
      const status = async () => ok(await db.from("veiculo_documentos").select("status_pagamento").eq("id", doc.id).single()).status_pagamento;
      const pay = async (valor: number) => ok(await db.from("expense_payments").insert({
        expense_id: parent, valor, forma_pagamento: "pix", data_pagamento: "2026-12-16T12:00:00-03:00", created_by: session.user_id,
      }).select("id").single()).id;
      await pay(40);
      expect(await status()).toBe("A Vencer");
      await pay(60);
      expect(await status()).toBe("Pago");
      if (grouped) {
        const unchanged = ok(await db.from("expenses").select("valor_pago").eq("id", original).single());
        expect(Number(unchanged.valor_pago || 0)).toBe(0);
      }
      ok(await db.from("expense_payments").delete().eq("expense_id", parent));
      expect(await status()).toBe("A Vencer");
      await pay(100);
      expect(await status()).toBe("Pago");
      if (grouped) {
        ok(await db.from("expense_group_items").delete().eq("grupo_expense_id", parent));
        expect(await status()).toBe("A Vencer");
      }
    } finally {
      if (documents.length) ok(await db.from("veiculo_documentos").delete().in("id", documents));
      if (expenses.length) {
        ok(await db.from("expense_group_items").delete().in("grupo_expense_id", expenses));
        ok(await db.from("expense_payments").delete().in("expense_id", expenses));
        ok(await db.from("expenses").delete().in("id", expenses));
      }
    }
  }, 30000,
);