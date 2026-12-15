import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

function appAssetUrl(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl, window.location.origin);
    if (url.origin !== window.location.origin) return null;
    const isAppAsset = url.pathname.startsWith("/src/")
      || url.pathname.startsWith("/@")
      || url.pathname.startsWith("/assets/")
      || /\.(?:m?js|css)$/.test(url.pathname);
    if (!isAppAsset) return null;
    // O timestamp do HMR não pode ficar preso ao módulo que será usado após a recarga.
    url.searchParams.delete("t");
    url.hash = "";
    return url.href;
  } catch {
    return null;
  }
}

async function primeAppAssets(html: string) {
  const parsed = new DOMParser().parseFromString(html, "text/html");
  const declaredAssets = Array.from(
    parsed.querySelectorAll("script[src], link[rel='modulepreload'][href], link[rel='stylesheet'][href]"),
  ).map((element) => element.getAttribute("src") || element.getAttribute("href") || "");
  const loadedAssets = performance.getEntriesByType("resource").map((entry) => entry.name);
  const urls = Array.from(new Set(
    [...declaredAssets, ...loadedAssets]
      .map(appAssetUrl)
      .filter((url): url is string => !!url),
  ));

  // cache: "reload" equivale ao Ctrl+Shift+R para cada módulo, inclusive os lazy-loaded.
  // Consumir o corpo é necessário: só aguardar os headers não garante atualizar o cache HTTP.
  const queue = [...urls];
  const workers = Array.from({ length: Math.min(8, queue.length) }, async () => {
    while (queue.length) {
      const url = queue.shift()!;
      try {
        const response = await fetch(url, { cache: "reload", credentials: "same-origin" });
        if (response.ok) await response.arrayBuffer();
      } catch { /* a navegação abaixo ainda tenta recuperar o módulo */ }
    }
  });
  await Promise.all(workers);
}

/** Recarrega o sistema limpando caches, cookies e armazenamento local (mantém a sessão de login). */
export function HardRefreshButton() {
  const [busy, setBusy] = useState(false);

  const run = async () => {
    setBusy(true);
    try {
      // Preserva apenas a sessão de login para não deslogar o usuário
      const keep: Record<string, string> = {};
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i)!;
        if (k.startsWith("sb-") && k.endsWith("-auth-token")) keep[k] = localStorage.getItem(k)!;
      }
      localStorage.clear();
      Object.entries(keep).forEach(([k, v]) => localStorage.setItem(k, v));
      sessionStorage.clear();

      document.cookie.split(";").forEach((c) => {
        const name = c.split("=")[0].trim();
        if (!name || (name.startsWith("sb-") && name.includes("auth-token"))) return;
        document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
      });

      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      if ("serviceWorker" in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
    } catch (e) {
      console.error("Falha ao limpar dados locais:", e);
    }
    // Força o navegador a baixar de novo a página principal e os arquivos do sistema
    try {
      const res = await fetch(`/version.json?t=${Date.now()}`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (data?.version) localStorage.setItem("app_version", data.version);
      }
      const html = await (await fetch(`/?_hard_refresh=${Date.now()}`, { cache: "reload" })).text();
      await primeAppAssets(html);
    } catch { /* segue para o recarregamento */ }
    const url = new URL(window.location.href);
    url.searchParams.set("_v", Date.now().toString());
    window.location.replace(url.toString());
  };

  return (
    <Button variant="ghost" size="icon" onClick={run} disabled={busy} title="Atualizar sistema">
      <RefreshCw className={`w-5 h-5 ${busy ? "animate-spin" : ""}`} />
    </Button>
  );
}
