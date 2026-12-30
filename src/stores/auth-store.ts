import { defineStore } from "pinia";
import { computed, ref } from "vue";
import { logout as logoutRequest } from "@/api/auth";
import { getAccessToken, saveTokens } from "@/api/tokenStorage";
import { getMe } from "@/api/users";
import type { AuthResponse, SessionUser } from "@/types/auth";

// Keep only the fields the app really uses, so extra ones (createdAt, profilePhotoUrl) don't leak in.
function toSessionUser({ id, email, name, surname }: SessionUser): SessionUser {
  return { id, email, name, surname };
}

export const useAuthStore = defineStore("auth", () => {
  const user = ref<SessionUser | null>(null);

  // Depends on `user` only. Tokens live in localStorage, which Vue cannot watch, so a computed
  // that read them would go stale.
  const isLoggedIn = computed(() => user.value !== null);

  /** Called after a successful login or register. */
  function setSession(auth: AuthResponse) {
    saveTokens({
      accessToken: auth.accessToken,
      refreshToken: auth.refreshToken,
    });
    user.value = toSessionUser(auth.user);
  }

  /**
   * After a page refresh the tokens survive in localStorage but `user` (memory) is gone,
   * so fetch it again. Does nothing when there is no session or the user is already loaded.
   */
  async function loadUser() {
    if (!getAccessToken() || user.value) return;

    try {
      user.value = toSessionUser(await getMe());
    } catch {
      // http.ts already clears the tokens when the session is really over, so only reset memory.
      user.value = null;
    }
  }

  /** Forget the user in memory only. Used when http.ts reports that the session expired. */
  function clearSession() {
    user.value = null;
  }

  /** Keeps the header in step after the user edits their own details. */
  function setUser(updated: SessionUser) {
    user.value = toSessionUser(updated);
  }

  /** Best effort: whatever the server says, this device ends up logged out. */
  async function logout() {
    try {
      await logoutRequest();
    } catch {
      // The tokens are cleared locally either way, so a failed server call is not worth showing.
    } finally {
      user.value = null;
    }
  }

  return { user, isLoggedIn, setSession, setUser, loadUser, clearSession, logout };
});
