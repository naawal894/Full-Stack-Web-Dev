import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../AuthContext';

export default function LoginPage() {
  const navigate = useNavigate();
  const { signIn } = useAuth();
  const [registering, setRegistering] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setBusy(true);

    try {
      if (registering) await api.register(name, email, password);
      const session = await api.login(email, password);
      signIn(session.access_token, session.user);
      navigate('/', { replace: true });
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Unable to reach FixFlow. Check your connection and try again.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="login-shell">
      <section className="login-story">
        <Link className="brand brand-light" to="/login">
          <span className="brand-mark">f.</span>
          <span>fixflow</span>
        </Link>
        <div className="story-copy">
          <p className="eyebrow eyebrow-light">CAMPUS CARE, IN MOTION</p>
          <h1>Small fixes.<br />Better days.</h1>
          <p className="story-description">
            A clearer way to keep your campus running. Log an issue, follow
            every update, and get back to what matters.
          </p>
          <div className="story-note">
            <span className="note-line" />
            <span>Good spaces make room for good work.</span>
          </div>
        </div>
        <div className="story-footer">
          <span>FIXFLOW CAMPUS SERVICES</span>
          <span>01 — 03</span>
        </div>
        <span className="story-orbit orbit-one" />
        <span className="story-orbit orbit-two" />
      </section>

      <section className="login-panel">
        <div className="login-topline">
          <span className="connection-dot" /> CAMPUS SERVICE PORTAL
        </div>
        <div className="login-form-wrap">
          <div className="login-heading">
            <p className="eyebrow">WELCOME {registering ? 'ABOARD' : 'BACK'}</p>
            <h2>{registering ? 'Create your account' : 'Sign in to FixFlow'}</h2>
            <p>
              {registering
                ? 'Your campus account starts with a few details.'
                : 'Use your campus email to pick up where you left off.'}
            </p>
          </div>

          <form className="form-stack" onSubmit={submit}>
            {registering && (
              <label className="field">
                <span>Full name</span>
                <input
                  autoComplete="name"
                  maxLength={80}
                  minLength={2}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="e.g. Nawal Fateh"
                  required
                  value={name}
                />
              </label>
            )}
            <label className="field">
              <span>Campus email</span>
              <input
                autoComplete="email"
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@university.edu"
                required
                type="email"
                value={email}
              />
            </label>
            <label className="field">
              <span>Password</span>
              <input
                autoComplete={registering ? 'new-password' : 'current-password'}
                minLength={registering ? 6 : undefined}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                required
                type="password"
                value={password}
              />
            </label>
            {error && <p className="form-error" role="alert">{error}</p>}
            <button className="button button-primary login-submit" disabled={busy}>
              {busy ? 'Please wait…' : registering ? 'Create account' : 'Sign in'}
              <span aria-hidden="true">↗</span>
            </button>
          </form>

          <p className="auth-switch">
            {registering ? 'Already have an account?' : 'New to FixFlow?'}{' '}
            <button
              className="text-button"
              onClick={() => {
                setRegistering(!registering);
                setError('');
              }}
              type="button"
            >
              {registering ? 'Sign in' : 'Create an account'}
            </button>
          </p>
        </div>
        <p className="login-legal">A calmer campus starts with the little things.</p>
      </section>
    </main>
  );
}
