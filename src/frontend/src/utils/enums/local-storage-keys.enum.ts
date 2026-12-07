/**
 * Chaves gravadas no localStorage do navegador.
 *
 * A sessão NÃO entra aqui: o JWT fica num cookie `HttpOnly` que o JavaScript
 * não enxerga. Só guardamos o que é inofensivo se vazar.
 */
export enum LocalStorageKeys {
  /** Último e-mail usado, quando "Lembrar de mim" fica marcado. */
  REMEMBERED_EMAIL = 'passflow.email',
}
