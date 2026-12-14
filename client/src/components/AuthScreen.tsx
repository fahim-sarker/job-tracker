import { useState } from 'react';
import type { FormEvent } from 'react';
import { api, ApiError, tokenStore } from '../lib/api';
import type { User } from '../lib/types';
import { Alert, ArrowRight, Check, Moon, Sparkles, Sun } from './Icons';

interface AuthScreenProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onSession: (user: User) => void;
}

const HIGHLIGHTS = [
  'Track every application in one place',
  'Move cards as your interviews progress',
  'See your response rate at a glance',
];

const PREVIEW = [
  { status: 'applied', title: 'Product designer', company: 'Northwind', rows: 2 },
  { status: 'interview', title: 'Frontend engineer', company: 'Lumen', rows: 2 },
  { status: 'offer', title: 'UI engineer', company: 'Halo', rows: 1 },
];

export function AuthScreen({ theme, onToggleTheme, onSession }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function switchMode(next: 'login' | 'register') {
    setMode(next);
    setError(null);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setPending(true);

    try {
      const session =
        mode === 'login'
          ? await api.login(email, password)
          : await api.register(name.trim(), email, password);
      tokenStore.set(session.token);
      onSession(session.user);
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : 'Something went wrong. Try again.',
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="auth">
      <section className="auth-showcase">
        <div className="brand brand-lg">
          <span className="brand-mark" aria-hidden="true">
            JT
          </span>
          <span className="brand-name">Job Tracker</span>
          <button
            type="button"
            className="icon-btn theme-toggle"
            onClick={onToggleTheme}
            aria-label={
              theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
            }
            title="Toggle theme"
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>

        <div className="auth-copy">
          <p className="eyebrow">
            <Sparkles size={14} /> Your career, in focus
          </p>
          <h1>
            Every application.
            <br />
            <em>One calm pipeline.</em>
          </h1>
          <p className="lede">
            A clear view of where each role stands, so you always know the next move.
          </p>

          <ul className="auth-points">
            {HIGHLIGHTS.map((item) => (
              <li key={item}>
                <span className="tick" aria-hidden="true">
                  <Check size={12} />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="preview" aria-hidden="true">
          {PREVIEW.map((column) => (
            <div className="preview-col" key={column.status}>
              <span className={`dot dot-${column.status}`} />
              <span className="preview-col-name">{column.status}</span>
              {Array.from({ length: column.rows }, (_, index) => (
                <div className="preview-card" key={index}>
                  <strong>{column.title}</strong>
                  <span>{column.company}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </section>

      <section className="auth-panel">
        <div className="card auth-card">
          <div className="auth-tabs" role="tablist" aria-label="Account">
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              className={mode === 'login' ? 'tab active' : 'tab'}
              onClick={() => switchMode('login')}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              className={mode === 'register' ? 'tab active' : 'tab'}
              onClick={() => switchMode('register')}
            >
              Create account
            </button>
          </div>

          <h2>{mode === 'login' ? 'Welcome back' : 'Start tracking'}</h2>
          <p className="muted">
            {mode === 'login'
              ? 'Sign in to pick up where you left off.'
              : 'Create an account. It takes less than a minute.'}
          </p>

          <form className="stack" onSubmit={handleSubmit}>
            {mode === 'register' && (
              <label className="field">
                <span>Name</span>
                <input
                  name="name"
                  autoComplete="name"
                  placeholder="Ada Lovelace"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                  maxLength={80}
                />
              </label>
            )}

            <label className="field">
              <span>Email</span>
              <input
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </label>

            <label className="field">
              <span>Password</span>
              <input
                name="password"
                type="password"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                placeholder={mode === 'register' ? 'At least 8 characters' : '••••••••'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                minLength={mode === 'register' ? 8 : 1}
              />
            </label>

            {error && (
              <p className="form-error" role="alert">
                <Alert size={16} /> {error}
              </p>
            )}

            <button
              className="btn btn-primary btn-block"
              type="submit"
              disabled={pending}
            >
              {pending ? <span className="spinner" /> : null}
              {pending ? 'Working…' : mode === 'login' ? 'Sign in' : 'Create account'}
              {!pending && <ArrowRight size={16} />}
            </button>
          </form>

          <p className="auth-switch">
            {mode === 'login' ? 'New here?' : 'Already have an account?'}{' '}
            <button
              type="button"
              className="link"
              onClick={() => switchMode(mode === 'login' ? 'register' : 'login')}
            >
              {mode === 'login' ? 'Create an account' : 'Sign in'}
            </button>
          </p>
        </div>
        <p className="footer-note">Job Tracker · keep your search organised</p>
      </section>
    </main>
  );
}
