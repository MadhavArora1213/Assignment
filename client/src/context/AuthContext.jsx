import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import client from '../api/client.js';

const AuthContext = createContext(null);

const TOKEN_KEY = 'ocai_token';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));

  const signOut = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }, []);

  // Session hydration — restores the user on page refresh from a stored token.
  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return;

    let cancelled = false;
    client
      .get('/auth/me')
      .then((res) => {
        if (!cancelled) setUser(res.data.user);
      })
      .catch(() => {
        if (!cancelled) signOut();
      })
      .finally(() => {
        if (!cancelled) setBooting(false);
      });

    // The API client clears the token on 401s; mirror that here.
    const onUnauthorized = () => setUser(null);
    window.addEventListener('ocai:unauthorized', onUnauthorized);
    return () => {
      cancelled = true;
      window.removeEventListener('ocai:unauthorized', onUnauthorized);
    };
  }, [signOut]);

  const signIn = useCallback((data) => {
    localStorage.setItem(TOKEN_KEY, data.token);
    setUser(data.user);
  }, []);

  const value = useMemo(
    () => ({ user, booting, signIn, signOut }),
    [user, booting, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}
