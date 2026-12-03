/**
 * RH View Model — camada derivada
 * Funções puras que transformam Expenses + Colaboradores em métricas.
 *
 * 🔁 NOVA LÓGICA (folha GERA Contas a Pagar):
 *   • Salário base = `profiles.salario` (cadastro), prorrateado por quinzena (50%).
 *   • A folha NÃO consome despesas de salário existentes.
 *   • Adiantamentos e descontos do período abatem o líquido.
 *   • Comissões pendentes do período somam ao líquido.
 *   • Ao confirmar, a folha cria UMA despesa líquida em Contas a Pagar.
 *
 *   Líquido por colaborador =
 *       (salário cadastrado / 2 se quinzenal, ou cheio se mensal)
 *     + Σ(comissões pendentes do período)
 *     − Σ(adiantamentos do período)
 *     − Σ(descontos pendentes do período)
 */
import type { ColaboradorRH } from "./rhColaboradoresService";
import { valeQuitado, type ReembolsoExpense, type Expense } from "./rhFinancialService";
import type { Comissao } from "./comissoesService";
import type { DescontoFolha } from "./descontosFolhaService";
import { DEFAULT_RH_PERIOD_CONFIG, type RHPeriodConfig } from "@/lib/rhPeriodConfig";

export type ColabMetrics = {
  recebido: number;
  adiantamentos: number;
  folhaTotal: number;
  folhaPago: number;
  saldoDevedor: number;
};

export const emptyMetrics = (): ColabMetrics => ({
  recebido: 0,
  adiantamentos: 0,
  folhaTotal: 0,
  folhaPago: 0,
  saldoDevedor: 0,
});

export function buildMetricsByColab(
  colaboradores: ColaboradorRH[],
  expenses: Expense[],
  folhaAccountId?: string,
  adiantamentoAccountId?: string
): Map<string, ColabMetrics> {
  const m = new Map<string, ColabMetrics>();
  colaboradores.forEach((c) => m.set(c.id, emptyMetrics()));

  expenses.forEach((e) => {
    if (!e.favorecido_id) return;
    const r = m.get(e.favorecido_id);
    if (!r) return;
    if (folhaAccountId && e.plano_contas_id === folhaAccountId) {
      r.folhaTotal += Number(e.valor_total || 0);
      r.folhaPago += Number(e.valor_pago || 0);
      r.recebido += Number(e.valor_pago || 0);
    } else if (adiantamentoAccountId && e.plano_contas_id === adiantamentoAccountId) {
      r.adiantamentos += Number(e.valor_total || 0);
    }
  });

  m.forEach((r) => {
    r.saldoDevedor = Math.max(0, r.folhaTotal - r.folhaPago);
  });
  return m;
}

export function filterByAccount(expenses: Expense[], accountId?: string): Expense[] {
  if (!accountId) return [];
  return expenses.filter((e) => e.plano_contas_id === accountId);
}

export function totalsForMonth(expenses: Expense[]) {
  return expenses.reduce((s, e) => s + Number(e.valor_total || 0), 0);
}

// =============================================================
// PERÍODO (folha quinzenal)
// =============================================================

export type TipoPeriodo = "primeira_quinzena" | "segunda_quinzena" | "personalizado" | "mensal";

export type PeriodoFolha = {
  tipo: TipoPeriodo;
  data_inicio: string; // YYYY-MM-DD
  data_fim: string;    // YYYY-MM-DD
  data_pagamento: string; // YYYY-MM-DD
};

const iso = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

const lastDayOfMonth = (year: number, monthZeroIdx: number) =>
  new Date(year, monthZeroIdx + 1, 0).getDate();

/**
 * Constrói preset de quinzena para o mês informado (YYYY-MM).
 *  - 1ª quinzena: 01 → 15  | pagamento dia 20 do mesmo mês
 *  - 2ª quinzena: 16 → fim | pagamento dia 05 do mês seguinte
 */
export function buildPeriodoQuinzenal(
  month: string,
  qual: "primeira_quinzena" | "segunda_quinzena",
  config: RHPeriodConfig = DEFAULT_RH_PERIOD_CONFIG
): PeriodoFolha {
  const [y, m] = month.split("-").map(Number);
  const monthIdx = m - 1;
  if (qual === "primeira_quinzena") {
    return {
      tipo: "primeira_quinzena",
      data_inicio: iso(new Date(y, monthIdx, 1)),
      data_fim: iso(new Date(y, monthIdx, config.firstEndDay)),
      data_pagamento: iso(new Date(y, monthIdx, config.firstPayDay)),
    };
  }
  const ultimo = lastDayOfMonth(y, monthIdx);
  return {
    tipo: "segunda_quinzena",
    data_inicio: iso(new Date(y, monthIdx, config.firstEndDay + 1)),
    data_fim: iso(new Date(y, monthIdx, ultimo)),
    data_pagamento: iso(new Date(y, monthIdx + 1, config.secondPayDay)),
  };
}

