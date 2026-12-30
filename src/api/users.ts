import { http } from "./http";
import type { CurrentUser } from "@/types/user";

export function getMe(): Promise<CurrentUser> {
  return http<CurrentUser>("/users/me");
}

/** A `null` phone removes the number. */
export const updateMe = (input: { name: string; surname: string; phone: string | null }) =>
  http<CurrentUser>("/users/me", { method: "PATCH", body: JSON.stringify(input) });
