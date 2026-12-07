import { render, screen, waitFor } from '@testing-library/react';
import { QrCamera } from '../QrCamera';

const getUserMedia = jest.fn();
beforeEach(() => {
  jest.clearAllMocks();
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia } });
  jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
  jest.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue();
});
afterEach(() => jest.restoreAllMocks());

it('não pede acesso à câmera antes da ação do operador', () => {
  render(<QrCamera active={false} paused={false} onCode={jest.fn()} />);
  expect(getUserMedia).not.toHaveBeenCalled();
});

it('permite seguir com código manual quando a permissão é negada', async () => {
  getUserMedia.mockRejectedValue(new DOMException('denied', 'NotAllowedError'));
  render(<QrCamera active paused={false} onCode={jest.fn()} />);
  expect(await screen.findByRole('alert')).toHaveTextContent('Acesso à câmera não autorizado');
});

it('libera a câmera ao sair da tela', async () => {
  const stop = jest.fn();
  getUserMedia.mockResolvedValue({ getTracks: () => [{ stop }] });
  const { unmount } = render(<QrCamera active paused={false} onCode={jest.fn()} />);
  await waitFor(() => expect(HTMLMediaElement.prototype.play).toHaveBeenCalled());
  unmount();
  expect(stop).toHaveBeenCalledTimes(1);
});

it('desativa a captura e remove a orientação de leitura ao desligar a câmera', async () => {
  const stop = jest.fn();
  getUserMedia.mockResolvedValue({ getTracks: () => [{ stop }] });
  const { rerender } = render(<QrCamera active paused={false} onCode={jest.fn()} />);
  await screen.findByText('Posicione o QR Code dentro da área');
  rerender(<QrCamera active={false} paused={false} onCode={jest.fn()} />);
  expect(screen.queryByText('Posicione o QR Code dentro da área')).not.toBeInTheDocument();
  expect(stop).toHaveBeenCalledTimes(1);
});

it('libera uma permissão que termina de abrir depois da desmontagem', async () => {
  const stop = jest.fn();
  let resolve!: (value: unknown) => void;
  getUserMedia.mockReturnValue(new Promise(done => { resolve = done; }));
  const { unmount } = render(<QrCamera active paused={false} onCode={jest.fn()} />);
  unmount();
  resolve({ getTracks: () => [{ stop }] });
  await waitFor(() => expect(stop).toHaveBeenCalledTimes(1));
});
