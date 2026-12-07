import { applyPhoneMask } from '../phone-mask.helper';

describe('applyPhoneMask', () => {
  it('formata celular (11 dígitos) como (00) 00000-0000', () => {
    expect(applyPhoneMask('31999997777')).toBe('(31) 99999-7777');
  });

  it('formata fixo (10 dígitos) como (00) 0000-0000', () => {
    expect(applyPhoneMask('3133334444')).toBe('(31) 3333-4444');
  });

  it('formata parcialmente durante a digitação', () => {
    expect(applyPhoneMask('3')).toBe('(3');
    expect(applyPhoneMask('31')).toBe('(31');
    expect(applyPhoneMask('319')).toBe('(31) 9');
    expect(applyPhoneMask('319999')).toBe('(31) 9999');
    expect(applyPhoneMask('3199997')).toBe('(31) 9999-7');
  });

  it('descarta não dígitos e ignora o que passar de 11 dígitos', () => {
    expect(applyPhoneMask('(31) 99999-7777')).toBe('(31) 99999-7777');
    expect(applyPhoneMask('31999997777000')).toBe('(31) 99999-7777');
  });

  it('string vazia continua vazia', () => {
    expect(applyPhoneMask('')).toBe('');
    expect(applyPhoneMask('abc')).toBe('');
  });
});
