import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { JwtAuthGuard } from './jwt-auth.guard';
import { UserRole } from './user-role.enum';

describe('JwtAuthGuard', () => {
  const jwt = new JwtService({ secret: 'test-secret' });
  const guard = new JwtAuthGuard(jwt, { getAllAndOverride: () => false } as unknown as Reflector);

  const contextFor = (request: Record<string, unknown>) =>
    ({
      getType: () => 'http',
      getHandler: () => undefined,
      getClass: () => undefined,
      switchToHttp: () => ({ getRequest: () => request }),
    }) as unknown as ExecutionContext;

  it('preenche request.user com o iat do token (usado na revogação de sessões)', async () => {
    const token = await jwt.signAsync({ sub: 'u1', email: 'a@a.com', role: UserRole.CUSTOMER });
    const request: Record<string, unknown> = { headers: { authorization: `Bearer ${token}` } };

    await expect(guard.canActivate(contextFor(request))).resolves.toBe(true);

    const { iat } = jwt.decode(token);
    expect(request.user).toEqual({
      id: 'u1',
      email: 'a@a.com',
      role: UserRole.CUSTOMER,
      organizerId: null,
      issuedAt: iat,
    });
  });

  it('rejeita requisição sem token', async () => {
    await expect(guard.canActivate(contextFor({ headers: {} }))).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });
});
