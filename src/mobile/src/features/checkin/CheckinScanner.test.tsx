import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { ApiError } from '@/services/api';
import { validateTicket } from '@/services/checkin';
import { CheckinScanner } from './CheckinScanner';

// A câmera de verdade não existe no Jest: guardamos as props para simular leituras.
const mockCamera: { props: Record<string, any> | null } = { props: null };
const mockPermission = { granted: true, canAskAgain: true };

jest.mock('@expo/vector-icons', () => ({
  MaterialCommunityIcons: () => null,
  Ionicons: () => null,
}));

jest.mock('expo-camera', () => {
  const { View } = require('react-native');
  return {
    CameraView: (props: Record<string, unknown>) => {
      mockCamera.props = props;
      return <View testID="camera" />;
    },
    useCameraPermissions: () => [mockPermission, jest.fn()],
  };
});
jest.mock('expo-haptics', () => ({
  notificationAsync: jest.fn(() => Promise.resolve()),
  NotificationFeedbackType: { Success: 'success', Warning: 'warning', Error: 'error' },
}));
jest.mock('react-native-safe-area-context', () =>
  require('react-native-safe-area-context/jest/mock').default,
);
jest.mock('@/services/checkin', () => ({ validateTicket: jest.fn() }));
jest.mock('@/services/events', () => ({
  getEvent: jest.fn(() =>
    Promise.resolve({ id: 'evt1', sectors: [{ id: 's1', name: 'Pista' }] }),
  ),
}));

const validate = validateTicket as jest.MockedFunction<typeof validateTicket>;
const ticket = {
  id: 't1',
  code: 'qr-1',
  eventId: 'evt1',
  sectorId: 's1',
  seatId: null,
  usedAt: null,
};

async function renderScanner(activate = true) {
  await render(
    <CheckinScanner eventId="evt1" eventTitle="Show de Teste" onChangeEvent={jest.fn()} />,
  );
  await act(async () => {
    await Promise.resolve();
  });
  if (activate) await fireEvent.press(screen.getByTestId('activate-camera'));
}

/** Simula a câmera lendo um QR code. */
async function scan(data: string) {
  await act(async () => {
    mockCamera.props?.onBarcodeScanned?.({ data, type: 'qr' });
  });
}

