/** Repair UTF-8 read as Latin-1/Windows-1252 in presentation copies only. */
const CP1252 = '€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008dŽ\u008f\u0090‘’“”•–—˜™š›œ\u009džŸ';

export function textoDetran(texto: string): string {
  return texto.replace(/Ã[ \u00a0]s(?=\s+\d{1,2}h)/g, 'às').replace(/Ã\u00a0/g, 'à').replace(/\S+/g, (original) => {
    if (/https?:\/\//i.test(original)) return original;
    let token = original;
    for (let pass = 0; pass < 3 && /[ÃÂâ]/.test(token); pass++) {
      const bytes: number[] = [];
      for (const char of token) {
        const code = char.charCodeAt(0);
        const index = CP1252.indexOf(char);
        if (code <= 255) bytes.push(code);
        else if (index >= 0) bytes.push(128 + index);
        else return token;
      }
      try {
        const decoded = new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(bytes));
        if (decoded === token) break;
        token = decoded;
      } catch { break; }
    }
    return token;
  });
}

/** Leaves identifiers, numbers, source objects and stored responses untouched. */
export function apresentacaoDetran<T>(value: T): T {
  if (typeof value === 'string') return textoDetran(value) as T;
  if (Array.isArray(value)) return value.map(apresentacaoDetran) as T;
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, /url|receipt/i.test(key) ? item : apresentacaoDetran(item)])) as T;
  }
  return value;
}
