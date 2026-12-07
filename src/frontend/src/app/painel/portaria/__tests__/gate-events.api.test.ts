import MockAdapter from 'axios-mock-adapter';
import { api } from '@/lib/axios';
import { listGateEventsApi } from '../gate-events.api';

const mock = new MockAdapter(api);
afterEach(() => mock.reset());
afterAll(() => mock.restore());

it('extrai os eventos do contrato paginado real e preserva os setores', async () => {
  const event = { id: 'ev', title: 'Festival', sectors: [{ id: 'pista', name: 'Pista' }] };
  mock.onGet('/events', { params: { page: 1, limit: 100 } }).reply(200, { items: [event], total: 1, page: 1, limit: 100 });
  expect(await listGateEventsApi()).toEqual([event]);
});

it('carrega também os eventos posteriores à primeira página', async () => {
  const items = Array.from({ length: 100 }, (_, index) => ({ id: `ev-${index}`, title: `Evento ${index}`, sectors: [] }));
  const last = { id: 'ev-100', title: 'Último evento', sectors: [] };
  mock.onGet('/events', { params: { page: 1, limit: 100 } }).reply(200, { items, total: 101, page: 1, limit: 100 });
  mock.onGet('/events', { params: { page: 2, limit: 100 } }).reply(200, { items: [last], total: 101, page: 2, limit: 100 });
  const result = await listGateEventsApi();
  expect(result).toHaveLength(101);
  expect(result[100]).toEqual(last);
  expect(mock.history.get).toHaveLength(2);
});

it('aceita catálogo sem eventos', async () => {
  mock.onGet('/events').reply(200, { items: [], total: 0, page: 1, limit: 100 });
  expect(await listGateEventsApi()).toEqual([]);
});

it('não entrega uma lista parcial quando uma página falha', async () => {
  mock.onGet('/events', { params: { page: 1, limit: 100 } }).reply(200, { items: [{ id: 'a', title: 'Evento', sectors: [] }], total: 101, page: 1, limit: 100 });
  mock.onGet('/events', { params: { page: 2, limit: 100 } }).reply(503);
  await expect(listGateEventsApi()).rejects.toThrow();
});

it.each([
  [],
  { items: [], total: 1, page: 1, limit: 100 },
  { items: [], total: 0, page: 1, limit: 0 },
  { items: [], total: 0, page: 2, limit: 100 },
])('recusa um contrato inválido ou uma página incompleta', async data => {
  mock.onGet('/events').reply(200, data);
  await expect(listGateEventsApi()).rejects.toThrow();
});
