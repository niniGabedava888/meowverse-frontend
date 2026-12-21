// The one place that knows where the tokens live. Today that is localStorage; the Pinia auth
// store will sit on top of these functions, so nothing else should touch localStorage for tokens.

const ACCESS_KEY = "accessToken";
const REFRESH_KEY = "refreshToken";

export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

export function getAccessToken(): string | null {
  return localStorage.getItem(ACCESS_KEY);
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_KEY);
}

export function saveTokens({ accessToken, refreshToken }: Tokens) {
  localStorage.setItem(ACCESS_KEY, accessToken);
  localStorage.setItem(REFRESH_KEY, refreshToken);
}

export function clearTokens() {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
}
