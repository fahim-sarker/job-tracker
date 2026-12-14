import { useCallback, useEffect, useState } from 'react';
import { AuthScreen } from './components/AuthScreen';
import { Workspace } from './components/Workspace';
import { api, tokenStore } from './lib/api';
import { useTheme } from './lib/theme';
import type { User } from './lib/types';
import './styles.css';

export default function App() {
  const { theme, toggle } = useTheme();
  const [user, setUser] = useState<User | null>(null);
  const [booting, setBooting] = useState(() => Boolean(tokenStore.get()));

  useEffect(() => {
    if (!tokenStore.get()) return;

    let active = true;
    api
      .me()
      .then(({ user: current }) => {
        if (active) setUser(current);
      })
      .catch(() => tokenStore.clear())
      .finally(() => {
        if (active) setBooting(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const signOut = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  if (booting) {
    return (
      <div className="boot">
        <span className="brand-mark brand-mark-lg" aria-hidden="true">
          JT
        </span>
        <span className="spinner" />
        <p className="muted small">Opening your pipeline…</p>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen theme={theme} onToggleTheme={toggle} onSession={setUser} />;
  }

  return (
    <Workspace user={user} theme={theme} onToggleTheme={toggle} onSignOut={signOut} />
  );
}
