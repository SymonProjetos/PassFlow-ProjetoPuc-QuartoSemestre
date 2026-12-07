import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { api } from '@/lib/axios';
import { EventWizard } from '../EventWizard';

jest.mock('next/link', () => ({ __esModule: true, default: ({ href, children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => <a href={href as string} {...props}>{children}</a> }));
jest.mock('next/navigation', () => ({ useRouter: () => ({ push: jest.fn() }) }));
jest.mock('@/lib/axios', () => ({ api: { get: jest.fn(), post: jest.fn(), patch: jest.fn(), put: jest.fn(), getUri: jest.fn(({ url }) => url) } }));

const apiMock = jest.mocked(api);

describe('EventWizard', () => {
  beforeEach(() => jest.clearAllMocks());

  it('exibe as cinco seções na mesma página e guarda o rascunho', async () => {
    apiMock.post.mockResolvedValueOnce({ data: { id: 'event-1' } });
    render(<EventWizard />);
    expect(screen.getByText('Nenhum arquivo selecionado')).toBeInTheDocument();

    expect(screen.getByRole('heading', { name: /Estrutura do espaço e setores/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Bilheteria e preços/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Resumo e publicação/ })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText('Nome do Evento'), { target: { value: 'Festival de Teste' } });
    fireEvent.change(screen.getByLabelText('Data de início'), { target: { value: '2027-05-01' } });
    fireEvent.change(screen.getByLabelText('Hora de início'), { target: { value: '18:00' } });
    fireEvent.change(screen.getByLabelText('Nome do Espaço'), { target: { value: 'Arena' } });
    fireEvent.change(screen.getByLabelText('Endereço'), { target: { value: 'Rua Central' } });
    fireEvent.change(screen.getByLabelText('Número'), { target: { value: '45' } });
    fireEvent.change(screen.getByLabelText('Complemento'), { target: { value: 'Bloco B' } });
    fireEvent.change(screen.getByLabelText('Estado'), { target: { value: 'SP' } });
    fireEvent.change(screen.getByLabelText('CEP'), { target: { value: '01001-000' } });
    fireEvent.change(screen.getByLabelText('Cidade'), { target: { value: 'São Paulo' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar Rascunho' }));

    await waitFor(() => expect(apiMock.post).toHaveBeenCalledWith('/events', expect.objectContaining({
      title: 'Festival de Teste',
      kind: 'sectored',
      category: 'show',
      venue: { name: 'Arena', address: 'Rua Central', number: '45', complement: 'Bloco B', state: 'SP', cep: '01001000', city: 'São Paulo' },
    })));
  });

  it('não salva se faltarem dados obrigatórios', async () => {
    render(<EventWizard />);
    fireEvent.click(screen.getByRole('button', { name: 'Guardar Rascunho' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Revise os campos obrigatórios');
    expect(apiMock.post).not.toHaveBeenCalled();
  });

  it.each(['17:00', '18:00'])('impede término no mesmo dia às %s quando o início é às 18h', async (endTime) => {
    render(<EventWizard />);
    fireEvent.change(screen.getByLabelText('Data de início'), { target: { value: '2027-05-01' } });
    fireEvent.change(screen.getByLabelText('Hora de início'), { target: { value: '18:00' } });
    expect(screen.getByLabelText('Data de fim')).toHaveAttribute('min', '2027-05-01');
    fireEvent.change(screen.getByLabelText('Data de fim'), { target: { value: '2027-05-01' } });
    fireEvent.change(screen.getByLabelText('Hora de fim'), { target: { value: endTime } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar Rascunho' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('A data e hora de término devem ser posteriores');
    expect(apiMock.post).not.toHaveBeenCalled();
  });

  it('salva a imagem selecionada no backend junto com o rascunho', async () => {
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: jest.fn(() => 'blob:event-cover') });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: jest.fn() });
    apiMock.post.mockResolvedValueOnce({ data: { id: 'event-image' } });
    apiMock.put.mockResolvedValueOnce({ data: { imageUrl: '/events/event-image/image' } });
    render(<EventWizard />);

    fireEvent.change(screen.getByLabelText('Nome do Evento'), { target: { value: 'Evento com imagem' } });
    fireEvent.change(screen.getByLabelText('Data de início'), { target: { value: '2027-05-01' } });
    fireEvent.change(screen.getByLabelText('Hora de início'), { target: { value: '18:00' } });
    fireEvent.change(screen.getByLabelText('Nome do Espaço'), { target: { value: 'Arena' } });
    fireEvent.change(screen.getByLabelText('Cidade'), { target: { value: 'São Paulo' } });
    const image = new File(['conteúdo'], 'festival-de-musica-com-nome-extremamente-comprido-2027.png', { type: 'image/png' });
    fireEvent.change(screen.getByLabelText('Imagem do evento'), { target: { files: [image] } });
    expect(screen.getByText(image.name)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Guardar Rascunho' }));

    await waitFor(() => expect(apiMock.put).toHaveBeenCalledWith('/events/event-image/image', expect.any(FormData)));
    const uploadedForm = apiMock.put.mock.calls[0][1] as FormData;
    expect(uploadedForm.get('image')).toBe(image);
  });

  it('permite recolher e reabrir cada bloco da tela', () => {
    render(<EventWizard />);
    const sectionSummary = screen.getByText('Informações básicas').closest('summary');
    const details = sectionSummary?.parentElement;
    expect(details).toHaveAttribute('open');
    fireEvent.click(sectionSummary!);
    expect(details).not.toHaveAttribute('open');
    fireEvent.click(sectionSummary!);
    expect(details).toHaveAttribute('open');
    expect(screen.getByLabelText('Nome do Evento')).toBeInTheDocument();
  });

  it('atualiza o rascunho com os dados básicos, estrutura e setores no mesmo PATCH', async () => {
    apiMock.post.mockResolvedValueOnce({ data: { id: 'event-1' } });
    render(<EventWizard />);
    fireEvent.change(screen.getByLabelText('Nome do Evento'), { target: { value: 'Festival de Teste' } });
    fireEvent.change(screen.getByLabelText('Data de início'), { target: { value: '2027-05-01' } });
    fireEvent.change(screen.getByLabelText('Hora de início'), { target: { value: '18:00' } });
    fireEvent.change(screen.getByLabelText('Nome do Espaço'), { target: { value: 'Arena' } });
    fireEvent.change(screen.getByLabelText('Cidade'), { target: { value: 'São Paulo' } });

    fireEvent.click(screen.getByRole('button', { name: 'Guardar Rascunho' }));
    await waitFor(() => expect(apiMock.post).toHaveBeenCalled());
    fireEvent.click(screen.getByRole('button', { name: 'Guardar Rascunho' }));

    await waitFor(() => expect(apiMock.patch).toHaveBeenCalledWith('/events/event-1', expect.objectContaining({
      title: 'Festival de Teste',
      venue: expect.objectContaining({ city: 'São Paulo' }),
    })));
    expect(apiMock.patch).toHaveBeenCalledWith('/events/event-1', expect.objectContaining({
      kind: 'sectored',
      sectors: expect.arrayContaining([expect.objectContaining({ ticketBatches: expect.any(Array) })]),
    }));
    expect(apiMock.put).not.toHaveBeenCalled();
  });

  it('carrega e atualiza os campos do rascunho existente', async () => {
    apiMock.get.mockResolvedValueOnce({ data: {
      id: 'event-edit', status: 'draft', title: 'Evento anterior', description: 'Descrição anterior', category: 'show',
      kind: 'sectored', startsAt: '2027-05-01T21:00:00.000Z', endsAt: '2027-05-02T02:00:00.000Z',
      venue: { name: 'Arena', address: 'Rua Central', number: '45', complement: 'Bloco B', state: 'SP', cep: '01001000', city: 'São Paulo' },
      sectors: [{ name: 'Pista', capacity: 100, priceCents: 1875, ticketBatches: [{ name: 'Lote 1', totalQty: 100, variations: [{ name: 'Inteira', priceCents: 1875, maxQty: 4 }] }] }],
    } });
    apiMock.patch.mockResolvedValueOnce({ data: {} });
    render(<EventWizard eventId="event-edit" />);

    expect(await screen.findByDisplayValue('Evento anterior')).toBeInTheDocument();
    expect(screen.getByLabelText('Descrição')).toHaveValue('Descrição anterior');
    expect(screen.getByLabelText('Endereço')).toHaveValue('Rua Central');
    expect(screen.getByLabelText('Número')).toHaveValue('45');
    expect(screen.getByLabelText('Complemento')).toHaveValue('Bloco B');
    expect(screen.getByLabelText('Estado')).toHaveValue('SP');
    expect(screen.getByLabelText('CEP')).toHaveValue('01001-000');
    expect(screen.getByLabelText('Cidade')).toHaveValue('São Paulo');

    fireEvent.change(screen.getByLabelText('Nome do Evento'), { target: { value: 'Evento atualizado' } });
    fireEvent.click(screen.getByRole('button', { name: 'Atualizar evento' }));
    await waitFor(() => expect(apiMock.patch).toHaveBeenCalledWith('/events/event-edit', expect.objectContaining({
      title: 'Evento atualizado',
      venue: expect.objectContaining({ number: '45', complement: 'Bloco B', state: 'SP', cep: '01001000' }),
      sectors: expect.arrayContaining([expect.objectContaining({ ticketBatches: expect.arrayContaining([expect.objectContaining({
        variations: [expect.objectContaining({ priceCents: 1875, maxQty: 4 })],
      })]) })]),
    })));
  });

  it('permite configurar fileiras e marcar assentos acessíveis', () => {
    render(<EventWizard />);
    fireEvent.click(screen.getByRole('radio', { name: /Lugar Marcado/ }));
    expect(screen.getByText('Estúdio de Mapeamento')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar fileiras' }));
    fireEvent.change(screen.getByLabelText('Nome da fileira do setor 1'), { target: { value: 'B' } });
    fireEvent.change(screen.getByLabelText('Quantidade de assentos da fileira do setor 1'), { target: { value: '2' } });
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar fileiras' }));
    expect(screen.getByText('B1')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Remover assento B2' }));
    expect(screen.queryByText('B2')).not.toBeInTheDocument();
    expect(screen.getAllByRole('checkbox', { name: /Acessível/ })).toHaveLength(11);
  });

  it('cria fileiras em lote e remove uma fileira após confirmação', () => {
    const confirm = jest.spyOn(window, 'confirm').mockReturnValue(true);
    render(<EventWizard />);
    fireEvent.click(screen.getByRole('radio', { name: /Lugar Marcado/ }));
    fireEvent.change(screen.getByLabelText('Nome da fileira do setor 1'), { target: { value: 'A-D' } });
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar fileiras' }));
    expect(screen.getByText('B10')).toBeInTheDocument();
    expect(screen.getByText('D10')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Remover fileira C' }));
    expect(confirm).toHaveBeenCalled();
    expect(screen.queryByText('C1')).not.toBeInTheDocument();
    expect(screen.getByText('D10')).toBeInTheDocument();
    confirm.mockRestore();
  });

  it('rejeita lote inteiro se uma fileira já existe', () => {
    render(<EventWizard />);
    fireEvent.click(screen.getByRole('radio', { name: /Lugar Marcado/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar fileiras' }));
    fireEvent.change(screen.getByLabelText('Nome da fileira do setor 1'), { target: { value: 'A, B' } });
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar fileiras' }));
    expect(screen.queryByText('B1')).not.toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Já existe um assento');
  });

  it('guarda e publica um evento com lugar marcado e assento indisponível', async () => {
    apiMock.post.mockResolvedValue({ data: { id: 'event-seated' } });
    render(<EventWizard />);
    fireEvent.change(screen.getByLabelText('Nome do Evento'), { target: { value: 'Teatro' } });
    fireEvent.change(screen.getByLabelText('Data de início'), { target: { value: '2027-05-01' } });
    fireEvent.change(screen.getByLabelText('Hora de início'), { target: { value: '18:00' } });
    fireEvent.change(screen.getByLabelText('Nome do Espaço'), { target: { value: 'Arena' } });
    fireEvent.change(screen.getByLabelText('Cidade'), { target: { value: 'São Paulo' } });
    fireEvent.click(screen.getByRole('radio', { name: /Lugar Marcado/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar fileiras' }));
    fireEvent.click(screen.getAllByRole('checkbox', { name: /Acessível/ })[0]);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Assento A2 disponível' }));
    fireEvent.click(screen.getByRole('button', { name: 'Guardar Rascunho' }));
    await waitFor(() => expect(apiMock.post).toHaveBeenCalledWith('/events', expect.objectContaining({ kind: 'seated', sectors: [expect.objectContaining({ capacity: 10, seats: expect.arrayContaining([expect.objectContaining({ code: 'A1', row: 'A', number: 1, accessible: true, available: true }), expect.objectContaining({ code: 'A2', available: false })]) })] })));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Publicar evento' })).toBeEnabled());
    fireEvent.click(screen.getByRole('button', { name: 'Publicar evento' }));
    await waitFor(() => expect(apiMock.post).toHaveBeenCalledWith('/events/event-seated/publish'));
  });

  it('mostra erro no preço quando o texto não representa um número', () => {
    render(<EventWizard />);
    fireEvent.change(screen.getByRole('textbox', { name: 'Preço (R$)' }), { target: { value: 'vinte reais' } });
    expect(screen.getByText('Digite um valor numérico válido, com até duas casas decimais.')).toBeInTheDocument();
  });

  it('atualiza os cartões de resumo com os dados e preços preenchidos', () => {
    render(<EventWizard />);
    fireEvent.change(screen.getByLabelText('Nome do Evento'), { target: { value: 'Festival' } });
    fireEvent.change(screen.getByLabelText('Data de início'), { target: { value: '2027-05-01' } });
    fireEvent.change(screen.getByLabelText('Hora de início'), { target: { value: '18:00' } });
    fireEvent.change(screen.getByLabelText('Nome do Espaço'), { target: { value: 'Arena' } });
    fireEvent.change(screen.getByRole('textbox', { name: 'Preço (R$)' }), { target: { value: '18,75' } });
    expect(within(screen.getByRole('region', { name: 'Detalhes do evento' })).getByText('Festival')).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Detalhes do evento' })).getByText(/1 de maio de 2027 - 18:00/)).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Estrutura e lotação' })).getByText('Lotação máxima: 100')).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Bilheteria e preços' })).getByText(/Inteira: R\$\s*18,75/)).toBeInTheDocument();
  });

  it('aceita preço decimal com vírgula e envia centavos ao backend', async () => {
    apiMock.post.mockResolvedValueOnce({ data: { id: 'event-price' } });
    render(<EventWizard />);
    fireEvent.change(screen.getByLabelText('Nome do Evento'), { target: { value: 'Festival de Teste' } });
    fireEvent.change(screen.getByLabelText('Data de início'), { target: { value: '2027-05-01' } });
    fireEvent.change(screen.getByLabelText('Hora de início'), { target: { value: '18:00' } });
    fireEvent.change(screen.getByLabelText('Nome do Espaço'), { target: { value: 'Arena' } });
    fireEvent.change(screen.getByLabelText('Cidade'), { target: { value: 'São Paulo' } });
    fireEvent.change(screen.getByRole('textbox', { name: 'Preço (R$)' }), { target: { value: '18,75' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar Rascunho' }));

    await waitFor(() => expect(apiMock.post).toHaveBeenCalledWith('/events', expect.objectContaining({
      sectors: [expect.objectContaining({
        priceCents: 1875,
        ticketBatches: [expect.objectContaining({ variations: [expect.objectContaining({ priceCents: 1875 })] })],
      })],
    })));
  });

  it('salva múltiplos setores usando o formato sectored aceito pelo backend', async () => {
    apiMock.post.mockResolvedValueOnce({ data: { id: 'event-multiple' } });
    render(<EventWizard />);
    fireEvent.change(screen.getByLabelText('Nome do Evento'), { target: { value: 'Festival de Teste' } });
    fireEvent.change(screen.getByLabelText('Data de início'), { target: { value: '2027-05-01' } });
    fireEvent.change(screen.getByLabelText('Hora de início'), { target: { value: '18:00' } });
    fireEvent.change(screen.getByLabelText('Nome do Espaço'), { target: { value: 'Arena' } });
    fireEvent.change(screen.getByLabelText('Cidade'), { target: { value: 'São Paulo' } });
    fireEvent.click(screen.getByRole('radio', { name: /Múltiplos Setores/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Guardar Rascunho' }));

    await waitFor(() => expect(apiMock.post).toHaveBeenCalledWith('/events', expect.objectContaining({
      kind: 'sectored',
      sectors: expect.arrayContaining([
        expect.objectContaining({ name: 'Pista VIP', capacity: 500 }),
        expect.objectContaining({ name: 'Camarote', capacity: 200 }),
      ]),
    })));
  });

  it('busca CEP, valida formato e preenche endereço, cidade e estado', async () => {
    apiMock.get.mockResolvedValueOnce({ data: { cep: '01001000', address: 'Praça da Sé, Sé', city: 'São Paulo', state: 'SP' } });
    render(<EventWizard />);

    fireEvent.change(screen.getByLabelText('CEP'), { target: { value: '01001-000' } });
    fireEvent.click(screen.getByRole('button', { name: 'BUSCAR' }));
    await waitFor(() => expect(apiMock.get).toHaveBeenCalledWith('/cep/01001000'));
    expect(screen.getByLabelText('Endereço')).toHaveValue('Praça da Sé, Sé');
    expect(screen.getByLabelText('Cidade')).toHaveValue('São Paulo');
    expect(screen.getByLabelText('Estado')).toHaveValue('SP');
  });

  it('publica somente ao confirmar no bloco de resumo', async () => {
    const writeText = jest.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    apiMock.post.mockResolvedValue({ data: { id: 'event-1' } });
    render(<EventWizard />);
    fireEvent.change(screen.getByLabelText('Nome do Evento'), { target: { value: 'Festival de Teste' } });
    fireEvent.change(screen.getByLabelText('Data de início'), { target: { value: '2027-05-01' } });
    fireEvent.change(screen.getByLabelText('Hora de início'), { target: { value: '18:00' } });
    fireEvent.change(screen.getByLabelText('Nome do Espaço'), { target: { value: 'Arena' } });
    fireEvent.change(screen.getByLabelText('Cidade'), { target: { value: 'São Paulo' } });

    expect(screen.getByRole('heading', { name: /Resumo e publicação/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Publicar evento' }));
    await waitFor(() => expect(apiMock.post).toHaveBeenCalledWith('/events/event-1/publish'));
    const dialog = await screen.findByRole('dialog', { name: 'Evento publicado!' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Copiar o link do evento' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/events/event-1`));
    expect(await within(dialog).findByRole('status')).toHaveTextContent('Link copiado!');
    expect(within(dialog).getByRole('link', { name: 'Voltar ao painel' })).toHaveAttribute('href', '/painel/eventos');
  });
});
