const brlFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

/**
 * Converte valor inteiro em centavos (ex.: 12345) para Real formatado ("R$ 123,45").
 * Toda aritmética financeira deve ocorrer em centavos inteiros antes de formatar.
 */
export function formatCurrency(cents: number): string {
  if (typeof cents !== 'number' || Number.isNaN(cents)) return 'R$ 0,00';
  return brlFormatter.format(cents / 100);
}

