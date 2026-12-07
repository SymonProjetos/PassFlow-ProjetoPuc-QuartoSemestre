import { createScanGuard } from './scan-guard';

describe('createScanGuard', () => {
  let clock = 0;
  const now = () => clock;

  beforeEach(() => {
    clock = 0;
  });

  it('só deixa uma validação por vez', () => {
    const guard = createScanGuard(4000, now);
    expect(guard.tryAcquire('A')).toBe(true);
    expect(guard.tryAcquire('A')).toBe(false); // a câmera lê o mesmo QR de novo
    expect(guard.tryAcquire('B')).toBe(false); // outro QR, mas ainda validando
  });

  it('ignora o MESMO código logo depois do resultado (evita vermelho falso)', () => {
    const guard = createScanGuard(4000, now);
    guard.tryAcquire('A');
    clock = 1000;
    guard.release();
    clock = 3000; // 2s depois de fechar o resultado
    expect(guard.tryAcquire('A')).toBe(false);
  });

  it('aceita o mesmo código depois do intervalo', () => {
    const guard = createScanGuard(4000, now);
    guard.tryAcquire('A');
    guard.release();
    clock = 4000;
    expect(guard.tryAcquire('A')).toBe(true);
  });

  it('aceita outro código imediatamente após liberar', () => {
    const guard = createScanGuard(4000, now);
    guard.tryAcquire('A');
    guard.release();
    expect(guard.tryAcquire('B')).toBe(true);
  });

  it('código DIGITADO valida mesmo dentro do intervalo (intenção do operador)', () => {
    const guard = createScanGuard(4000, now);
    guard.tryAcquire('A');
    guard.release();
    clock = 1000;
    expect(guard.tryAcquire('A')).toBe(false); // câmera: ignora
    expect(guard.tryAcquire('A', { manual: true })).toBe(true); // digitado: valida
  });

  it('código digitado ainda respeita "uma validação por vez"', () => {
    const guard = createScanGuard(4000, now);
    guard.tryAcquire('A');
    expect(guard.tryAcquire('B', { manual: true })).toBe(false);
  });

  it('o intervalo conta a partir de quando o resultado sai da tela, não da leitura', () => {
    const guard = createScanGuard(4000, now);
    guard.tryAcquire('A');
    clock = 10_000; // resultado ficou muito tempo na tela
    guard.release();
    clock = 11_000;
    expect(guard.tryAcquire('A')).toBe(false);
  });
});
