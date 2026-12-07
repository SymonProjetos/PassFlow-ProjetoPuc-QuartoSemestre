/** Remove tudo que não for dígito (CPF/CNPJ digitado com máscara). */
export const clearMask = (value: string) => value.replace(/\D/g, '');
