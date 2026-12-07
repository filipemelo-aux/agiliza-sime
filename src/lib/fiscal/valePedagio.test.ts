import { describe, it, expect } from "vitest";
import { validarValesPedagio, novoValePedagio } from "./valePedagio";

const emit = "11222333000181";
const base = { ...novoValePedagio("tag_empresa"), fornecedor_cnpj: "11444777000161", comprovante: "123", valor: "150,00" };

describe("vale-pedágio", () => {
  it("TAG da empresa completa passa", () => expect(validarValesPedagio([base], emit)).toEqual([]));
  it("exige CNPJ válido da operadora", () => expect(validarValesPedagio([{ ...base, fornecedor_cnpj: "11444777000100" }], emit).length).toBe(1));
  it("exige comprovante e valor", () => expect(validarValesPedagio([{ ...base, comprovante: "", valor: "" }], emit).length).toBe(2));
  it("embarcador exige documento do pagador", () => {
    const v = { ...novoValePedagio("embarcador"), dispositivo: "tag", fornecedor_cnpj: "11444777000161", comprovante: "9", valor: "10" };
    expect(validarValesPedagio([v], emit).length).toBe(1);
    expect(validarValesPedagio([{ ...v, pagador_documento: emit }], emit).length).toBe(1);
    expect(validarValesPedagio([{ ...v, pagador_documento: "11444777000161" }], emit)).toEqual([]);
  });
});
