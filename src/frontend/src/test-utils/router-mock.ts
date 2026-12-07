/**
 * Mocks de navegação do Next usados nos testes de tela.
 * Importe este módulo antes dos componentes para que o `jest.mock` valha.
 */
export const routerMock = {
  push: jest.fn(),
  replace: jest.fn(),
  refresh: jest.fn(),
  back: jest.fn(),
  forward: jest.fn(),
  prefetch: jest.fn(),
};

/** Parâmetros de busca controlados pelo teste (?sessao=expirada etc.). */
export let searchParamsMock = new URLSearchParams();

/** Parâmetros de rota dinâmica controlados pelo teste ([eventId], [id] etc.). */
export let paramsMock: Record<string, string> = {};

export function setSearchParams(query: string) {
  searchParamsMock = new URLSearchParams(query);
}

export function setRouteParams(params: Record<string, string>) {
  paramsMock = params;
}

jest.mock('next/navigation', () => ({
  useRouter: () => routerMock,
  useSearchParams: () => searchParamsMock,
  useParams: () => paramsMock,
  usePathname: () => '/',
}));
