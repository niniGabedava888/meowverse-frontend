import { HttpError, http } from "./http";
import type { SitterProfile, SitterProfileInput } from "@/types/sitterProfile";

/** The profile of the logged-in user, or null if they have not created one yet. */
export async function getMySitterProfile(): Promise<SitterProfile | null> {
  try {
    return await http<SitterProfile>("/sitter-profile/me");
  } catch (error) {
    if (error instanceof HttpError && error.status === 404) return null;
    throw error;
  }
}

export const createSitterProfile = (input: SitterProfileInput) =>
  http<SitterProfile>("/sitter-profile", {
    method: "POST",
    body: JSON.stringify(input),
  });

export const updateSitterProfile = (input: SitterProfileInput) =>
  http<SitterProfile>("/sitter-profile/me", {
    method: "PATCH",
    body: JSON.stringify(input),
  });
