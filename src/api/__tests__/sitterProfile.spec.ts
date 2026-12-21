import { beforeEach, describe, expect, it, vi } from "vitest";
import { getMySitterProfile } from "../sitterProfile";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

describe("getMySitterProfile", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    localStorage.clear();
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  it("returns the profile when there is one", async () => {
    fetchMock.mockResolvedValueOnce(json({ id: 1, city: "Tbilisi" }));
    await expect(getMySitterProfile()).resolves.toMatchObject({
      city: "Tbilisi",
    });
  });

  it("returns null on a 404, because having no profile yet is normal", async () => {
    fetchMock.mockResolvedValueOnce(
      json({ message: "No such profile found" }, 404),
    );
    await expect(getMySitterProfile()).resolves.toBeNull();
  });

  it("still throws on real failures", async () => {
    fetchMock.mockResolvedValueOnce(json({ message: "Server error" }, 500));
    await expect(getMySitterProfile()).rejects.toThrow("Server error");
  });
});
