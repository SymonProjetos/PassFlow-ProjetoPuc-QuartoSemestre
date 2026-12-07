import { BadGatewayException, Controller, Get, NotFoundException, Param } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SERVICE_ROUTES } from './routes';

@Controller()
export class GatewayController {
  constructor(private readonly config: ConfigService) {}

  /** GET /api/v1/cep/:cep — consulta endereço brasileiro pelo ViaCEP. */
  @Get('cep/:cep')
  async lookupCep(@Param('cep') cep: string) {
    const normalizedCep = cep.replace(/\D/g, '');
    if (!/^\d{8}$/.test(normalizedCep)) {
      throw new NotFoundException('CEP inválido. Informe os oito dígitos.');
    }

    let response: Response;
    try {
      response = await fetch(`https://viacep.com.br/ws/${normalizedCep}/json/`, {
        signal: AbortSignal.timeout(5000),
      });
    } catch {
      throw new BadGatewayException('Não foi possível consultar o serviço ViaCEP. Tente novamente.');
    }
    if (!response.ok) {
      throw new BadGatewayException('O serviço ViaCEP está indisponível no momento.');
    }

    const result = (await response.json()) as {
      erro?: boolean;
      logradouro?: string;
      bairro?: string;
      localidade?: string;
      uf?: string;
    };
    if (result.erro) throw new NotFoundException('CEP não encontrado.');

    return {
      cep: normalizedCep,
      address: [result.logradouro, result.bairro].filter(Boolean).join(', '),
      city: result.localidade ?? '',
      state: result.uf ?? '',
    };
  }

  /** GET /api/v1/health — saúde do gateway e de cada microsserviço. */
  @Get('health')
  async health() {
    const services = await Promise.all(
      SERVICE_ROUTES.map(async ({ service, urlEnv, defaultUrl }) => {
        const url = this.config.get<string>(urlEnv, defaultUrl);
        try {
          const res = await fetch(`${url}/api/v1/health`, { signal: AbortSignal.timeout(2000) });
          return { service, status: res.ok ? 'up' : 'down' };
        } catch {
          return { service, status: 'down' };
        }
      }),
    );
    const allUp = services.every((s) => s.status === 'up');
    return { status: allUp ? 'ok' : 'degraded', gateway: 'up', services };
  }
}