describe('<CheckinScanner /> — Validação de Entrada (RF-117/RF-118)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    validate.mockReset();
    mockCamera.props = null;
    mockPermission.granted = true;
  });
  afterEach(() => jest.useRealTimers());

  it('ativa a câmera ao entrar pelo botão da portaria e permite desligá-la', async () => {
    await render(
      <CheckinScanner
        eventId="evt1"
        eventTitle="Show de Teste"
        onChangeEvent={jest.fn()}
        startCameraOnOpen
      />,
    );

    expect(await screen.findByTestId('camera')).toBeOnTheScreen();
    await fireEvent.press(screen.getByText('Desativar câmera'));
    expect(screen.queryByTestId('camera')).toBeNull();
  });

  it('mostra o evento selecionado e liga a câmera lendo só QR', async () => {
    await renderScanner(false);
    expect(screen.queryByTestId('camera')).toBeNull();
    await fireEvent.press(screen.getByTestId('activate-camera'));
    expect(screen.getByTestId('event-title')).toHaveTextContent('Show de Teste');
    expect(mockCamera.props?.barcodeScannerSettings).toEqual({ barcodeTypes: ['qr'] });
  });

  it('ingresso válido → tela verde com o setor e contador de liberados', async () => {
    validate.mockResolvedValue({ allowed: true, ticket });
    await renderScanner();

    await scan('qr-1');

    await waitFor(() => {
      expect(validate).toHaveBeenCalledWith('qr-1', 'evt1');
      expect(screen.getByTestId('feedback-overlay')).toHaveTextContent(/Entrada liberada/);
    });
    expect(screen.getByText('Setor Pista')).toBeOnTheScreen();
    expect(screen.getByTestId('stat-allowed')).toHaveTextContent('1');
  });

  it('ingresso já utilizado → tela vermelha e contador de bloqueados', async () => {
    validate.mockResolvedValue({ allowed: false, reason: 'already_used', usedAt: null });
    await renderScanner();

    await scan('qr-1');

    await waitFor(() => {
      expect(screen.getByTestId('feedback-overlay')).toHaveTextContent(/Ingresso já utilizado/);
    });
    expect(screen.getByTestId('stat-denied')).toHaveTextContent('1');
  });

  it('enquanto o resultado está na tela, a câmera para de ler (sem chamadas repetidas)', async () => {
    validate.mockResolvedValue({ allowed: true, ticket });
    await renderScanner();

    await scan('qr-1');
    await waitFor(() => {
      expect(mockCamera.props?.onBarcodeScanned).toBeUndefined();
    });
    expect(validate).toHaveBeenCalledTimes(1);
  });

  it('o resultado some sozinho e volta a ler', async () => {
    validate.mockResolvedValue({ allowed: true, ticket });
    await renderScanner();
    await scan('qr-1');
    await waitFor(() => {
      expect(screen.getByTestId('feedback-overlay')).toBeTruthy();
    });

    await act(async () => {
      jest.advanceTimersByTime(2000);
    });

    expect(screen.queryByTestId('feedback-overlay')).toBeNull();
    expect(mockCamera.props?.onBarcodeScanned).toEqual(expect.any(Function));
  });

  it('o mesmo QR ainda na frente da câmera não vira um vermelho falso', async () => {
    validate.mockResolvedValue({ allowed: true, ticket });
    await renderScanner();
    await scan('qr-1');
    await waitFor(() => {
      expect(screen.getByTestId('feedback-overlay')).toBeTruthy();
    });
    await act(async () => {
      jest.advanceTimersByTime(2000);
    });

    await scan('qr-1'); // o cliente ainda não tirou o celular da frente

    expect(validate).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('feedback-overlay')).toBeNull();
  });

  it('tocar no resultado fecha na hora', async () => {
    validate.mockResolvedValue({ allowed: false, reason: 'not_found' });
    await renderScanner();
    await scan('qr-falso');
    await waitFor(() => {
      expect(screen.getByTestId('feedback-overlay')).toBeTruthy();
    });

    await fireEvent.press(screen.getByTestId('feedback-overlay'));

    expect(screen.queryByTestId('feedback-overlay')).toBeNull();
  });

  it('sem internet → aviso amarelo e NÃO conta nos contadores', async () => {
    validate.mockRejectedValue(new ApiError(0, 'Sem conexão'));
    await renderScanner();

    await scan('qr-1');

    await waitFor(() => {
      expect(screen.getByText('Sem conexão')).toBeOnTheScreen();
    });
    expect(screen.getByTestId('stat-allowed')).toHaveTextContent('0');
    expect(screen.getByTestId('stat-denied')).toHaveTextContent('0');
  });

  it('valida digitando o código quando o QR não lê', async () => {
    validate.mockResolvedValue({ allowed: true, ticket });
    await renderScanner(false);
    expect(screen.getByTestId('manual-code-submit')).toBeDisabled();

    await fireEvent.changeText(screen.getByTestId('manual-code-input'), '  QR-1 ');
    await fireEvent.press(screen.getByTestId('manual-code-submit'));

    await waitFor(() => {
      expect(validate).toHaveBeenCalledWith('qr-1', 'evt1');
      expect(screen.getByTestId('feedback-overlay')).toHaveTextContent(/Entrada liberada/);
    });
  });

  it('digitar o mesmo código logo depois do resultado valida de novo (não é ignorado)', async () => {
    validate
      .mockResolvedValueOnce({ allowed: true, ticket })
      .mockResolvedValueOnce({ allowed: false, reason: 'already_used', usedAt: null });
    await renderScanner();
    await scan('qr-1');
    await waitFor(() => {
      expect(screen.getByTestId('feedback-overlay')).toBeTruthy();
    });
    await act(async () => {
      jest.advanceTimersByTime(2000); // verde some
    });

    await fireEvent.changeText(screen.getByTestId('manual-code-input'), 'qr-1');
    await fireEvent.press(screen.getByTestId('manual-code-submit'));

    await waitFor(() => {
      expect(validate).toHaveBeenCalledTimes(2);
      expect(screen.getByTestId('feedback-overlay')).toHaveTextContent(/Ingresso já utilizado/);
    });
  });

  it('sem permissão da câmera → explica e oferece digitar o código', async () => {
    mockPermission.granted = false;
    await renderScanner(false);

    expect(screen.queryByTestId('camera')).toBeNull();
    expect(screen.getByText('Ativar câmera')).toBeOnTheScreen();
    expect(screen.getByTestId('manual-code-input')).toBeOnTheScreen();
  });
});