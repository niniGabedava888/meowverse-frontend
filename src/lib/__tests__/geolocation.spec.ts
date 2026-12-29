import { afterEach, describe, expect, it, vi } from "vitest";
import { getCurrentLocation, LocationError, roundCoordinate } from "../geolocation";

const errorCodes = { PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 };

function stubGeolocation(behaviour: (ok: PositionCallback, fail: PositionErrorCallback) => void) {
  vi.stubGlobal("navigator", { geolocation: { getCurrentPosition: behaviour } });
}

afterEach(() => vi.unstubAllGlobals());

describe("roundCoordinate", () => {
  it("keeps at most 6 decimals, the most the API accepts", () => {
    expect(roundCoordinate(41.71513849999)).toBe(41.715138);
    expect(roundCoordinate(44.8)).toBe(44.8);
  });
});

describe("getCurrentLocation", () => {
  it("returns the position rounded for the API", async () => {
    stubGeolocation((ok) =>
      ok({ coords: { latitude: 41.71513849, longitude: 44.82709651 } } as GeolocationPosition),
    );
    await expect(getCurrentLocation()).resolves.toEqual({ latitude: 41.715138, longitude: 44.827097 });
  });

  it("explains each way it can fail", async () => {
    for (const [code, reason] of [
      [errorCodes.PERMISSION_DENIED, "denied"],
      [errorCodes.POSITION_UNAVAILABLE, "unavailable"],
      [errorCodes.TIMEOUT, "timeout"],
    ] as const) {
      stubGeolocation((_ok, fail) => fail({ code, ...errorCodes } as GeolocationPositionError));
      await expect(getCurrentLocation()).rejects.toMatchObject({ reason });
    }
  });

  it("says so when the browser has no geolocation", async () => {
    vi.stubGlobal("navigator", {});
    const error = await getCurrentLocation().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(LocationError);
    expect((error as LocationError).reason).toBe("unsupported");
    expect((error as LocationError).message).toMatch(/address/);
  });
});
