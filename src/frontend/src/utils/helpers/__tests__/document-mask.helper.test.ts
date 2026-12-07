import { clearMask } from '@/utils/helpers/clear-mask.helper';
import { applyDocumentMask } from '@/utils/helpers/document-mask.helper';

describe('Máscara de CPF/CNPJ (RF-101)', () => {
  it('formata CPF com 11 dígitos', () => {
    expect(applyDocumentMask('11144477735')).toBe('111.444.777-35');
  });

  it('formata CNPJ com 14 dígitos', () => {
    expect(applyDocumentMask('11222333000181')).toBe('11.222.333/0001-81');
  });

  it('formata enquanto o usuário digita', () => {
    expect(applyDocumentMask('111')).toBe('111');
    expect(applyDocumentMask('1114')).toBe('111.4');
    expect(applyDocumentMask('1114447')).toBe('111.444.7');
  });

  it('ignora caracteres não numéricos e o excesso de dígitos', () => {
    expect(applyDocumentMask('11.222.333/0001-81999')).toBe('11.222.333/0001-81');
  });

  it('clearMask devolve apenas os dígitos, como o backend guarda', () => {
    expect(clearMask('111.444.777-35')).toBe('11144477735');
  });
});
