export interface RegisterRequest {
  email: string;
  name: string;
  surname: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthUser {
  id: number;
  email: string;
  name: string;
  surname: string;
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
}

/** The few user fields the app keeps in memory for the whole session. Both AuthUser and CurrentUser fit it. */
export type SessionUser = Pick<AuthUser, "id" | "email" | "name" | "surname">;
