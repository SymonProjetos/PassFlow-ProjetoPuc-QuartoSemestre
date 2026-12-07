/**
 * Tabela de roteamento do API Gateway.
 * Prefixo público → variável de ambiente com a URL base do microsserviço.
 * O caminho é repassado sem alteração: /api/v1/events/123 → {CATALOG_SERVICE_URL}/api/v1/events/123
 *
 * Ao criar um novo recurso em um serviço, adicione o prefixo aqui.
 */
export interface ServiceRoute {
  service: string;
  urlEnv: string;
  defaultUrl: string;
  prefixes: string[];
}

export const SERVICE_ROUTES: ServiceRoute[] = [
  {
    service: 'identity-service',
    urlEnv: 'IDENTITY_SERVICE_URL',
    defaultUrl: 'http://localhost:3001',
    prefixes: ['/api/v1/auth', '/api/v1/users'],
  },
  {
    service: 'catalog-service',
    urlEnv: 'CATALOG_SERVICE_URL',
    defaultUrl: 'http://localhost:3002',
    prefixes: ['/api/v1/events'],
  },
  {
    service: 'inventory-service',
    urlEnv: 'INVENTORY_SERVICE_URL',
    defaultUrl: 'http://localhost:3003',
    prefixes: ['/api/v1/reservations', '/api/v1/inventory'],
  },
  {
    service: 'orders-service',
    urlEnv: 'ORDERS_SERVICE_URL',
    defaultUrl: 'http://localhost:3004',
    prefixes: ['/api/v1/orders', '/api/v1/payments'],
  },
  {
    service: 'tickets-service',
    urlEnv: 'TICKETS_SERVICE_URL',
    defaultUrl: 'http://localhost:3005',
    prefixes: ['/api/v1/tickets'],
  },
];
