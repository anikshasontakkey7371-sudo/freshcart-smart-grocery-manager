import { ForbiddenException, BadRequestException } from '@nestjs/common';
import { HouseholdGuard } from '../common/guards/household.guard';

describe('HouseholdGuard', () => {
  let guard: HouseholdGuard;
  let prisma: any;

  beforeEach(() => {
    prisma = {
      householdMember: { findUnique: jest.fn() },
    };
    guard = new HouseholdGuard(prisma);
  });

  const makeCtx = (user: any, householdId?: string) =>
    ({
      switchToHttp: () => ({
        getRequest: () => ({
          user,
          params: householdId ? { householdId } : {},
          headers: {},
          query: {},
          body: {},
        }),
      }),
    }) as any;

  it('rejects missing householdId', async () => {
    await expect(guard.canActivate(makeCtx({ id: 'u1' }))).rejects.toThrow(BadRequestException);
  });

  it('rejects non-member user', async () => {
    prisma.householdMember.findUnique.mockResolvedValue(null);
    await expect(guard.canActivate(makeCtx({ id: 'u1' }, 'hh-1'))).rejects.toThrow(ForbiddenException);
  });

  it('allows member user and attaches role', async () => {
    prisma.householdMember.findUnique.mockResolvedValue({ role: 'OWNER' });
    const req: any = { user: { id: 'u1' }, params: { householdId: 'hh-1' }, headers: {}, query: {}, body: {} };
    const ctx = { switchToHttp: () => ({ getRequest: () => req }) } as any;
    const allowed = await guard.canActivate(ctx);
    expect(allowed).toBe(true);
    expect(req.householdRole).toBe('OWNER');
  });
});
