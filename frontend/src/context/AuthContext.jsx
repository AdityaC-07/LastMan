import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../services/api.js';

const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('lastman_token'));
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(token));
  useEffect(() => {
    if (!token) { setLoading(false); return; }
    api('/api/auth/me', { token }).then((data) => setUser(data.user)).catch(() => { localStorage.removeItem('lastman_token'); setToken(null); setUser(null); }).finally(() => setLoading(false));
  }, [token]);
  async function authenticate(path, payload) {
    const data = await api(path, { method: 'POST', body: JSON.stringify(payload) });
    localStorage.setItem('lastman_token', data.token);
    setUser(data.user);
    setToken(data.token);
    return data.user;
  }
  const value = useMemo(() => ({ user, token, loading, login: (payload) => authenticate('/api/auth/login', payload), register: (payload) => authenticate('/api/auth/register', payload), logout: () => { localStorage.removeItem('lastman_token'); setToken(null); setUser(null); } }), [user, token, loading]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
