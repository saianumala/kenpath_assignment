import { useCallback, useEffect, useState } from 'react';
import styles from './app.module.css';
import { ApiError, getCurrentUser } from './services/api-client';
import type { User } from './services/api-client';
import { AuthPage } from './pages/auth-page';
import { DashboardPage } from './pages/dashboard-page';
import { getErrorMessage } from './date-utils';

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState('');

  const handleSessionExpired = useCallback(() => {
    setUser(null);
    setAuthError('Your session expired. Please sign in again.');
  }, []);

  const handleSignedOut = useCallback(() => {
    setUser(null);
    setAuthError('');
  }, []);

  useEffect(() => {
    let active = true;
    getCurrentUser()
      .then(({ user: currentUser }) => {
        if (active) setUser(currentUser);
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (error instanceof ApiError && error.status === 401) {
          return;
        }
        setAuthError(getErrorMessage(error));
      })
      .finally(() => {
        if (active) setAuthReady(true);
      });

    return () => {
      active = false;
    };
  }, []);

  if (!authReady) {
    return (
      <main className={styles.authPage}>
        <p role="status">Checking your session…</p>
      </main>
    );
  }

  if (!user) {
    return (
      <AuthPage
        initialError={authError}
        onAuthenticated={(authenticatedUser) => {
          setAuthError('');
          setUser(authenticatedUser);
        }}
      />
    );
  }

  return (
    <DashboardPage
      onSessionExpired={handleSessionExpired}
      onSignedOut={handleSignedOut}
      user={user}
    />
  );
}

export default App;
