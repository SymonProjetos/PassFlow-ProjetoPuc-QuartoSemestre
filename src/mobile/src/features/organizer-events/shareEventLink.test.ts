import { Platform, Share } from 'react-native';
import { shareEventLink } from './shareEventLink';

jest.mock('react-native', () => ({ Platform: { OS: 'web' }, Share: { share: jest.fn() } }));

const clipboard = { writeText: jest.fn() };
beforeEach(() => {
  jest.clearAllMocks();
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { clipboard } });
});

it('copia o link no navegador', async () => {
  (Platform as { OS: string }).OS = 'web';
  clipboard.writeText.mockResolvedValue(undefined);
  await expect(shareEventLink('https://passflow.test/events/1')).resolves.toBe('copied');
  expect(clipboard.writeText).toHaveBeenCalledWith('https://passflow.test/events/1');
});

it('informa falha quando o navegador não disponibiliza cópia', async () => {
  (Platform as { OS: string }).OS = 'web';
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: {} });
  await expect(shareEventLink('https://passflow.test/events/1')).rejects.toThrow('Cópia indisponível');
});

it('usa o compartilhamento nativo no celular', async () => {
  (Platform as { OS: string }).OS = 'ios';
  jest.mocked(Share.share).mockResolvedValue({ action: 'sharedAction', activityType: undefined });
  await expect(shareEventLink('https://passflow.test/events/1')).resolves.toBe('shared');
  expect(Share.share).toHaveBeenCalledWith({ message: 'https://passflow.test/events/1' });
});
