import { http } from "./http";
import type { CurrentUser } from "@/types/user";

export function getMe(): Promise<CurrentUser> {
  return http<CurrentUser>("/users/me");
}
