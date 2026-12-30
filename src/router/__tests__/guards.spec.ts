import { beforeEach, describe, expect, it, vi } from "vitest";
import { createPinia, setActivePinia } from "pinia";
import router from "../index";
import { saveTokens } from "@/api/tokenStorage";
import { getMe } from "@/api/users";

vi.mock("@/api/users", () => ({ getMe: vi.fn() }));
vi.mock("@/api/auth", () => ({ logout: vi.fn() }));

const me = {
  id: 1,
  email: "a@b.c",
  name: "Nino",
  surname: "G",
  phone: null, profilePhotoUrl: null,
};

async function visit(path: string) {
  await router.push(path);
  return router.currentRoute.value.name;
}

describe("route guards", () => {
  beforeEach(async () => {
    localStorage.clear();
    setActivePinia(createPinia());
    vi.mocked(getMe).mockReset();
    // Park the router on a public page so every test starts from the same place.
    await router.replace("/register");
  });

  it("sends a logged-out user from a private page to login", async () => {
    expect(await visit("/")).toBe("login");
  });

  it("lets a logged-out user open login and register", async () => {
    expect(await visit("/login")).toBe("login");
    expect(await visit("/register")).toBe("register");
  });

  it("restores the user from the tokens and lets them in", async () => {
    saveTokens({ accessToken: "a", refreshToken: "r" });
    vi.mocked(getMe).mockResolvedValue(me);

    expect(await visit("/")).toBe("home");
    expect(getMe).toHaveBeenCalledOnce();
  });

  it("keeps a logged-in user out of login and register", async () => {
    saveTokens({ accessToken: "a", refreshToken: "r" });
    vi.mocked(getMe).mockResolvedValue(me);

    expect(await visit("/login")).toBe("home");
    expect(await visit("/register")).toBe("home");
  });

  it("sends the user to login when the stored session turns out to be dead", async () => {
    saveTokens({ accessToken: "a", refreshToken: "r" });
    vi.mocked(getMe).mockRejectedValue(new Error("expired"));

    expect(await visit("/")).toBe("login");
  });

  it("redirects unknown URLs to home, which then requires login", async () => {
    expect(await visit("/does-not-exist")).toBe("login");
  });
});
