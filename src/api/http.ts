import type { AuthResponse } from "@/types/auth";
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  saveTokens,
} from "./tokenStorage";

const API_URL = import.meta.env.VITE_API_URL;

/** An error that remembers the HTTP status, so callers can tell a 404 ("not there") from a real failure. */
export class HttpError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "HttpError";
    this.status = status;
  }
}

// Called when the session is really over (refresh token rejected or missing).
// The app decides what that means, usually "go to /login", so this file does not import the router.
let onSessionExpired: (() => void) | null = null;

export function setSessionExpiredHandler(handler: () => void) {
  onSessionExpired = handler;
}

function send(path: string, options: RequestInit, token: string | null) {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  return fetch(API_URL + path, { ...options, headers });
}

async function readErrorMessage(response: Response): Promise<string> {
  let message = `Request failed (${response.status})`;
  try {
    const error = await response.json();
    if (Array.isArray(error.message)) {
      message = error.message.join(". ");
    } else if (error.message) {
      message = error.message;
    }
  } catch {
    // The body was not JSON, so keep the default message.
  }
  return message;
}

type RefreshResult = "ok" | "rejected" | "failed";

async function refreshSession(): Promise<RefreshResult> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) {
    return "rejected";
  }

  let response: Response;
  try {
    response = await send(
      "/auth/refresh",
      { method: "POST", body: JSON.stringify({ refreshToken }) },
      null,
    );
  } catch {
    // Network problem: the session may be fine, so do not log the user out.
    return "failed";
  }

  if (response.ok) {
    const data: AuthResponse = await response.json();
    saveTokens(data);
    return "ok";
  }

  // 401 / 400 mean the refresh token is expired, revoked or unknown: the session is over.
  // Anything else (a 5xx, a 429) is a server hiccup, not a reason to log out.
  return response.status === 401 || response.status === 400
    ? "rejected"
    : "failed";
}

// If several requests get a 401 at the same moment they all share ONE refresh call.
// Refresh tokens work only once, so a second parallel refresh would fail.
let refreshInFlight: Promise<RefreshResult> | null = null;

function refreshOnce() {
  refreshInFlight ??= refreshSession().finally(() => {
    refreshInFlight = null;
  });
  return refreshInFlight;
}

export async function http<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const sentToken = getAccessToken();
  let response = await send(path, options, sentToken);

  // Auth endpoints answer 401 for "wrong password", which refreshing cannot fix.
  if (response.status === 401 && !path.startsWith("/auth/")) {
    const latestToken = getAccessToken();
    let canRetry = false;

    if (latestToken && latestToken !== sentToken) {
      // Another tab already refreshed while this request was in flight: just retry.
      canRetry = true;
    } else {
      const result = await refreshOnce();
      if (result === "rejected") {
        clearTokens();
        onSessionExpired?.();
      }
      canRetry = result === "ok";
    }

    if (canRetry) {
      response = await send(path, options, getAccessToken());
    }
  }

  if (!response.ok) {
    throw new HttpError(await readErrorMessage(response), response.status);
  }

  // 204 No Content (for example logout) has no body to parse.
  if (response.status === 204) {
    return undefined as T;
  }

  return response.json();
}
