import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';
import * as bcrypt from 'bcryptjs';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: any;
  let jwtService: any;

  beforeEach(() => {
    prisma = {
      user: { findUnique: jest.fn(), create: jest.fn() },
    };
    jwtService = { sign: jest.fn(() => 'mock-jwt-token') };
    service = new AuthService(prisma, jwtService);
  });

  it('rejects duplicate email registration', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 'u1' });
    await expect(
      service.register({ email: 'test@example.com', password: 'Password123!', name: 'Test' }),
    ).rejects.toThrow(ConflictException);
  });

  it('logs in valid user and returns JWT', async () => {
    const hash = await bcrypt.hash('Password123!', 10);
    prisma.user.findUnique.mockResolvedValue({
      id: 'u1',
      email: 'test@example.com',
      name: 'Test',
      passwordHash: hash,
      timezone: 'Asia/Kolkata',
      createdAt: new Date(),
    });

    const res = await service.login({ email: 'test@example.com', password: 'Password123!' });
    expect(res.accessToken).toBe('mock-jwt-token');
    expect(res.user.email).toBe('test@example.com');
  });

  it('rejects invalid password', async () => {
    const hash = await bcrypt.hash('Password123!', 10);
    prisma.user.findUnique.mockResolvedValue({ id: 'u1', email: 'test@example.com', passwordHash: hash });

    await expect(
      service.login({ email: 'test@example.com', password: 'WrongPassword' }),
    ).rejects.toThrow(UnauthorizedException);
  });
});
