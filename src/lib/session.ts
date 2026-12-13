// The Meta API token is the only session state this app keeps. It is stored
// once after login and attached to every protected request.
const TOKEN_KEY = "social-web.meta-token";

export const AUTH_EXPIRED_EVENT = "social-web:auth-expired";

export function getToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string) {
  try {
    window.localStorage.setItem(TOKEN_KEY, token);
  } catch {
    // A blocked storage area must not break a working session.
  }
}

export function clearToken() {
  try {
    window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Ignore storage failures.
  }
}

export function notifyAuthExpired() {
  clearToken();
  window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
}
