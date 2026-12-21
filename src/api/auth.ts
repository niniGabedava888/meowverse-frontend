import { http } from "./http";
import { clearTokens, getRefreshToken } from "./tokenStorage";
import type { AuthResponse, LoginRequest, RegisterRequest } from "@/types/auth";

export function register(data: RegisterRequest): Promise<AuthResponse> {
  return http<AuthResponse>("/auth/register", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export function login(data: LoginRequest): Promise<AuthResponse> {
  return http<AuthResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

/** Revokes the refresh token on the server, and clears the tokens here even if that call fails. */
export async function logout(): Promise<void> {
  const refreshToken = getRefreshToken();
  try {
    if (refreshToken) {
      await http<void>("/auth/logout", {
        method: "POST",
        body: JSON.stringify({ refreshToken }),
      });
    }
  } finally {
    clearTokens();
  }
}
