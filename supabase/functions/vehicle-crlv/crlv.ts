/** Only provider-controlled receipt hosts may be fetched; never accept a browser URL. */
const RECEIPT_HOSTS = new Set([
  "us-central1-infosimples-data.cloudfunctions.net",
  "api.infosimples.com",
  "consultas.infosimples.com",
]);

export function receiptUrl(value: unknown, base?: string): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value, base);
    return url.protocol === "https:" && !url.username && !url.password &&
      (!url.port || url.port === "443") && RECEIPT_HOSTS.has(url.hostname)
      ? url.href : null;
  } catch { return null; }
}

export function canRequestCrlv(roles: boolean[]): boolean {
  return roles.some((role) => role === true);
}

export function endpointCrlv(uf: string): string | null {
  return uf === "MA" ? "detran/ma/crlv" : uf === "TO" ? "detran/to/crlv" : uf === "PA" ? "detran/pa/crlv" : null;
}

/** Ignore campos de versões antigas da tela antes da validação estrita da solicitação. */
export function crlvRequestFields(value: unknown): unknown {
  if (!value || typeof value !== "object" || Array.isArray(value)) return value;
  const { vehicle_id, uf } = value as Record<string, unknown>;
  return { vehicle_id, uf };
}

export function ownerDocument(ownerId: string | null, owners: { id: string; user_id: string | null; cnpj: string | null }[]): string {
  const canonical = owners.find((p) => p.id === ownerId);
  const legacy = owners.filter((p) => p.user_id === ownerId);
  const owner = canonical ?? (legacy.length === 1 ? legacy[0] : undefined);
  const doc = String(owner?.cnpj ?? "").replace(/\D/g, "");
  return [11, 14].includes(doc.length) ? doc : "";
}

export function safeMessage(value: unknown, secrets: string[]): string {
  let text = typeof value === "string" ? value : "Não foi possível obter o CRLV.";
  for (const secret of secrets.filter(Boolean).sort((a, b) => b.length - a.length)) {
    text = text.split(secret).join("[protegido]");
  }
  // Provider errors can contain URLs or credential fields: never relay them.
  text = text.replace(/https?:\/\/\S+/gi, "[link protegido]")
    .replace(/(?:login_senha|pkcs12_pass|token|password|senha)\s*[:=]\s*[^,;\s]+/gi, "credencial protegida");
  return text.slice(0, 800);
}

export function isPdf(bytes: Uint8Array): boolean {
  return bytes.length > 5 && String.fromCharCode(...bytes.slice(0, 5)) === "%PDF-";
}

export function encodeBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(binary);
}

export async function fetchReceiptPdf(start: string, fetcher: typeof fetch = fetch): Promise<Uint8Array> {
  let url = receiptUrl(start);
  if (!url) throw new Error("O endereço do documento não pertence à InfoSimples.");
  for (let step = 0; step < 5; step++) {
    const response = await fetcher(url, { redirect: "manual", signal: AbortSignal.timeout(20000) });
    if (response.status >= 300 && response.status < 400) {
      const next = receiptUrl(response.headers.get("location"), url);
      if (!next) throw new Error("O documento redirecionou para um endereço não autorizado.");
      url = next;
      continue;
    }
    if (!response.ok) throw new Error(`O arquivo do CRLV não pôde ser recuperado (HTTP ${response.status}).`);
    if (Number(response.headers.get("content-length")) > 10_000_000) throw new Error("O arquivo excede o tamanho permitido.");
    const reader = response.body?.getReader();
    if (!reader) throw new Error("O arquivo retornou vazio.");
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 10_000_000) { await reader.cancel(); throw new Error("O arquivo excede o tamanho permitido."); }
      chunks.push(value);
    }
    const bytes = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
    if (isPdf(bytes)) return bytes;
    // Some receipts wrap the original PDF; do not turn an HTML summary into a CRLV.
    const html = new TextDecoder().decode(bytes);
    const embedded = html.match(/data:application\/pdf;base64,([A-Za-z0-9+/=\r\n]+)/i);
    if (embedded) {
      const decoded = Uint8Array.from(atob(embedded[1].replace(/\s/g, "")), (c) => c.charCodeAt(0));
      if (isPdf(decoded)) return decoded;
    }
    const candidates = [...html.matchAll(/<(iframe|embed|object|a)\b[^>]*\b(?:src|data|href)\s*=\s*["']([^"']+)["']/gi)];
    const next = candidates.map((match) => ({ tag: match[1], href: match[2].replace(/&amp;/g, "&") }))
      .filter((x) => x.tag.toLowerCase() !== "a" || /\.pdf(?:[?#]|$)/i.test(x.href))
      .map((x) => receiptUrl(x.href, url)).find((x) => x && x !== url);
    if (!next) throw new Error("A InfoSimples retornou uma visualização sem o PDF do CRLV; o documento não foi disponibilizado para download.");
    url = next;
  }
  throw new Error("Não foi possível localizar o PDF do CRLV no retorno da InfoSimples.");
}