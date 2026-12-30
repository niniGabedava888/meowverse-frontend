import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import { useAuthStore } from "../auth-store";
import {
  getAccessToken,
  getRefreshToken,
  saveTokens,
} from "@/api/tokenStorage";
import { logout as logoutRequest } from "@/api/auth";
import { getMe } from "@/api/users";
import type { AuthResponse } from "@/types/auth";

vi.mock("@/api/users", () => ({ getMe: vi.fn() }));
vi.mock("@/api/auth", () => ({ logout: vi.fn() }));

const auth: AuthResponse = {
  accessToken: "access-1",
  refreshToken: "refresh-1",
  user: {
    id: 7,
    email: "nino@test.local",
    name: "Nino",
    surname: "G",
    createdAt: "2026-12-21T00:00:00.000Z",
  },
};

describe("auth store", () => {
  beforeEach(() => {
    localStorage.clear();
    setActivePinia(createPinia());
    vi.mocked(getMe).mockReset();
    vi.mocked(logoutRequest).mockReset();
  });

  it("starts logged out", () => {
    const store = useAuthStore();
    expect(store.user).toBeNull();
    expect(store.isLoggedIn).toBe(false);
  });

  it("setSession saves both tokens and keeps only the session fields of the user", () => {
    const store = useAuthStore();
    store.setSession(auth);

    expect(getAccessToken()).toBe("access-1");
    expect(getRefreshToken()).toBe("refresh-1");
    expect(store.user).toEqual({
      id: 7,
      email: "nino@test.local",
      name: "Nino",
      surname: "G",
    });
    expect(store.isLoggedIn).toBe(true);
  });

  it("loadUser restores the user after a refresh when tokens exist", async () => {
    saveTokens({ accessToken: "a", refreshToken: "r" });
    vi.mocked(getMe).mockResolvedValue({
      id: 7,
      email: "nino@test.local",
      name: "Nino",
      surname: "G",
      phone: null, profilePhotoUrl: "https://example.com/p.jpg",
    });

    const store = useAuthStore();
    await store.loadUser();

    expect(store.user).toEqual({
      id: 7,
      email: "nino@test.local",
      name: "Nino",
      surname: "G",
    });
    expect(store.isLoggedIn).toBe(true);
  });

  it("loadUser does nothing without a token or when the user is already loaded", async () => {
    const store = useAuthStore();
    await store.loadUser();
    expect(getMe).not.toHaveBeenCalled();

    store.setSession(auth);
    await store.loadUser();
    expect(getMe).not.toHaveBeenCalled();
  });

  it("loadUser leaves the user empty when the request fails", async () => {
    saveTokens({ accessToken: "a", refreshToken: "r" });
    vi.mocked(getMe).mockRejectedValue(new Error("nope"));

    const store = useAuthStore();
    await store.loadUser();

    expect(store.user).toBeNull();
    expect(store.isLoggedIn).toBe(false);
  });

  it("logout clears the user even when the server call fails", async () => {
    const store = useAuthStore();
    store.setSession(auth);
    vi.mocked(logoutRequest).mockRejectedValue(new Error("offline"));

    await expect(store.logout()).resolves.toBeUndefined();
    expect(store.user).toBeNull();
  });

  it("clearSession forgets the user in memory", () => {
    const store = useAuthStore();
    store.setSession(auth);
    store.clearSession();
    expect(store.isLoggedIn).toBe(false);
  });
});
