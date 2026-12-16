import { describe, expect, it } from 'vitest';
import { apresentacaoDetran, textoDetran } from './detranTexto';

describe('Detran character presentation', () => {
  it('repairs the saved PTO3935 gravame without changing identifiers', () => {
    expect(textoDetran('Registro de AlienaÃ§Ã£o FiduciÃ¡ria informado por ADEMILAR DE ADM CONS SA 4133108046 em 31/10/2024 Ã\u00a0s 11h29min')).toBe('Registro de Alienação Fiduciária informado por ADEMILAR DE ADM CONS SA 4133108046 em 31/10/2024 às 11h29min');
  });
  it('repairs the space-normalized time accent', () => {
    expect(textoDetran('31/10/2024 Ã s 11h29min')).toBe('31/10/2024 às 11h29min');
  });
  it('preserves already correct text alongside corrupted words', () => {
    expect(textoDetran('Órgão: Nenhuma informaÃ§Ã£o pendente atÃ© esta data — intenção')).toBe('Órgão: Nenhuma informação pendente até esta data — intenção');
    expect(textoDetran('SÃO LUÍS, Agência, R$ 910,14, PTO3935')).toBe('SÃO LUÍS, Agência, R$ 910,14, PTO3935');
  });
  it('repairs Windows-1252 punctuation and repeated encoding', () => {
    expect(textoDetran('Consulta â€“ AlienaÃƒÂ§ÃƒÂ£o')).toBe('Consulta – Alienação');
  });
  it('copies nested responses and preserves source and links', () => {
    const source = { response: [{ gravame: 'AlienaÃ§Ã£o', valor: 100 }], boleto_url: 'https://example.org/Ã§', id: '4133108046' };
    expect(apresentacaoDetran(source)).toEqual({ response: [{ gravame: 'Alienação', valor: 100 }], boleto_url: source.boleto_url, id: source.id });
    expect(source.response[0].gravame).toBe('AlienaÃ§Ã£o');
  });
});
