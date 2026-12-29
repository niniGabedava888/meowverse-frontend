import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  acceptApplication,
  applyToRequest,
  listApplicationsForRequest,
  rejectApplication,
  sendCounterOffer,
  withdrawApplication,
} from "../applications";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

describe("applications api", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    localStorage.clear();
    fetchMock.mockReset();
    // A fresh Response per call: a body can only be read once.
    fetchMock.mockImplementation(async () => json({ id: 1 }));
    vi.stubGlobal("fetch", fetchMock);
  });

  const lastCall = () => {
    const [url, init] = fetchMock.mock.calls[fetchMock.mock.calls.length - 1]!;
    return { url: String(url), method: init.method, body: init.body && JSON.parse(init.body) };
  };

  it("applies to a request, sending only what the sitter chose", async () => {
    await applyToRequest(7, { message: "Hi" });
    expect(lastCall()).toMatchObject({
      url: expect.stringContaining("/sitting-requests/7/applications"),
      method: "POST",
      body: { message: "Hi" },
    });
  });

  it("sends a counter-offer with the full terms", async () => {
    await sendCounterOffer(3, { pricePerDay: 30, visitsPerDay: 2 });
    expect(lastCall()).toMatchObject({
      url: expect.stringContaining("/applications/3/offers"),
      method: "POST",
      body: { pricePerDay: 30, visitsPerDay: 2 },
    });
  });

  it("accepts a specific offer, so a newer one cannot be accepted by accident", async () => {
    await acceptApplication(3, 12);
    expect(lastCall()).toMatchObject({
      url: expect.stringContaining("/applications/3/accept"),
      method: "POST",
      body: { offerId: 12 },
    });
  });

  it("rejects and withdraws with a bodyless POST", async () => {
    await rejectApplication(3);
    expect(lastCall()).toMatchObject({ url: expect.stringContaining("/applications/3/reject"), method: "POST" });
    expect(lastCall().body).toBeUndefined();
    await withdrawApplication(3);
    expect(lastCall()).toMatchObject({ url: expect.stringContaining("/applications/3/withdraw"), method: "POST" });
  });

  it("lists the applicants of one request", async () => {
    fetchMock.mockImplementation(async () => json([]));
    await expect(listApplicationsForRequest(9)).resolves.toEqual([]);
    expect(lastCall().url).toContain("/sitting-requests/9/applications");
  });

  it("surfaces the API's message when the server refuses, e.g. a stale offer", async () => {
    fetchMock.mockImplementation(async () =>
      json({ message: "The offer has changed. Review the latest terms first." }, 409),
    );
    await expect(acceptApplication(3, 1)).rejects.toThrow("The offer has changed");
  });
});
