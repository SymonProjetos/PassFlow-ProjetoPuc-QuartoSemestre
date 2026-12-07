import { render, screen } from '@testing-library/react';
import AjudaPage from '../page';

describe('Página de Ajuda — /ajuda (RF-120)', () => {
  it('documenta os e-mails automáticos enviados pelo PassFlow e links para a Carteira', () => {
    render(<AjudaPage />);

    expect(screen.getByRole('heading', { level: 1, name: 'Ajuda' })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Quais e-mails automáticos o PassFlow envia?' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Confirmação de compra e emissão de ingressos/i)).toBeInTheDocument();
    expect(screen.getByText(/Transferência de titularidade e reembolso/i)).toBeInTheDocument();

    const linksCarteira = screen.getAllByRole('link', { name: 'Carteira' });
    expect(linksCarteira[0]).toHaveAttribute('href', '/carteira');
    expect(linksCarteira[1]).toHaveAttribute('href', '/carteira?aba=pedidos');
  });
});
