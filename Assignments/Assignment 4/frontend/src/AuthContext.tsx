import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { User } from './types';

interface AuthState {
  token: string;
  user: User;
}

interface AuthContextValue {
  auth: AuthState | null;
  signIn: (token: string, user: User) => void;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readAuth(): AuthState | null {
  const token = localStorage.getItem('fixflow_token');
  const serializedUser = localStorage.getItem('fixflow_user');
  if (!token || !serializedUser) return null;

  try {
    const user = JSON.parse(serializedUser) as User;
    if (!user.id || !user.role || !user.email) {
      throw new Error('Saved FixFlow account is incomplete.');
    }
    return { token, user };
  } catch (error) {
    console.error('Could not restore the saved FixFlow session.', error);
    localStorage.removeItem('fixflow_token');
    localStorage.removeItem('fixflow_user');
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [auth, setAuth] = useState<AuthState | null>(readAuth);

  const value = useMemo<AuthContextValue>(
    () => ({
      auth,
      signIn: (token, user) => {
        localStorage.setItem('fixflow_token', token);
        localStorage.setItem('fixflow_user', JSON.stringify(user));
        setAuth({ token, user });
      },
      signOut: () => {
        localStorage.removeItem('fixflow_token');
        localStorage.removeItem('fixflow_user');
        setAuth(null);
      },
    }),
    [auth],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider.');
  return context;
}
