import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { usePathname, redirect } from 'next/navigation';
import { useAuth } from '@/providers/auth.provider';
import { UserRole } from '@/utils/enums/user-role.enum';
import DashboardLayout from '../../layout';
import LegacyPortariaPage from '../../../portaria/page';

jest.mock('next/navigation', () => ({ usePathname: jest.fn(), redirect: jest.fn() }));
jest.mock('@/providers/auth.provider');
const auth = jest.mocked(useAuth);
const pathname = jest.mocked(usePathname);

beforeEach(() => {
  jest.clearAllMocks();
  pathname.mockReturnValue('/painel/portaria');
  auth.mockReturnValue({
    user: { id: 'op', name: 'Operador', email: 'op@example.test', role: UserRole.GATE_OPERATOR },
    ready: true,
    signIn: jest.fn(),
    signOut: jest.fn(),
    updateSessionUser: jest.fn(),
  });
});

it('usa a mesma OrganizerSidebar em /painel/portaria sem cabeçalho separado para o operador', () => {
  render(<DashboardLayout><div>Leitor de ingressos</div></DashboardLayout>);
  expect(screen.queryByRole('banner')).not.toBeInTheDocument();
  expect(screen.getByRole('img', { name: 'PassFlow' })).toHaveAttribute('src', expect.stringContaining('passflow-logo.png'));
  expect(screen.getByRole('link', { name: 'PassFlow — página inicial' })).toHaveAttribute('href', '/painel/portaria');
  const portariaLink = screen.getByRole('link', { name: 'Portaria' });
  expect(portariaLink).toHaveAttribute('href', '/painel/portaria');
  expect(portariaLink).toHaveAttribute('aria-current', 'page');
  expect(screen.queryByRole('link', { name: 'Visão Geral' })).not.toBeInTheDocument();
  expect(screen.queryByRole('link', { name: 'Vendas' })).not.toBeInTheDocument();
  expect(screen.queryByRole('link', { name: 'Eventos' })).not.toBeInTheDocument();
  expect(screen.queryByRole('link', { name: 'Relatórios' })).not.toBeInTheDocument();
  expect(screen.queryByRole('link', { name: 'Configurações' })).not.toBeInTheDocument();
});

it.each([UserRole.ORGANIZER, UserRole.ORG_ADMIN])('mantém todos os links da OrganizerSidebar em /painel/portaria para %s', role => {
  auth.mockReturnValue({ ...auth(), user: { ...auth().user!, role } });
  render(<DashboardLayout><div>Gestão</div></DashboardLayout>);
  expect(screen.queryByRole('banner')).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'PassFlow — página inicial' })).toHaveAttribute('href', '/painel');
  expect(screen.getByRole('link', { name: 'Visão Geral' })).toHaveAttribute('href', '/painel');
  expect(screen.getByRole('link', { name: 'Vendas' })).toHaveAttribute('href', '/painel/vendas');
  expect(screen.getByRole('link', { name: 'Eventos' })).toHaveAttribute('href', '/painel/eventos');
  expect(screen.getByRole('link', { name: 'Relatórios' })).toHaveAttribute('href', '/painel/relatorios');
  expect(screen.getByRole('link', { name: 'Portaria' })).toHaveAttribute('aria-current', 'page');
  expect(screen.getByRole('link', { name: 'Configurações' })).toHaveAttribute('href', '/painel/configuracoes');
});

it('encerra a sessão pelo menu de usuário da OrganizerSidebar', async () => {
  render(<DashboardLayout><div>Portaria</div></DashboardLayout>);
  await userEvent.click(screen.getByRole('button', { name: /Operador/i }));
  await userEvent.click(screen.getByRole('button', { name: 'Sair' }));
  expect(auth().signOut).toHaveBeenCalledWith({ redirectTo: '/' });
});

it.each(['/painel', '/painel/eventos', '/painel/configuracoes'])('renderiza a mesma OrganizerSidebar em %s', route => {
  pathname.mockReturnValue(route);
  auth.mockReturnValue({ ...auth(), user: { ...auth().user!, role: UserRole.ORGANIZER } });
  render(<DashboardLayout><div>Conteúdo original</div></DashboardLayout>);
  expect(screen.queryByRole('banner')).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Portaria' })).toHaveAttribute('href', '/painel/portaria');
  expect(screen.getByRole('link', { name: 'Portaria' })).not.toHaveAttribute('aria-current', 'page');
});

it('redireciona o endereço antigo para a portaria atual', () => {
  LegacyPortariaPage();
  expect(redirect).toHaveBeenCalledWith('/painel/portaria');
});
