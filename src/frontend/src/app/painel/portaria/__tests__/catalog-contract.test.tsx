import { render, screen } from '@testing-library/react';
import { api } from '@/lib/axios';
import { useAuth } from '@/providers/auth.provider';
import { UserRole } from '@/utils/enums/user-role.enum';
import { GatePage } from '../GatePage';

jest.mock('@/lib/axios', () => ({ api: { get: jest.fn() } }));
jest.mock('@/providers/auth.provider');
jest.mock('../QrCamera', () => ({ QrCamera: () => <div>Câmera</div> }));

it('carrega um evento usando o contrato paginado real do catálogo', async () => {
  jest.mocked(useAuth).mockReturnValue({
    user: { id: 'op', name: 'Operador', email: 'op@example.test', role: UserRole.GATE_OPERATOR },
    ready: true, signIn: jest.fn(), signOut: jest.fn(), updateSessionUser: jest.fn(),
  });
  jest.mocked(api.get).mockResolvedValue({ data: {
    items: [{ id: '660000000000000000000002', title: 'Evento do contrato real', status: 'published', sectors: [] }],
    total: 1, page: 1, limit: 20,
  } });
  render(<GatePage />);
  expect(await screen.findByRole('option', { name: 'Evento do contrato real' })).toBeVisible();
});
