import { describe, expect, it } from 'vitest';
import { signinSchema, signupSchema } from '../src/auth/auth.validation.ts';

describe('auth validation', () => {
  it('trims and accepts valid signup details', () => {
    const result = signupSchema.safeParse({
      name: '  Sam Patient  ',
      email: '  sam@example.com  ',
      password: 'secure-password',
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({
        name: 'Sam Patient',
        email: 'sam@example.com',
        password: 'secure-password',
      });
    }
  });

  it('rejects short passwords and unexpected fields', () => {
    expect(
      signinSchema.safeParse({
        email: 'sam@example.com',
        password: 'short',
      }).success,
    ).toBe(false);
    expect(
      signinSchema.safeParse({
        email: 'sam@example.com',
        password: 'secure-password',
        role: 'admin',
      }).success,
    ).toBe(false);
  });
});
