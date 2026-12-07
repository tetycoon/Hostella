/**
 * Access-token holder. The token lives in memory only, never in localStorage,
 * so an XSS bug cannot read it from storage. Sessions survive reloads through
 * the backend's httpOnly refresh cookie (see AuthService.restore).
 */
type Listener = (token: string | null) => void;

let accessToken: string | null = null;
const listeners = new Set<Listener>();

export const tokenStore = {
  get: () => accessToken,
  set(token: string | null) {
    accessToken = token;
    listeners.forEach((l) => l(token));
  },
  subscribe(listener: Listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

/** Fired when the API reports the session is no longer valid. */
export const SESSION_EXPIRED_EVENT = 'hostella:session-expired';
