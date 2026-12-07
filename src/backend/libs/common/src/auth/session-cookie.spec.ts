import { readSessionCookieSettings, SESSION_COOKIE_DEFAULT_NAME } from './session-cookie';

/** Simula o ambiente: só as variáveis declaradas existem. */
const env = (vars: Record<string, string>) => (key: string) => vars[key];

describe('readSessionCookieSettings — cookie de sessão por ambiente (RF-102)', () => {
  describe('padrões', () => {
    it('sem nenhuma variável, usa os padrões seguros de desenvolvimento', () => {
      expect(readSessionCookieSettings(env({}))).toEqual({
        name: SESSION_COOKIE_DEFAULT_NAME,
        sameSite: 'lax',
        secure: false,
        domain: undefined,
        expiresInSeconds: 3600,
      });
    });

    it('em produção o Secure liga sozinho', () => {
      expect(readSessionCookieSettings(env({ NODE_ENV: 'production' })).secure).toBe(true);
    });

    it('acompanha a validade do JWT', () => {
      expect(
        readSessionCookieSettings(env({ JWT_EXPIRES_IN_SECONDS: '900' })).expiresInSeconds,
      ).toBe(900);
    });
  });

  describe('homologação e outros ambientes', () => {
    it('aceita HTTPS sem estar em produção', () => {
      const settings = readSessionCookieSettings(
        env({ SESSION_COOKIE_SECURE: 'true', SESSION_COOKIE_DOMAIN: '.homolog.passflow.com' }),
      );

      expect(settings.secure).toBe(true);
      expect(settings.domain).toBe('.homolog.passflow.com');
    });

    it('permite desligar o Secure mesmo em produção (atrás de um proxy que termina o TLS)', () => {
      const settings = readSessionCookieSettings(
        env({ NODE_ENV: 'production', SESSION_COOKIE_SECURE: 'false' }),
      );

      expect(settings.secure).toBe(false);
    });

    it('permite separar os ambientes pelo nome do cookie no mesmo domínio', () => {
      expect(readSessionCookieSettings(env({ SESSION_COOKIE_NAME: 'passflow_homolog' })).name).toBe(
        'passflow_homolog',
      );
    });

    it.each(['strict', 'lax'])('aceita SameSite=%s', (valor) => {
      expect(readSessionCookieSettings(env({ SESSION_COOKIE_SAMESITE: valor })).sameSite).toBe(
        valor,
      );
    });

    it('aceita SameSite=none quando o Secure está ligado (site em outro domínio)', () => {
      const settings = readSessionCookieSettings(
        env({ SESSION_COOKIE_SAMESITE: 'none', SESSION_COOKIE_SECURE: 'true' }),
      );

      expect(settings).toMatchObject({ sameSite: 'none', secure: true });
    });

    it.each([
      ['TRUE', true],
      ['1', true],
      ['yes', true],
      ['False', false],
      ['0', false],
      ['no', false],
    ])('entende SESSION_COOKIE_SECURE=%s', (valor, esperado) => {
      expect(readSessionCookieSettings(env({ SESSION_COOKIE_SECURE: valor })).secure).toBe(
        esperado,
      );
    });

    it('variável vazia cai no padrão, em vez de virar valor inválido', () => {
      const settings = readSessionCookieSettings(
        env({ SESSION_COOKIE_SAMESITE: '', SESSION_COOKIE_SECURE: '', SESSION_COOKIE_NAME: '' }),
      );

      expect(settings).toMatchObject({
        name: SESSION_COOKIE_DEFAULT_NAME,
        sameSite: 'lax',
        secure: false,
      });
    });
  });

  describe('configuração inválida derruba a subida do serviço', () => {
    it('recusa SameSite=none sem Secure (o navegador descartaria o cookie)', () => {
      expect(() => readSessionCookieSettings(env({ SESSION_COOKIE_SAMESITE: 'none' }))).toThrow(
        /exige SESSION_COOKIE_SECURE=true/,
      );
    });

    it('recusa SameSite desconhecido', () => {
      expect(() => readSessionCookieSettings(env({ SESSION_COOKIE_SAMESITE: 'sempre' }))).toThrow(
        /SESSION_COOKIE_SAMESITE inválido/,
      );
    });

    it('recusa Secure que não é booleano', () => {
      expect(() => readSessionCookieSettings(env({ SESSION_COOKIE_SECURE: 'talvez' }))).toThrow(
        /SESSION_COOKIE_SECURE inválido/,
      );
    });
  });
});
