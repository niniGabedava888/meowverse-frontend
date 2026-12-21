import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HttpError, http, setSessionExpiredHandler } from "../http";
import { getAccessToken, getRefreshToken, saveTokens } from "../tokenStorage";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const authHeader = (call: unknown[]) =>
  ((call[1] as RequestInit).headers as Record<string, string>).Authorization;

const pair = (n: number) => ({
  accessToken: `access-${n}`,
  refreshToken: `refresh-${n}`,
  user: { id: 1, email: "a@b.c", name: "A", surname: "B", createdAt: "" },
});

describe("http", () => {
  const fetchMock = vi.fn();
  const expired = vi.fn();

  beforeEach(() => {
    localStorage.clear();
    fetchMock.mockReset();
    expired.mockReset();
    vi.stubGlobal("fetch", fetchMock);
    setSessionExpiredHandler(expired);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("sends the access token and parses the response", async () => {
    saveTokens({ accessToken: "access-0", refreshToken: "refresh-0" });
    fetchMock.mockResolvedValueOnce(json({ ok: true }));

    await expect(http("/users/me")).resolves.toEqual({ ok: true });
    expect(authHeader(fetchMock.mock.calls[0]!)).toBe("Bearer access-0");
  });

  it("on 401 refreshes once, saves the new pair and retries the request", async () => {
    saveTokens({ accessToken: "access-0", refreshToken: "refresh-0" });
    fetchMock
      .mockResolvedValueOnce(json({ message: "expired" }, 401))
      .mockResolvedValueOnce(json(pair(1)))
      .mockResolvedValueOnce(json({ ok: true }));

    await expect(http("/users/me")).resolves.toEqual({ ok: true });

    expect(fetchMock.mock.calls[1]![0]).toContain("/auth/refresh");
    expect(authHeader(fetchMock.mock.calls[2]!)).toBe("Bearer access-1");
    expect(getAccessToken()).toBe("access-1");
    expect(getRefreshToken()).toBe("refresh-1");
  });

  it("shares one refresh between parallel requests", async () => {
    saveTokens({ accessToken: "access-0", refreshToken: "refresh-0" });
    fetchMock.mockImplementation((url: string, init: RequestInit) => {
      if (url.includes("/auth/refresh")) return Promise.resolve(json(pair(1)));
      const token = (init.headers as Record<string, string>).Authorization;
      return Promise.resolve(
        token === "Bearer access-1" ? json({ ok: true }) : json({}, 401),
      );
    });

    await Promise.all([http("/a"), http("/b"), http("/c")]);

    const refreshCalls = fetchMock.mock.calls.filter((c) =>
      (c[0] as string).includes("/auth/refresh"),
    );
    expect(refreshCalls).toHaveLength(1);
  });

  it("ends the session when the refresh token is rejected", async () => {
    saveTokens({ accessToken: "access-0", refreshToken: "refresh-0" });
    fetchMock
      .mockResolvedValueOnce(json({ message: "expired" }, 401))
      .mockResolvedValueOnce(json({ message: "Invalid refresh token" }, 401));

    await expect(http("/users/me")).rejects.toThrow("expired");

    expect(expired).toHaveBeenCalledOnce();
    expect(getAccessToken()).toBeNull();
    expect(getRefreshToken()).toBeNull();
  });

  it("does not log the user out when the refresh call fails for network reasons", async () => {
    saveTokens({ accessToken: "access-0", refreshToken: "refresh-0" });
    fetchMock
      .mockResolvedValueOnce(json({ message: "expired" }, 401))
      .mockRejectedValueOnce(new TypeError("Failed to fetch"));

    await expect(http("/users/me")).rejects.toThrow("expired");

    expect(expired).not.toHaveBeenCalled();
    expect(getRefreshToken()).toBe("refresh-0");
  });

  it("does not try to refresh when login itself returns 401", async () => {
    saveTokens({ accessToken: "access-0", refreshToken: "refresh-0" });
    fetchMock.mockResolvedValueOnce(
      json({ message: "Email or password is incorrect!" }, 401),
    );

    await expect(http("/auth/login", { method: "POST" })).rejects.toThrow(
      "Email or password is incorrect!",
    );
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(expired).not.toHaveBeenCalled();
  });

  it("joins validation messages that arrive as an array", async () => {
    fetchMock.mockResolvedValueOnce(
      json({ message: ["email must be an email", "name is too long"] }, 400),
    );

    await expect(http("/auth/register", { method: "POST" })).rejects.toThrow(
      "email must be an email. name is too long",
    );
  });

  it("returns undefined for 204 No Content", async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
    await expect(
      http("/auth/logout", { method: "POST" }),
    ).resolves.toBeUndefined();
  });

  it("throws an HttpError that carries the status, so callers can tell a 404 from a failure", async () => {
    fetchMock.mockResolvedValueOnce(
      json({ message: "No such profile found" }, 404),
    );

    const error = await http("/sitter-profile/me").catch((e: unknown) => e);

    expect(error).toBeInstanceOf(HttpError);
    expect((error as HttpError).status).toBe(404);
    expect((error as HttpError).message).toBe("No such profile found");
  });
});
