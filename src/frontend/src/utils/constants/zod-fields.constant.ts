import { cnpj, cpf } from 'cpf-cnpj-validator';
import { z } from 'zod';
import { defaultErrorMessage } from '@/utils/constants/default-error-message.constant';
import { clearMask } from '@/utils/helpers/clear-mask.helper';

/**
 * Campos reaproveitados pelos formulários.
 * Os limites repetem as regras dos DTOs do identity-service: o navegador avisa
 * antes de gastar uma chamada, e o backend continua sendo quem decide.
 */

/** Limites do RegisterDto / UpdateProfileDto. */
export const NAME_MIN = 2;
export const NAME_MAX = 120;
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72; // limite do bcrypt

export const requiredString = (message = defaultErrorMessage) =>
  z.string({ message }).trim().nonempty({ message });

export const nameField = () =>
  requiredString('Informe o nome')
    .min(NAME_MIN, `O nome precisa ter ao menos ${NAME_MIN} caracteres`)
    .max(NAME_MAX, `O nome pode ter no máximo ${NAME_MAX} caracteres`);

export const emailField = () =>
  requiredString('Informe o e-mail').pipe(z.email({ message: 'Informe um e-mail válido' }));

export const passwordField = () =>
  z
    .string({ message: 'Informe a senha' })
    .min(PASSWORD_MIN, `A senha precisa ter ao menos ${PASSWORD_MIN} caracteres`)
    .max(PASSWORD_MAX, `A senha pode ter no máximo ${PASSWORD_MAX} caracteres`);

/**
 * CPF ou CNPJ com máscara: confere os dígitos verificadores com a mesma
 * biblioteca usada no identity-service (cpf-cnpj-validator).
 */
export const documentField = () =>
  requiredString('Informe o CPF ou CNPJ').refine(
    (valor) => {
      const digitos = clearMask(valor);
      return digitos.length === 11 ? cpf.isValid(digitos) : cnpj.isValid(digitos);
    },
    { message: 'Informe um CPF ou CNPJ válido' },
  );
