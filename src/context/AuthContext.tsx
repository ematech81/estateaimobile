import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { api, setUnauthorizedHandler, type UserProfile } from '@/lib/api';
import { clearToken, loadToken, saveToken } from '@/lib/tokenStorage';

interface AuthContextValue {
  /** True once the initial keystore read has finished — screens shouldn't redirect before this. */
  isBootstrapping: boolean;
  isAuthenticated: boolean;
  user: UserProfile | null;
  /** Set when the session ended on its own (expired/revoked token) rather than by the user. */
  sessionExpired: boolean;
  login: (token: string) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (user: UserProfile) => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);

  const logout = useCallback(async () => {
    await clearToken();
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const { user: fresh } = await api.getMe();
    setUser(fresh);
  }, []);

  // Attach the 401 handler once: an authenticated request that comes back
  // 401 means the token is no longer good, so drop it and let the guards
  // bounce the user to sign-in instead of leaving a broken "logged in" UI.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      void logout();
      setSessionExpired(true);
    });
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  // Restore the session from the keystore at launch.
  useEffect(() => {
    (async () => {
      const token = await loadToken();
      if (token) {
        try {
          await refreshUser();
        } catch (err) {
          // A network failure must NOT log the user out — only a real 401 does
          // (handled above). Leave the token in place and let a later call retry.
          if ((err as { status?: number }).status === 401) {
            await logout();
            setSessionExpired(true);
          }
        }
      }
      setIsBootstrapping(false);
    })();
  }, [refreshUser, logout]);

  const login = useCallback(async (token: string) => {
    await saveToken(token);
    setSessionExpired(false);
    try {
      await refreshUser();
    } catch {
      // Token is valid enough to start; the profile will retry on next screen.
    }
  }, [refreshUser]);

  return (
    <AuthContext.Provider
      value={{
        isBootstrapping,
        isAuthenticated: !!user,
        user,
        sessionExpired,
        login,
        logout,
        setUser,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