/** Quinto dia útil (seg–sex) do mês informado. */
export function quintoDiaUtil(year: number, monthZeroIdx: number): Date {
  let uteis = 0;
  const d = new Date(year, monthZeroIdx, 1);
  while (true) {
    const dow = d.getDay();
    if (dow !== 0 && dow !== 6) uteis++;
    if (uteis === 5) return new Date(d);
    d.setDate(d.getDate() + 1);
  }
}

/**
 * Folha mensal por competência (YYYY-MM):
 *  - Período: 01 → último dia do mês de competência
 *  - Pagamento: 5º dia útil do mês seguinte
 */
export function buildPeriodoMensal(month: string): PeriodoFolha {
  const [y, m] = month.split("-").map(Number);
  const monthIdx = m - 1;
  const ultimo = lastDayOfMonth(y, monthIdx);
  return {
    tipo: "mensal",
    data_inicio: iso(new Date(y, monthIdx, 1)),
    data_fim: iso(new Date(y, monthIdx, ultimo)),
    data_pagamento: iso(quintoDiaUtil(y, monthIdx + 1)),
  };
}

/** Mês de referência derivado do período (usa início como âncora). */
export function periodoToMesReferencia(p: { data_inicio: string }): string {
  return p.data_inicio.slice(0, 7);
}


// =============================================================
// LINHAS DA PRÉVIA — salário base do CADASTRO
// =============================================================

export type PayrollRow = {
  reembolsos: number;
  reembolsoExpenseIds: string[];
  c: ColaboradorRH;
  /** Salário base proporcional ao período (cadastro, não despesa). */
  salario_base: number;
  /** Soma de adiantamentos do período. */
  adiantamentos: number;
  adiantamentoExpenseIds: string[];
  /** Comissões pendentes do período. */
  comissoes: number;
  comissaoIds: string[];
  /** Descontos pendentes do período. */
  descontos: number;
  descontoIds: string[];
  /** Líquido = base + comissões − adiantamentos − descontos. */
  liquido: number;
};

/** Períodos quinzenais (aplicáveis somente a motoristas). */
export function isPeriodoQuinzenal(tipo: TipoPeriodo): boolean {
  return tipo === "primeira_quinzena" || tipo === "segunda_quinzena";
}

/**
 * Colaborador elegível ao período:
 * - Folha quinzenal → somente motoristas.
 * - Folha mensal → somente NÃO motoristas.
 * - Personalizada → todos.
 */
export function isColaboradorElegivelNoPeriodo(
  c: ColaboradorRH,
  tipo: TipoPeriodo
): boolean {
  if (isPeriodoQuinzenal(tipo)) return c.tipo === "motorista";
  if (tipo === "mensal") return c.tipo !== "motorista";
  return true;
}

/**
 * Retorna a fração do salário base aplicada ao período.
 * - Quinzenal (primeira/segunda): 50%
 * - Mensal: 100%
 * - Personalizado: 100% (usuário define o que faz sentido)
 */
function fatorSalarioPorPeriodo(tipo: TipoPeriodo): number {
  if (isPeriodoQuinzenal(tipo)) return 0.5;
  return 1;
}


/**
 * Divide um valor em N parcelas com centavos ajustados na 1ª parcela.
 * splitParcelas(100, 3) => [33.34, 33.33, 33.33]
 */
export function splitParcelas(valor: number, n: number): number[] {
  const total = Math.round(Number(valor || 0) * 100);
  const qtd = Math.max(1, Math.floor(n || 1));
  const base = Math.floor(total / qtd);
  const resto = total - base * qtd;
  return Array.from({ length: qtd }, (_, i) => (base + (i === 0 ? resto : 0)) / 100);
}

