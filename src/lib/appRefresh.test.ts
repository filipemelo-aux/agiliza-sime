import { appAssetUrl } from "./appRefresh";

describe("appAssetUrl", () => {
  it("mantém módulos da aplicação e remove apenas o timestamp do HMR", () => {
    expect(appAssetUrl("/src/pages/AdminFinancial.tsx?t=123&import=1#modulo"))
      .toBe(`${window.location.origin}/src/pages/AdminFinancial.tsx?import=1`);
  });

  it("inclui dependências e bundles, mas ignora recursos externos e dados da tela", () => {
    expect(appAssetUrl("/@oj-deps/react.mjs?v=abc")).toContain("/@oj-deps/react.mjs?v=abc");
    expect(appAssetUrl("/assets/index-123.js")).toContain("/assets/index-123.js");
    expect(appAssetUrl("https://externo.example/assets/index.js")).toBeNull();
    expect(appAssetUrl("/rest/v1/invoices")).toBeNull();
  });
});
