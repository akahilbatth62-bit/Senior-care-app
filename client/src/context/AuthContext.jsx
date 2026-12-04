/**
 * AuthContext keeps "who is logged in" in ONE place and shares it with every component.
 * Flow: on page load we look for a saved token -> ask the API "who am I?" (/auth/me)
 * -> store the user. login()/register() save the token; logout() removes it.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AuthContext } from './authContextObject';
import { authApi } from '../api/endpoints';
import { setUnauthorizedHandler, tokenStorage } from '../api/client';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // true until we know whether a saved token is still valid (avoids flashing the login page)
  const [loading, setLoading] = useState(() => Boolean(tokenStorage.get()));

  const logout = useCallback(() => {
    tokenStorage.clear();
    setUser(null);
    authApi.logout().catch(() => {});
  }, []);

  useEffect(() => {
    // If any API call returns 401 (expired token), log out everywhere.
    setUnauthorizedHandler(() => {
      tokenStorage.clear();
      setUser(null);
    });
    if (!tokenStorage.get()) return;
    authApi
      .me()
      .then((data) => setUser(data.user))
      .catch(() => tokenStorage.clear())
      .finally(() => setLoading(false));
  }, []);

  const handleAuth = useCallback((data) => {
    tokenStorage.set(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const value = useMemo(
    () => ({
      user,
      loading,
      isAuthenticated: Boolean(user),
      login: async (credentials) => handleAuth(await authApi.login(credentials)),
      register: async (form) => handleAuth(await authApi.register(form)),
      logout,
      updateUser: setUser,
    }),
    [user, loading, logout, handleAuth],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
