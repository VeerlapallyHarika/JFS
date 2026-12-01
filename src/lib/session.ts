/**
 * Session persistence for the prototype.
 *
 * The access token is kept in `localStorage` only so that a page refresh does
 * not silently sign the user out during development. A production deployment
 * should prefer an HttpOnly, Secure, SameSite cookie issued by Spring Security
 * so that tokens are never readable by JavaScript.
 */

const TOKEN_KEY = "medibridge.accessToken";
const EXPIRES_KEY = "medibridge.tokenExpiresAt";
const USER_KEY = "medibridge.user";

export function getAccessToken(): string | null {
  try {
    const expiresAt = Number(localStorage.getItem(EXPIRES_KEY) ?? 0);
    if (expiresAt && Date.now() > expiresAt) {
      clearSession();
      return null;
    }
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function saveSession(token: string, expiresInSeconds: number): void {
  try {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(EXPIRES_KEY, String(Date.now() + expiresInSeconds * 1000));
  } catch {
    /* storage unavailable — session simply won't persist across refreshes */
  }
}

export function clearSession(): void {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(EXPIRES_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {
    /* ignore */
  }
}

export function saveCachedUser(serialised: string): void {
  try {
    localStorage.setItem(USER_KEY, serialised);
  } catch {
    /* ignore */
  }
}

export function readCachedUser(): string | null {
  try {
    return localStorage.getItem(USER_KEY);
  } catch {
    return null;
  }
}

export function hasSession(): boolean {
  return getAccessToken() !== null;
}
