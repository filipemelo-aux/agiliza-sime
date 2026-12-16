const PREPARATION_TIMEOUT_MS = 15_000;
let refreshPromise: Promise<void> | null = null;

export function appAssetUrl(rawUrl: string): string | null {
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

  // Consumir o corpo garante que o navegador conclua a atualização do cache HTTP.
  const queue = [...urls];
  const workers = Array.from({ length: Math.min(8, queue.length) }, async () => {
    while (queue.length) {
      const url = queue.shift()!;
      try {
        const response = await fetch(url, { cache: "reload", credentials: "same-origin" });
        if (response.ok) await response.arrayBuffer();
      } catch { /* a recarga abaixo ainda tenta recuperar o módulo */ }
    }
  });
  await Promise.all(workers);
}

function preserveSessionAndClearLocalData() {
  const keep: Record<string, string> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)!;
    if (key.startsWith("sb-") && key.endsWith("-auth-token")) keep[key] = localStorage.getItem(key)!;
  }
  localStorage.clear();
  Object.entries(keep).forEach(([key, value]) => localStorage.setItem(key, value));
  sessionStorage.clear();

  document.cookie.split(";").forEach((cookie) => {
    const name = cookie.split("=")[0].trim();
    if (!name || (name.startsWith("sb-") && name.includes("auth-token"))) return;
    document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
  });
}

async function prepareApplicationRefresh(version?: string) {
  try {
    preserveSessionAndClearLocalData();
    if (version) localStorage.setItem("app_version", version);

    if ("caches" in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((key) => caches.delete(key)));
    }
    if ("serviceWorker" in navigator) {
      const registrations = await navigator.serviceWorker.getRegistrations();
      await Promise.all(registrations.map((registration) => registration.unregister()));
    }
  } catch (error) {
    console.error("Falha ao limpar dados locais:", error);
  }

  try {
    const versionResponse = await fetch(`/version.json?t=${Date.now()}`, { cache: "no-store" });
    if (versionResponse.ok) {
      const data = await versionResponse.json();
      if (data?.version) localStorage.setItem("app_version", data.version);
    }

    // Atualizar a URL exata que será recarregada evita uma navegação comum usando HTML antigo.
    const pageResponse = await fetch(window.location.href, {
      cache: "reload",
      credentials: "same-origin",
    });
    if (pageResponse.ok) await primeAppAssets(await pageResponse.text());
  } catch { /* a recarga real abaixo ainda força a revalidação dos arquivos */ }
}

async function withTimeout(promise: Promise<void>, milliseconds: number) {
  let timeoutId: number | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timeoutId = window.setTimeout(() => reject(new Error("Tempo de preparação esgotado")), milliseconds);
  });
  try {
    await Promise.race([promise, timeout]);
  } finally {
    if (timeoutId !== undefined) window.clearTimeout(timeoutId);
  }
}

/** Recarrega de verdade a página atual após revalidar o HTML e os módulos já utilizados. */
export function refreshApplication(version?: string): Promise<void> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        await withTimeout(prepareApplicationRefresh(version), PREPARATION_TIMEOUT_MS);
      } catch { /* nenhum download pode impedir a atualização */ }
      window.location.reload();
    })();
  }
  return refreshPromise;
}
