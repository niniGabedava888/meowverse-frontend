import { http } from "./http";
import type { CurrentUser } from "@/types/user";

export function getMe(): Promise<CurrentUser> {
  return http<CurrentUser>("/users/me");
}

/** `null` removes the number. */
export const updateMyPhone = (phone: string | null) =>
  http<CurrentUser>("/users/me", { method: "PATCH", body: JSON.stringify({ phone }) });
