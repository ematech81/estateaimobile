import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { api, setUnauthorizedHandler, type UserProfile } from '@/lib/api';
import { clearToken, getCachedToken, loadProfile, loadToken, saveProfile, saveToken } from '@/lib/tokenStorage';

interface AuthContextValue {
  /** True once the initial keystore read has finished — screens shouldn't redirect before this. */
  isBootstrapping: boolean;
  isAuthenticated: boolean;
  user: UserProfile | null;
  /** Set when the session ended on its own (expired/revoked token) rather than by the user. */
  sessionExpired: boolean;
  login: (token: string, user: UserProfile, remember?: boolean) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (user: UserProfile) => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [user, setUserState] = useState<UserProfile | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);

  const setUser = useCallback((next: UserProfile) => {
    setUserState(next);
    void saveProfile(next);
  }, []);

  const logout = useCallback(async () => {
    await clearToken();
    setUserState(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const token = getCachedToken();
    const { user: fresh } = await api.getMe();
    // Ignore a reply that arrives after sign-out or an account switch.
    if (getCachedToken() === token) setUser(fresh);
  }, [setUser]);

  // Attach the 401 handler once: an authenticated request that comes back
  // 401 means the token is no longer good, so drop it and let the guards
  // bounce the user to sign-in instead of leaving a broken "logged in" UI.
  useEffect(() => {
    setUnauthorizedHandler(() => {
      console.warn('The server rejected the saved session (401). Signing out.');
      void logout();
      setSessionExpired(true);
    });
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  // Restore the session from the keystore at launch. The cached profile is
  // shown straight away and then refreshed: a network failure must NOT look
  // like a logout. Only a real 401 signs out (handled above).
  useEffect(() => {
    (async () => {
      if (await loadToken()) {
        const cachedUser = await loadProfile<UserProfile>();
        if (cachedUser) {
          setUserState(cachedUser);
          setIsBootstrapping(false);
        }
        await refreshUser().catch((err) => console.warn('Could not refresh your profile:', err?.status, err?.message));
      } else {
        console.warn('No saved session on this phone.');
      }
      setIsBootstrapping(false);
    })();
  }, [refreshUser]);

  // Try again whenever the app returns to the foreground.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active' && getCachedToken()) void refreshUser().catch(() => {});
    });
    return () => subscription.remove();
  }, [refreshUser]);

  const login = useCallback(
    async (token: string, signedIn: UserProfile, remember = true) => {
      await saveToken(token, remember);
      setSessionExpired(false);
      setUser(signedIn);
    },
    [setUser],
  );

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
