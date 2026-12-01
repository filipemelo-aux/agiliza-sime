import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { canRequestCrlv, crlvRequestFields, endpointCrlv, ownerDocument, receiptUrl, fetchReceiptPdf, encodeBase64, safeMessage } from "../../../supabase/functions/vehicle-crlv/crlv";
import { crlvBlob } from "./crlvDownload";

const host = "https://us-central1-infosimples-data.cloudfunctions.net";
const pdf = new TextEncoder().encode("%PDF-1.4\nfixture\n%%EOF");
beforeAll(() => vi.stubGlobal("AbortSignal", { timeout: () => new AbortController().signal }));
afterAll(() => vi.unstubAllGlobals());

describe("CRLV estadual manual", () => {
  it("usa o serviço do Maranhão sem exigir Gov.br", () => {
    expect(endpointCrlv("MA")).toBe("detran/ma/crlv");
  });
  it("usa o serviço do Tocantins sem exigir Gov.br", () => {
    expect(endpointCrlv("TO")).toBe("detran/to/crlv");
  });
  it("não consulta outros estados por um serviço incorreto", () => {
    expect(endpointCrlv("GO")).toBeNull();
  });
  it("ignora a autorização legada sem confundir a UF da consulta", () => {
    expect(crlvRequestFields({ vehicle_id: "veiculo", uf: "TO", consent: true })).toEqual({ vehicle_id: "veiculo", uf: "TO" });
    expect(crlvRequestFields({ vehicle_id: "veiculo", uf: "MA" })).toEqual({ vehicle_id: "veiculo", uf: "MA" });
  });
  it("recupera CNPJ do proprietário canônico e não de outro cadastro", () => {
    expect(ownerDocument("selected", [
      { id: "other", user_id: "selected", cnpj: "23662751000179" },
      { id: "selected", user_id: null, cnpj: "23662751000250" },
    ])).toBe("23662751000250");
  });
  it("aceita CPF do proprietário e recusa vínculos antigos ambíguos", () => {
    expect(ownerDocument("selected", [{ id: "selected", user_id: null, cnpj: "111.222.333-44" }])).toBe("11122233344");
    expect(ownerDocument("legacy", [
      { id: "a", user_id: "legacy", cnpj: "23662751000179" },
      { id: "b", user_id: "legacy", cnpj: "23662751000250" },
    ])).toBe("");
  });
  it("exige uma permissão operacional validada no servidor", () => {
    expect(canRequestCrlv([false, false, false])).toBe(false);
    expect(canRequestCrlv([false, false, true])).toBe(true);
  });
  it("bloqueia SSRF, HTTP, credenciais na URL e hosts parecidos", () => {
    for (const url of ["http://127.0.0.1", "https://api.infosimples.com.evil.test/a", "https://user:pass@api.infosimples.com/a", "http://api.infosimples.com/a"]) expect(receiptUrl(url)).toBeNull();
    expect(receiptUrl(`${host}/receipt.pdf`)).toBe(`${host}/receipt.pdf`);
  });
  it("baixa o PDF do recibo sem chamar novamente o serviço de consulta", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(pdf));
    expect(Array.from(await fetchReceiptPdf(`${host}/receipt.pdf`, fetcher))).toEqual(Array.from(pdf));
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher.mock.calls[0][0]).toBe(`${host}/receipt.pdf`);
    expect(crlvBlob(encodeBase64(pdf)).size).toBe(pdf.length);
  });
  it("encontra PDF dentro de uma página de visualização", async () => {
    const fetcher = vi.fn().mockResolvedValueOnce(new Response('<iframe src="/original.pdf"></iframe>'))
      .mockResolvedValueOnce(new Response(pdf));
    expect(Array.from(await fetchReceiptPdf(`${host}/receipt`, fetcher))).toEqual(Array.from(pdf));
    expect(fetcher.mock.calls[1][0]).toBe(`${host}/original.pdf`);
  });
  it("não confunde relatório HTML com CRLV", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response("<html>Resumo de débitos</html>"));
    await expect(fetchReceiptPdf(`${host}/receipt`, fetcher)).rejects.toThrow("sem o PDF do CRLV");
  });
  it("bloqueia redirecionamento do documento para endereço não autorizado", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(null, { status: 302, headers: { location: "http://127.0.0.1/private" } }));
    await expect(fetchReceiptPdf(`${host}/receipt`, fetcher)).rejects.toThrow("não autorizado");
    expect(fetcher).toHaveBeenCalledTimes(1);
  });
  it("remove segredos e links dos erros retornados", () => {
    expect(safeMessage("falha secret123 https://example.com/private", ["secret123"])).toBe("falha [protegido] [link protegido]");
  });
});