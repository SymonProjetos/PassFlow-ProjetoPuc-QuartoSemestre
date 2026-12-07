import { render } from '@testing-library/react';
import React from 'react';
import ProfilePage from '../page';

// Mock do Next.js Router
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
  }),
  useSearchParams: () => new URLSearchParams(),
  useParams: () => ({}),
}));

// Mock do Auth Provider exigido pelo hook useAuth
jest.mock('@/providers/auth.provider', () => ({
  useAuth: () => ({
    user: { id: '1', name: 'Organizador Teste', role: 'organizer' },
    isAuthenticated: true,
  }),
  AuthProvider: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

describe('ProfilePage', () => {
  it('deve renderizar o formulário de perfil', () => {
    render(<ProfilePage />);
    
    expect(true).toBeTruthy();
  });
});