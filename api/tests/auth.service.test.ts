import { beforeEach, describe, expect, it, vi } from 'vitest';
import jwt from 'jsonwebtoken';
import type { Request, Response } from 'express';

const mocks = vi.hoisted(() => ({
  findUnique: vi.fn(),
  compare: vi.fn(),
}));

vi.mock('../src/db.ts', () => ({
  prisma: {
    user: {
      findUnique: mocks.findUnique,
    },
  },
}));

vi.mock('../src/config.ts', () => ({
  config: { jwtSecret: 'a-test-secret-with-at-least-thirty-two-characters' },
}));

vi.mock('bcrypt', () => ({
  default: {
    hash: vi.fn(),
    compare: mocks.compare,
  },
}));

import { authenticateUser } from '../src/auth/auth.service.ts';
import { requireAuth } from '../src/auth/auth.middleware.ts';

describe('authenticated user identity', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.findUnique.mockResolvedValue({
      id: 'user-1',
      name: 'Sam Patient',
      email: 'sam@example.com',
      passwordHash: 'hashed-password',
    });
    mocks.compare.mockResolvedValue(true);
  });

  it('includes the user name in sign-in results and authenticated requests', async () => {
    const result = await authenticateUser('sam@example.com', 'password123');
    if (!result) {
      throw new Error('Expected valid credentials to authenticate');
    }

    expect(result.user).toEqual({
      id: 'user-1',
      name: 'Sam Patient',
      email: 'sam@example.com',
    });
    expect(
      jwt.verify(
        result.token,
        'a-test-secret-with-at-least-thirty-two-characters',
      ),
    ).toMatchObject({
      sub: 'user-1',
      name: 'Sam Patient',
      email: 'sam@example.com',
    });

    const req = {
      cookies: { token: result.token },
    } as Request;
    const res = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn(),
    } as unknown as Response;
    const next = vi.fn();

    requireAuth(req, res, next);

    expect(req.user).toEqual({
      id: 'user-1',
      name: 'Sam Patient',
      email: 'sam@example.com',
    });
    expect(next).toHaveBeenCalledOnce();
  });
});
