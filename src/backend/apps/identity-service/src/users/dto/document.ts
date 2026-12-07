import { Transform } from 'class-transformer';
import { registerDecorator, ValidationOptions } from 'class-validator';
import { cnpj, cpf } from 'cpf-cnpj-validator';

/**
 * Normaliza CPF/CNPJ para apenas dígitos antes da validação: o usuário digita
 * com máscara ("123.456.789-09") e o banco guarda sempre no formato cru.
 */
export const OnlyDigits = () =>
  Transform(({ value }) => (typeof value === 'string' ? value.replace(/\D/g, '') : value));

/**
 * Valida CPF (11 dígitos) ou CNPJ (14 dígitos) conferindo os dígitos
 * verificadores — a mesma biblioteca usada no cliente web (cpf-cnpj-validator),
 * para que as duas pontas recusem exatamente os mesmos documentos.
 */
export function IsCpfOrCnpj(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isCpfOrCnpj',
      target: object.constructor,
      propertyName,
      options: validationOptions,
      validator: {
        validate(value: unknown) {
          if (typeof value !== 'string') return false;
          return value.length === 11 ? cpf.isValid(value) : cnpj.isValid(value);
        },
        defaultMessage() {
          return `${propertyName} deve ser um CPF ou CNPJ válido`;
        },
      },
    });
  };
}
