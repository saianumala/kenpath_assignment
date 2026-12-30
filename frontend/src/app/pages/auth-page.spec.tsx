import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthPage } from './auth-page';
import { ApiError } from '../services/api-client';
import type { User } from '../services/api-client';

const api = vi.hoisted(() => ({
  signIn: vi.fn(),
  signUp: vi.fn(),
}));

vi.mock('../services/api-client', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../services/api-client')>()),
  ...api,
}));

const user: User = {
  id: 'user-1',
  name: 'Sam Patient',
  email: 'sam@example.com',
};

describe('AuthPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('creates an account and confirms that the user can sign in', async () => {
    api.signUp.mockResolvedValue({ user });
    const onAuthenticated = vi.fn();
    render(<AuthPage initialError="" onAuthenticated={onAuthenticated} />);

    fireEvent.click(screen.getByRole('tab', { name: 'Create account' }));
    fireEvent.change(screen.getByLabelText('Name'), {
      target: { value: user.name },
    });
    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: user.email },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'secure-password' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }));

    expect((await screen.findByRole('status')).textContent).toContain(
      'Account created. Sign in to continue.',
    );
    expect(api.signUp).toHaveBeenCalledWith({
      name: user.name,
      email: user.email,
      password: 'secure-password',
    });
    expect(onAuthenticated).not.toHaveBeenCalled();
  });

  it('shows signin errors returned by the API', async () => {
    api.signIn.mockRejectedValue(new ApiError('Invalid credentials', 401));
    render(<AuthPage initialError="" onAuthenticated={vi.fn()} />);

    fireEvent.change(screen.getByLabelText('Email'), {
      target: { value: user.email },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'secure-password' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toContain(
        'Invalid credentials',
      );
    });
  });
});
