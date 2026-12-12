import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useStore } from '../StoreContext';

interface AuthPageProps {
  mode: 'login' | 'signup';
}

export function AuthPage({ mode }: AuthPageProps) {
  const isSignup = mode === 'signup';
  const { signIn, signUp, user } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const returnTo = (location.state as { from?: string } | null)?.from || '/';

  useEffect(() => {
    if (user) navigate('/account', { replace: true });
  }, [navigate, user]);

  if (user) return null;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    try {
      if (isSignup) await signUp({ name, email, password, phone });
      else await signIn(email, password);
      navigate(returnTo, { replace: true });
    } catch {
      return;
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-section">
      <section className="auth-card">
        <h1>{isSignup ? 'Create Account' : 'Welcome Back'}</h1>
        <p className="auth-subtitle">{isSignup ? 'Join the ETHNC community.' : 'Sign in to your ETHNC account.'}</p>
        <form className="auth-form" onSubmit={submit}>
          {isSignup && (
            <div className="form-group">
              <label htmlFor="auth-name">Full name</label>
              <input id="auth-name" value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" required minLength={2} />
            </div>
          )}
          <div className="form-group">
            <label htmlFor="auth-email">Email address</label>
            <input id="auth-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required />
          </div>
          {isSignup && (
            <div className="form-group">
              <label htmlFor="auth-phone">Phone number</label>
              <input id="auth-phone" type="tel" value={phone} onChange={(event) => setPhone(event.target.value)} autoComplete="tel" />
            </div>
          )}
          <div className="form-group">
            <label htmlFor="auth-password">Password</label>
            <input id="auth-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={isSignup ? 'new-password' : 'current-password'} required minLength={6} />
          </div>
          <button className="btn-auth" type="submit" disabled={submitting}>{submitting ? 'Please wait…' : isSignup ? 'Create Account' : 'Sign In'}</button>
        </form>
        <p className="auth-switch">
          {isSignup ? 'Already have an account? ' : 'New to ETHNC? '}
          <Link to={isSignup ? '/login' : '/signup'}>{isSignup ? 'Sign in' : 'Create an account'}</Link>
        </p>
      </section>
    </main>
  );
}