export function computePayrollRowsFromPeriodo(input: {
  colaboradores: ColaboradorRH[];
  periodo: PeriodoFolha;
  adiantamentos: Expense[];
  comissoes: Comissao[];
  descontos: DescontoFolha[];
  reembolsos?: ReembolsoExpense[];
  selectedReembolsoIds?: Set<string>;
  selectedAdiantamentoIds?: Set<string>;
  selectedComissaoIds?: Set<string>;
  selectedDescontoIds?: Set<string>;
  /** Nº de parcelas por adiantamento (1 = integral na folha atual). */
  adiantamentoParcelas?: Record<string, number>;
  /** Nº de parcelas por desconto (1 = integral na folha atual). */
  descontoParcelas?: Record<string, number>;
  /** Filtra por colaboradores explicitamente selecionados (opcional). */
  selectedColaboradorIds?: Set<string>;
}): PayrollRow[] {
  const {
    colaboradores, periodo, adiantamentos, comissoes, descontos,
    selectedAdiantamentoIds, selectedComissaoIds, selectedDescontoIds,
    adiantamentoParcelas, descontoParcelas, selectedColaboradorIds,
  } = input;

  const fator = fatorSalarioPorPeriodo(periodo.tipo);

  const advByColab = new Map<string, { total: number; ids: string[] }>();
  adiantamentos.forEach((e) => {
    if (!valeQuitado(e) || !e.favorecido_id) return;
    if (selectedAdiantamentoIds && !selectedAdiantamentoIds.has(e.id)) return;
    const cur = advByColab.get(e.favorecido_id) || { total: 0, ids: [] };
    const bruto = Number(e.valor_pago || e.valor_total || 0);
    const n = Math.max(1, Number(adiantamentoParcelas?.[e.id] || 1));
    cur.total += splitParcelas(bruto, n)[0];
    cur.ids.push(e.id);
    advByColab.set(e.favorecido_id, cur);
  });

  const comByColab = new Map<string, { total: number; ids: string[] }>();
  comissoes.forEach((c) => {
    if (selectedComissaoIds && !selectedComissaoIds.has(c.id)) return;
    const cur = comByColab.get(c.colaborador_id) || { total: 0, ids: [] };
    cur.total += Number(c.valor_calculado || 0);
    cur.ids.push(c.id);
    comByColab.set(c.colaborador_id, cur);
  });

  const descByColab = new Map<string, { total: number; ids: string[] }>();
  descontos.forEach((d) => {
    if (selectedDescontoIds && !selectedDescontoIds.has(d.id)) return;
    const cur = descByColab.get(d.colaborador_id) || { total: 0, ids: [] };
    const nd = Math.max(1, Number(descontoParcelas?.[d.id] || 1));
    const parcela = splitParcelas(Number(d.valor || 0), nd)[0];
    // Parcelas de vale/adiantamento são adiantamentos, não descontos.
    if ((d as any).tipo === "vale" || (d as any).tipo === "adiantamento") {
      const adv = advByColab.get(d.colaborador_id) || { total: 0, ids: [] };
      adv.total += parcela;
      advByColab.set(d.colaborador_id, adv);
      cur.ids.push(d.id);
      descByColab.set(d.colaborador_id, cur);
      return;
    }
    cur.total += parcela;
    cur.ids.push(d.id);
    descByColab.set(d.colaborador_id, cur);
  });

  return colaboradores
    .filter((c) => c.ativo)
    .filter((c) => isColaboradorElegivelNoPeriodo(c, periodo.tipo))
    .filter((c) => !selectedColaboradorIds || selectedColaboradorIds.has(c.id))

    .map((c) => {
      const baseCadastro = Number(c.salario || 0);
      const salario_base = Math.round(baseCadastro * fator * 100) / 100;
      const adv = advByColab.get(c.id) || { total: 0, ids: [] };
      const com = comByColab.get(c.id) || { total: 0, ids: [] };
      const desc = descByColab.get(c.id) || { total: 0, ids: [] };

      const reimb = (input.reembolsos || []).filter(e => e.reembolso_colaborador_id === c.id && (!input.selectedReembolsoIds || input.selectedReembolsoIds.has(e.id)));
      const reembolsos = reimb.reduce((sum, e) => sum + Math.max(Math.round((Number(e.valor_total) - Number(e.valor_pago || 0)) * 100) / 100, 0), 0);
      const liquido = computeLiquido({
        salary: salario_base,
        adiant: adv.total,
        descontos: desc.total,
        comissoes: com.total,
        reembolsos,
      });
      return {
        c,
        reembolsos, reembolsoExpenseIds: reimb.map(e => e.id),
        salario_base,
        adiantamentos: adv.total,
        adiantamentoExpenseIds: adv.ids,
        comissoes: com.total,
        comissaoIds: com.ids,
        descontos: desc.total,
        descontoIds: desc.ids,
        liquido,
      };
    })
    .filter(
      (r) =>
        r.reembolsos > 0 ||
        r.salario_base > 0 ||
        r.adiantamentos > 0 ||
        r.comissoes > 0 ||
        r.descontos > 0
    );
}

