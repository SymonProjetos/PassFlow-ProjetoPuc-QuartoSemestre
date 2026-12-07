import { Transform } from 'class-transformer';

/**
 * Remove espaços nas pontas antes da validação. Sem isso, um nome só com espaços
 * passa no @MinLength e vira "" no `trim` do schema, derrubando o save com 500.
 */
export const Trim = () =>
  Transform(({ value }) => (typeof value === 'string' ? value.trim() : value));
