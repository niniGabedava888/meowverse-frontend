export interface Coordinates {
  latitude: number;
  longitude: number;
}

export type LocationFailure =
  "unsupported" | "denied" | "unavailable" | "timeout";

export class LocationError extends Error {
  readonly reason: LocationFailure;

  constructor(reason: LocationFailure) {
    super(locationErrorMessage(reason));
    this.name = "LocationError";
    this.reason = reason;
  }
}

export function locationErrorMessage(reason: LocationFailure): string {
  switch (reason) {
    case "unsupported":
      return "Your browser cannot share its location. Enter the address instead.";
    case "denied":
      return "Location access was blocked. Allow it for this site in your browser settings, or enter the address instead.";
    case "unavailable":
      return "Your position could not be determined right now. Try again in a moment.";
    case "timeout":
      return "Finding your position took too long. Try again.";
  }
}

/** The API stores at most 6 decimals (about 11 cm) and rejects more. */
export const roundCoordinate = (value: number) =>
  Math.round(value * 1e6) / 1e6;

/** Asks the browser for the current position. Needs https (or localhost) and the user's consent. */
export function getCurrentLocation(): Promise<Coordinates> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(new LocationError("unsupported"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) =>
        resolve({
          latitude: roundCoordinate(position.coords.latitude),
          longitude: roundCoordinate(position.coords.longitude),
        }),
      (error) =>
        reject(
          new LocationError(
            error.code === error.PERMISSION_DENIED
              ? "denied"
              : error.code === error.TIMEOUT
                ? "timeout"
                : "unavailable",
          ),
        ),
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 60_000 },
    );
  });
}
