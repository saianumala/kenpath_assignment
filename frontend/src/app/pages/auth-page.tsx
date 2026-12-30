import { useState } from 'react';
import type { FormEvent } from 'react';
import styles from '../app.module.css';
import { signIn, signUp } from '../services/api-client';
import type { User } from '../services/api-client';
import { getErrorMessage } from '../date-utils';

interface AuthPageProps {
  initialError: string;
  onAuthenticated: (user: User) => void;
}

export function AuthPage({ initialError, onAuthenticated }: AuthPageProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(initialError);
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);

    try {
      if (mode === 'signup') {
        await signUp({ name, email, password });
        setMode('signin');
        setPassword('');
        setSuccess('Account created. Sign in to continue.');
      } else {
        const result = await signIn({ email, password });
        onAuthenticated(result.user);
      }
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  function changeMode(nextMode: 'signin' | 'signup') {
    setMode(nextMode);
    setError('');
    setSuccess('');
  }

  return (
    <main className={styles.authPage}>
      <section className={styles.authCard} aria-labelledby="auth-title">
        <div className={styles.brandMark} aria-hidden="true">
          S
        </div>
        <p className={styles.eyebrow}>YOUR DAILY HEALTH COMPANION</p>
        <h1 id="auth-title">Sweety</h1>
        <p className={styles.muted}>
          Keep track of your blood glucose, one reading at a time.
        </p>

        <div
          className={styles.authTabs}
          role="tablist"
          aria-label="Account options"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signin'}
            className={mode === 'signin' ? styles.activeTab : ''}
            onClick={() => changeMode('signin')}
          >
            Sign in
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signup'}
            className={mode === 'signup' ? styles.activeTab : ''}
            onClick={() => changeMode('signup')}
          >
            Create account
          </button>
        </div>

        <form className={styles.form} onSubmit={handleSubmit}>
          {mode === 'signup' && (
            <label>
              Name
              <input
                autoComplete="name"
                maxLength={100}
                onChange={(event) => setName(event.target.value)}
                required
                value={name}
              />
            </label>
          )}
          <label>
            Email
            <input
              autoComplete="email"
              onChange={(event) => setEmail(event.target.value)}
              required
              type="email"
              value={email}
            />
          </label>
          <label>
            Password
            <input
              autoComplete={
                mode === 'signin' ? 'current-password' : 'new-password'
              }
              minLength={8}
              onChange={(event) => setPassword(event.target.value)}
              required
              type="password"
              value={password}
            />
          </label>
          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}
          {success && (
            <p className={styles.success} role="status">
              {success}
            </p>
          )}
          <button
            className={styles.primaryButton}
            disabled={submitting}
            type="submit"
          >
            {submitting
              ? 'Please wait…'
              : mode === 'signin'
                ? 'Sign in'
                : 'Create account'}
          </button>
        </form>
      </section>
    </main>
  );
}
