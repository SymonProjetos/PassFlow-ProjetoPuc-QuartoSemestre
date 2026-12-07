import { BadRequestException } from '@nestjs/common';

export type PaymentRedirectStatus = 'success' | 'cancel';

const ALLOWED_DEEP_LINK_PROTOCOLS = new Set(['passflow:', 'exp:', 'exps:']);
const PASSFLOW_PATH_PATTERN = /^\/pagamento\/(sucesso|cancelamento)$/;
const EXPO_PATH_PATTERN = /^(?:\/--)?\/pagamento\/(sucesso|cancelamento)$/;
const HTTP_PATH_PATTERN = /^(?:\/pagamento\/(?:sucesso|cancelamento)|\/payment\/(?:success|cancel))$/;
const HOST_HEADER_PATTERN = /^[a-zA-Z0-9._:-]+$/;

export function parseAllowedHttpOrigins(values: Array<string | undefined>): string[] {
  const origins = new Set<string>();
  for (const rawValue of values) {
    if (!rawValue) continue;
    for (const part of rawValue.split(',')) {
      const trimmed = part.trim();
      if (!trimmed) continue;
      try {
        const parsed = new URL(trimmed);
        if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
          origins.add(parsed.origin);
        }
      } catch {
        // Ignora entradas inválidas em variáveis de ambiente opcionais.
      }
    }
  }
  return [...origins];
}

export function isAppDeepLinkProtocol(protocol: string): boolean {
  return ALLOWED_DEEP_LINK_PROTOCOLS.has(protocol);
}

export function validatePaymentReturnUrl(rawUrl: string, allowedHttpOrigins: string[]): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new BadRequestException('URL de retorno de pagamento inválida');
  }

  if (parsed.username || parsed.password) {
    throw new BadRequestException('URL de retorno de pagamento inválida');
  }

  if (parsed.protocol === 'passflow:') {
    const normalizedPath = `/${parsed.hostname}${parsed.pathname}`.replace(/\/+/g, '/');
    if (!PASSFLOW_PATH_PATTERN.test(normalizedPath)) {
      throw new BadRequestException('URL de retorno de pagamento inválida');
    }
    return parsed;
  }

  if (parsed.protocol === 'exp:' || parsed.protocol === 'exps:') {
    if (!parsed.hostname || !EXPO_PATH_PATTERN.test(parsed.pathname)) {
      throw new BadRequestException('URL de retorno de pagamento inválida');
    }
    return parsed;
  }

  if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
    const isLocalHost = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
    if (!HTTP_PATH_PATTERN.test(parsed.pathname) || (!isLocalHost && !allowedHttpOrigins.includes(parsed.origin))) {
      throw new BadRequestException('URL de retorno de pagamento inválida');
    }
    return parsed;
  }

  throw new BadRequestException('URL de retorno de pagamento inválida');
}

export function extractPublicApiOrigin(request?: {
  headers?: Record<string, string | string[] | undefined>;
  protocol?: string;
}): string | undefined {
  if (!request) return undefined;

  const forwardedProto = firstHeaderToken(request.headers?.['x-forwarded-proto']);
  const proto = forwardedProto ?? request.protocol ?? 'http';
  if (proto !== 'http' && proto !== 'https') {
    return undefined;
  }

  const forwardedHost = firstHeaderToken(request.headers?.['x-forwarded-host']);
  const host = forwardedHost ?? firstHeaderToken(request.headers?.host);
  if (!host || !HOST_HEADER_PATTERN.test(host)) {
    return undefined;
  }

  return `${proto}://${host}`;
}

export function buildPaymentRedirectHtml(targetUrl: string, status: PaymentRedirectStatus): string {
  const escapedUrl = escapeHtmlAttribute(targetUrl);
  const scriptUrlLiteral = JSON.stringify(targetUrl)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');

  const isSuccess = status === 'success';
  const pageTitle = isSuccess ? 'Pagamento recebido! — PassFlow' : 'Pagamento não concluído — PassFlow';
  const heading = isSuccess ? 'Pagamento recebido!' : 'Pagamento não concluído';
  const description = isSuccess
    ? 'Estamos redirecionando você de volta para o aplicativo PassFlow para ver seus ingressos na carteira.'
    : 'Estamos redirecionando você de volta para o aplicativo PassFlow.';
  const badgeSymbol = isSuccess ? '&#10003;' : '!';
  const badgeBg = isSuccess ? '#a5c63a' : '#fef3f2';
  const badgeColor = isSuccess ? '#002e62' : '#b42318';

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta http-equiv="refresh" content="0;url=${escapedUrl}" />
  <title>${pageTitle}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
      background: #fdfcfc;
      color: #0f2340;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    .card {
      width: 100%;
      max-width: 420px;
      background: #ffffff;
      border: 1px solid #e5e7eb;
      border-radius: 16px;
      padding: 32px 24px;
      text-align: center;
      box-shadow: 0 10px 30px rgba(0, 46, 98, 0.08);
    }
    .badge {
      width: 64px;
      height: 64px;
      margin: 0 auto 20px;
      border-radius: 999px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 30px;
      font-weight: 800;
      background: ${badgeBg};
      color: ${badgeColor};
    }
    h1 {
      margin: 0 0 12px;
      font-size: 24px;
      color: #002e62;
    }
    p {
      margin: 0 0 24px;
      font-size: 15px;
      line-height: 1.5;
      color: #6b7280;
    }
    .btn {
      display: inline-block;
      width: 100%;
      padding: 14px 20px;
      border-radius: 12px;
      background: #002e62;
      color: #ffffff;
      font-size: 15px;
      font-weight: 700;
      text-decoration: none;
    }
  </style>
</head>
<body>
  <main class="card">
    <div class="badge">${badgeSymbol}</div>
    <h1>${heading}</h1>
    <p>${description}</p>
    <a class="btn" href="${escapedUrl}">Voltar para o app PassFlow</a>
  </main>
  <script>(function(){window.location.replace(${scriptUrlLiteral});})();</script>
</body>
</html>`;
}

function firstHeaderToken(header: string | string[] | undefined): string | undefined {
  const raw = Array.isArray(header) ? header[0] : header;
  if (!raw) return undefined;
  const first = raw.split(',')[0]?.trim();
  return first || undefined;
}

function escapeHtmlAttribute(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}