/**
 * Cálculo do líquido seguindo a ordem profissional obrigatória:
 *   Líquido = Base + Comissões − Adiantamentos − Descontos
 * Resultado nunca negativo (clamp em 0).
 */
export function computeLiquido(input: {
  reembolsos?: number;
  salary: number;
  adiant: number;
  descontos: number;
  comissoes: number;
}): number {
  const base = Number(input.salary || 0);
  // Conta corrente única: todos os créditos (salário, comissões, reembolsos)
  // menos todos os débitos (vales, descontos); só o resultado final é travado em 0.
  const liquido = base + Number(input.comissoes || 0) + Number(input.reembolsos || 0)
    - Number(input.adiant || 0) - Number(input.descontos || 0);
  return Math.round(Math.max(0, liquido) * 100) / 100;
}

// =============================================================
// LEGADO (mantido para o histórico mensal, sem uso no novo wizard)
// =============================================================

/**
 * Salário base = SEMPRE o valor do cadastro (`profiles.salario`).
 * Overrides locais (localStorage) foram descontinuados: eles causavam
 * divergência entre o cadastro da pessoa e a folha por navegador/máquina.
 */
export function resolveBaseSalary(
  c: ColaboradorRH,
  _salaryOverrides?: Record<string, number>
): number {
  return Number(c.salario || 0);
}


export function computePayrollRows(
  colaboradores: ColaboradorRH[],
  expenses: Expense[],
  folhaAccountId: string | undefined,
  adiantamentoAccountId: string | undefined,
  salaryOverrides: Record<string, number>,
  comissoesPendentes: Comissao[] = [],
  descontosPendentes: DescontoFolha[] = []
) {
  const adiantByColab = new Map<string, number>();
  const folhaByColab = new Map<string, Expense>();
  const comissoesByColab = new Map<string, { total: number; ids: string[] }>();
  const descontosByColab = new Map<string, { total: number; ids: string[] }>();

  expenses.forEach((e) => {
    if (!e.favorecido_id) return;
    if (adiantamentoAccountId && e.plano_contas_id === adiantamentoAccountId) {
      adiantByColab.set(
        e.favorecido_id,
        (adiantByColab.get(e.favorecido_id) || 0) + Number(e.valor_total || 0)
      );
    }
    if (folhaAccountId && e.plano_contas_id === folhaAccountId) {
      if (!folhaByColab.has(e.favorecido_id)) folhaByColab.set(e.favorecido_id, e);
    }
  });

  comissoesPendentes.forEach((c) => {
    const cur = comissoesByColab.get(c.colaborador_id) || { total: 0, ids: [] };
    cur.total += Number(c.valor_calculado || 0);
    cur.ids.push(c.id);
    comissoesByColab.set(c.colaborador_id, cur);
  });

  descontosPendentes.forEach((d) => {
    const cur = descontosByColab.get(d.colaborador_id) || { total: 0, ids: [] };
    cur.total += Number(d.valor || 0);
    cur.ids.push(d.id);
    descontosByColab.set(d.colaborador_id, cur);
  });

  return colaboradores
    .filter((c) => c.ativo)
    .map((c) => {
      const salary = resolveBaseSalary(c, salaryOverrides);
      const adiant = adiantByColab.get(c.id) || 0;
      const com = comissoesByColab.get(c.id) || { total: 0, ids: [] };
      const desc = descontosByColab.get(c.id) || { total: 0, ids: [] };
      const liquido = computeLiquido({
        salary,
        adiant,
        descontos: desc.total,
        comissoes: com.total,
      });
      const existing = folhaByColab.get(c.id);
      return {
        c,
        salary,
        adiant,
        comissoes: com.total,
        comissaoIds: com.ids,
        descontos: desc.total,
        descontoIds: desc.ids,
        liquido,
        existing,
      };
    });
}

export function computeDueDate(month: string, payDay?: string): string {
  const [y, m] = month.split("-").map(Number);
  const day = Math.min(Math.max(parseInt(payDay || "5", 10) || 5, 1), 28);
  return new Date(y, m, day).toISOString().slice(0, 10);
}

export function computeEmissionDate(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return new Date(y, m, 0).toISOString().slice(0, 10);
}
