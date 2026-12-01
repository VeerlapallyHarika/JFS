import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { LoginRequest, RegisterRequest, Role, User } from "@/types";
import { authService } from "@/services";
import { onSessionExpired } from "@/services";
import { hasSession, readCachedUser } from "@/lib/session";

/**
 * Authentication context.
 *
 * Holds the signed-in user and exposes sign-in / register / sign-out. The
 * backend remains the authority: these helpers do not grant access on their
 * own, they only reflect what the server returned.
 */

interface AuthContextValue {
  user: User | null;
  /** True while the initial session hydration is in flight. */
  initialising: boolean;
  isAuthenticated: boolean;
  login: (credentials: LoginRequest) => Promise<User>;
  register: (input: RegisterRequest) => Promise<User>;
  logout: () => void;
  hasRole: (...roles: Role[]) => boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readCachedUserSafe(): User | null {
  try {
    const raw = readCachedUser();
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() =>
    hasSession() ? readCachedUserSafe() : null,
  );
  const [initialising, setInitialising] = useState(hasSession());

  // Re-validate the cached session against the backend on mount.
  useEffect(() => {
    let cancelled = false;
    if (!hasSession()) return;

    authService
      .fetchMe()
      .then((me) => {
        if (!cancelled) setUser(me);
      })
      .catch(() => {
        if (!cancelled) setUser(null);
      })
      .finally(() => {
        if (!cancelled) setInitialising(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // The HTTP layer notifies us when the backend reports the token is invalid.
  useEffect(
    () =>
      onSessionExpired(() => {
        setUser(null);
      }),
    [],
  );

  const login = useCallback(async (credentials: LoginRequest) => {
    const session = await authService.login(credentials);
    setUser(session.user);
    return session.user;
  }, []);

  const register = useCallback(async (input: RegisterRequest) => {
    const session = await authService.register(input);
    setUser(session.user);
    return session.user;
  }, []);

  const logout = useCallback(() => {
    authService.logout();
    setUser(null);
  }, []);

  const hasRole = useCallback(
    (...roles: Role[]) => (user ? roles.includes(user.role) : false),
    [user],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      initialising,
      isAuthenticated: user !== null,
      login,
      register,
      logout,
      hasRole,
    }),
    [user, initialising, login, register, logout, hasRole],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside an <AuthProvider>.");
  return context;
}
